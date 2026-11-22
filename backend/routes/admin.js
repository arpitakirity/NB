import { Router } from 'express';
import crypto from 'node:crypto';
import { queries } from '../lib/db.js';
import { config } from '../lib/config.js';

export const adminRouter = Router();

function requireAdmin(req, res, next) {
  const supplied = req.get('x-admin-key') || '';
  const expected = config.adminKey;

  if (!expected) return res.status(503).json({ error: 'admin_not_configured', message: 'ADMIN_API_KEY is not configured.' });

  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'unauthorized', message: 'Invalid admin key.' });
  }
  next();
}

adminRouter.use(requireAdmin);

function normalizeBooking(b) {
  return {
    reference: b.reference,
    name: b.full_name,
    email: b.email,
    phone: b.phone,
    package: b.package_name,
    travelers: b.travelers,
    travelDate: b.travel_date,
    requests: b.requests,
    totalAmount: b.total_amount,
    advanceAmount: b.advance_amount,
    status: b.status,
    paymentId: b.provider_payment_id,
    createdAt: b.created_at,
  };
}

// GET /api/admin/bookings?limit=200&offset=0&search=arpita&status=paid
adminRouter.get('/bookings', async (req, res, next) => {
 try {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '').trim();

  const rows = await queries.listBookingsFiltered({
    limit,
    offset,
    search: `%${search}%`,
    status: status && ['pending', 'paid', 'failed', 'cancelled'].includes(status) ? status : '',
  });
  const stats = await queries.bookingStats();

  res.json({
    count: rows.length,
    bookings: rows.map(normalizeBooking),
    stats: {
      total: stats.total || 0,
      paid: stats.paid || 0,
      pending: stats.pending || 0,
      failed: stats.failed || 0,
      cancelled: stats.cancelled || 0,
      advanceCollected: stats.advance_collected || 0,
    },
  });
} catch (err) { next(err); }
});

// GET /api/admin/bookings/:reference
adminRouter.get('/bookings/:reference', async (req, res, next) => {
 try {
  const booking = await queries.bookingByReference(req.params.reference);
  if (!booking) return res.status(404).json({ error: 'not_found', message: 'Booking not found.' });
  res.json({ booking: normalizeBooking({ ...booking, provider_payment_id: (await queries.paymentForBooking(booking.id))?.provider_payment_id || null }) });
} catch (err) { next(err); }
});

// PATCH /api/admin/bookings/:reference/status
adminRouter.patch('/bookings/:reference/status', async (req, res, next) => {
 try {
  const allowed = ['pending', 'paid', 'failed', 'cancelled'];
  const nextStatus = String(req.body?.status || '');
  if (!allowed.includes(nextStatus)) return res.status(422).json({ error: 'invalid_status', message: 'Invalid booking status.' });

  const booking = await queries.bookingByReference(req.params.reference);
  if (!booking) return res.status(404).json({ error: 'not_found', message: 'Booking not found.' });

  await queries.setBookingStatus(nextStatus, booking.id);
  res.json({ ok: true, booking: normalizeBooking({ ...await queries.bookingById(booking.id), provider_payment_id: (await queries.paymentForBooking(booking.id))?.provider_payment_id || null }) });
} catch (err) { next(err); }
});

// DELETE /api/admin/bookings/:reference
adminRouter.delete('/bookings/:reference', async (req, res, next) => {
 try {
  const booking = await queries.bookingByReference(req.params.reference);
  if (!booking) return res.status(404).json({ error: 'not_found', message: 'Booking not found.' });
  await queries.deleteBooking(booking.id);
  res.json({ ok: true, reference: booking.reference });
 } catch (err) { next(err); }
});
