import pg from 'pg';
import { config } from './config.js';

const { Pool } = pg;
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. Set it to your Supabase Session Pooler URI.');
}
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id BIGSERIAL PRIMARY KEY,
      reference TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      package_id TEXT NOT NULL,
      package_name TEXT NOT NULL,
      travelers INTEGER NOT NULL,
      travel_date TEXT NOT NULL,
      requests TEXT,
      price_per_person BIGINT NOT NULL,
      total_amount BIGINT NOT NULL,
      advance_amount BIGINT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','paid','failed','cancelled')),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS payments (
      id BIGSERIAL PRIMARY KEY,
      booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      provider TEXT NOT NULL DEFAULT 'razorpay',
      provider_order_id TEXT NOT NULL UNIQUE,
      provider_payment_id TEXT,
      amount BIGINT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL DEFAULT 'created'
        CHECK (status IN ('created','captured','failed')),
      signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
      raw_payload TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings(email);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(provider_order_id);
  `);
}

export const queries = {
  insertBooking: async (v) => {
    const r = await pool.query(
      `INSERT INTO bookings
       (reference,full_name,email,phone,package_id,package_name,travelers,travel_date,requests,price_per_person,total_amount,advance_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [v.reference,v.full_name,v.email,v.phone,v.package_id,v.package_name,v.travelers,v.travel_date,v.requests,v.price_per_person,v.total_amount,v.advance_amount]
    );
    return { lastInsertRowid: r.rows[0].id };
  },
  bookingByReference: async (v) => (await pool.query('SELECT * FROM bookings WHERE reference=$1',[v])).rows[0] || null,
  bookingById: async (v) => (await pool.query('SELECT * FROM bookings WHERE id=$1',[v])).rows[0] || null,
  setBookingStatus: async (status,id) => pool.query("UPDATE bookings SET status=$1,updated_at=NOW() WHERE id=$2",[status,id]),
  insertPayment: async (v) => pool.query(
    `INSERT INTO payments (booking_id,provider_order_id,amount,currency) VALUES ($1,$2,$3,$4)`,
    [v.booking_id,v.provider_order_id,v.amount,v.currency]
  ),
  paymentByOrderId: async (v) => (await pool.query('SELECT * FROM payments WHERE provider_order_id=$1',[v])).rows[0] || null,
  capturePayment: async (v) => pool.query(
    `UPDATE payments SET status='captured',provider_payment_id=$1,signature_verified=$2,raw_payload=$3,updated_at=NOW() WHERE provider_order_id=$4`,
    [v.payment_id,!!v.verified,v.raw,v.order_id]
  ),
  failPayment: async (v) => pool.query(
    `UPDATE payments SET status='failed',raw_payload=$1,updated_at=NOW() WHERE provider_order_id=$2`,
    [v.raw,v.order_id]
  ),
  listBookingsFiltered: async (v) => (await pool.query(
    `SELECT b.*,p.provider_payment_id,p.status AS payment_status
     FROM bookings b LEFT JOIN payments p ON p.booking_id=b.id
     WHERE ($1='' OR b.status=$1)
       AND ($2='%%' OR b.reference ILIKE $2 OR b.full_name ILIKE $2 OR b.email ILIKE $2 OR b.phone ILIKE $2 OR b.package_name ILIKE $2)
     ORDER BY b.created_at DESC LIMIT $3 OFFSET $4`,
    [v.status,v.search,v.limit,v.offset]
  )).rows,
  bookingStats: async () => (await pool.query(
    `SELECT COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status='paid')::int AS paid,
      COUNT(*) FILTER (WHERE status='pending')::int AS pending,
      COUNT(*) FILTER (WHERE status='failed')::int AS failed,
      COUNT(*) FILTER (WHERE status='cancelled')::int AS cancelled,
      COALESCE(SUM(advance_amount) FILTER (WHERE status='paid'),0)::bigint AS advance_collected
     FROM bookings`
  )).rows[0],
  paymentForBooking: async (id) => (await pool.query(
    'SELECT provider_payment_id FROM payments WHERE booking_id=$1 ORDER BY id DESC LIMIT 1',[id]
  )).rows[0] || null,
  deleteBooking: async (id) => pool.query('DELETE FROM bookings WHERE id=$1',[id]),
};

export async function markPaid({ order_id, payment_id, verified, raw }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const p = (await client.query('SELECT * FROM payments WHERE provider_order_id=$1 FOR UPDATE',[order_id])).rows[0];
    if (!p) throw new Error('unknown_order');
    await client.query(
      `UPDATE payments SET status='captured',provider_payment_id=$1,signature_verified=$2,raw_payload=$3,updated_at=NOW() WHERE provider_order_id=$4`,
      [payment_id,!!verified,raw,order_id]
    );
    await client.query("UPDATE bookings SET status='paid',updated_at=NOW() WHERE id=$1",[p.booking_id]);
    const b = (await client.query('SELECT * FROM bookings WHERE id=$1',[p.booking_id])).rows[0];
    await client.query('COMMIT');
    return b;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
