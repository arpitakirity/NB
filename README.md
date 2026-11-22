# North Bengal Tourism — Full Stack Merged

Your original React/Vite North Bengal website is preserved. The Wild & Wander booking/payment backend is included under `backend/`.

## Run locally

1. Install Node.js 18+.
2. Open this folder in VS Code.
3. Run:
   npm install
4. Start frontend + backend together:
   npm run dev
5. Open the Vite URL shown in the terminal (usually http://localhost:5173).

API requests to `/api/*` are automatically proxied to the backend on port 3000.

## Production-style run

npm run build
npm start

Then open http://localhost:3000

The Express backend serves the built React app from `dist/`.

## API health test

http://localhost:3000/api/health

## Payment

Without Razorpay credentials the backend uses DEMO_MODE. To enable Razorpay, copy `.env.example` to `.env` and add the appropriate credentials.

## Important

The original visual React design in `src/App.jsx` was not replaced. The backend was added alongside it. The current React UI does not yet contain the booking form DOM expected by `backend/public/js/booking.js`; those controller files are included so the booking UI can be wired to the existing design without replacing it.

## Supabase PostgreSQL deployment

See `POSTGRES_MIGRATION.md` for the database setup and SQLite data migration steps. The production server initializes PostgreSQL tables automatically on startup.
