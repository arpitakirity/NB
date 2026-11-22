# Supabase PostgreSQL migration

1. Keep the original `data/wildwander.db` and its `-wal` / `-shm` files backed up.
2. Install dependencies with `npm install` (the migration utility uses `better-sqlite3`; runtime uses `pg`).
3. Set `DATABASE_URL` locally to the Supabase **Session Pooler** URI. Do not commit `.env`.
4. Run `npm run seed` only if using the provided project initialization flow; the server also creates tables on startup.
5. Run `npm run migrate:sqlite` from the project root. The script imports existing bookings/payments and is safe to re-run for existing IDs.
6. Verify the row counts in Supabase Table Editor before deploying.
7. On Render set `DATABASE_URL`, `DATABASE_SSL=true`, `NODE_ENV=production`, `ADMIN_API_KEY`, and any Razorpay/SMTP settings you use.

The database connection string is a secret. Never put it in frontend code or commit it to Git.
