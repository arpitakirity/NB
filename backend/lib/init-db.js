import 'dotenv/config';
import { initDatabase, pool } from './db.js';
try {
  await initDatabase();
  console.log('PostgreSQL tables are ready.');
} finally {
  await pool.end();
}
