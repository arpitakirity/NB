import 'dotenv/config';
import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, initDatabase } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const sqlitePath = process.env.SQLITE_PATH || path.resolve(here, '../../data/wildwander.db');
const source = new Database(sqlitePath, { readonly: true, fileMustExist: true });

try {
  await initDatabase();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookings = source.prepare('SELECT * FROM bookings ORDER BY id').all();
    const payments = source.prepare('SELECT * FROM payments ORDER BY id').all();

    for (const b of bookings) {
      await client.query(
        `INSERT INTO bookings
         (id,reference,full_name,email,phone,package_id,package_name,travelers,travel_date,requests,
          price_per_person,total_amount,advance_amount,status,created_at,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::timestamp,$16::timestamp)
         ON CONFLICT (id) DO NOTHING`,
        [b.id,b.reference,b.full_name,b.email,b.phone,b.package_id,b.package_name,b.travelers,b.travel_date,
         b.requests,b.price_per_person,b.total_amount,b.advance_amount,b.status,b.created_at,b.updated_at]
      );
    }
    for (const p of payments) {
      await client.query(
        `INSERT INTO payments
         (id,booking_id,provider,provider_order_id,provider_payment_id,amount,currency,status,
          signature_verified,raw_payload,created_at,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::timestamp,$12::timestamp)
         ON CONFLICT (id) DO NOTHING`,
        [p.id,p.booking_id,p.provider,p.provider_order_id,p.provider_payment_id,p.amount,p.currency,
         p.status,!!p.signature_verified,p.raw_payload,p.created_at,p.updated_at]
      );
    }
    await client.query(`SELECT setval(pg_get_serial_sequence('bookings','id'), COALESCE((SELECT MAX(id) FROM bookings),1), true)`);
    await client.query(`SELECT setval(pg_get_serial_sequence('payments','id'), COALESCE((SELECT MAX(id) FROM payments),1), true)`);
    await client.query('COMMIT');
    console.log(`Migration complete: ${bookings.length} bookings and ${payments.length} payments processed.`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
} finally {
  source.close();
  await pool.end();
}
