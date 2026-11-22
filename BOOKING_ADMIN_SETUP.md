# Booking Storage + Admin Bookings

This version keeps the existing North Bengal UI and adds persistent booking storage plus an admin dashboard.

## What is included

- SQLite booking storage in `data/wildwander.db`
- Customer booking fields are stored when `/api/bookings` is submitted
- Payment status is updated by the existing payment verification flow
- Admin API with authentication using `x-admin-key`
- Admin dashboard at `http://localhost:5173/#admin-bookings`
- Search and status filters
- Booking statistics
- View booking details
- Change booking status
- Delete booking
- Export bookings to CSV

## Start

From the project folder:

```bash
npm install
npm run dev
```

The frontend normally runs at `http://localhost:5173` and the backend at `http://localhost:3000`.

## Admin login

The included local `.env` uses:

```text
ADMIN_API_KEY=northbengal-admin-2026
```

Open:

```text
http://localhost:5173/#admin-bookings
```

Enter that key. For any real deployment, replace it with a long random secret and never commit the `.env` file.

## Booking data flow

```text
Plan Trip form
    ↓
POST /api/bookings
    ↓
Server validates input + calculates price
    ↓
SQLite bookings table
    ↓
Payment order / demo payment
    ↓
POST /api/payments/verify
    ↓
Booking status becomes paid
    ↓
Admin dashboard reads the stored booking
```

## Important

The current project remains in demo payment mode unless Razorpay keys are added. Demo mode does not charge real money.
