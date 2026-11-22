import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { queries } from '../lib/db.js';
import { PACKAGES, findPackage, quote, ADVANCE_RATE } from '../lib/packages.js';
import { createOrder } from '../lib/razorpay.js';
import { config, DEMO_MODE } from '../lib/config.js';

export const bookingsRouter = Router();

/** Human-friendly, non-sequential reference. UBT-XXXXXX, matching your UI. */
function makeReference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1
  let out = '';
  const bytes = crypto.randomBytes(6);
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `UBT-${out}`;
}

const today = () => new Date().toISOString().slice(0, 10);

const BookingSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(200),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{7,14}$/, 'Enter a valid phone number.'),
  packageId: z.string().trim().min(1),
  travelers: z.coerce.number().int().min(1).max(20),
  travelDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.')
    .refine((d) => d >= today(), 'Travel date cannot be in the past.'),
  requests: z.string().trim().max(1000).optional().default(''),
});

// GET /api/packages — the catalogue the frontend renders
bookingsRouter.get('/packages', (_req, res) => {
  res.json({ advanceRate: ADVANCE_RATE, packages: PACKAGES });
});

/**
 * POST /api/bookings
 * Validates, prices server-side, persists as `pending`, and opens a payment
 * order. Returns everything the browser needs to launch checkout.
 */
bookingsRouter.post('/bookings', async (req, res, next) => {
  try {
    const parsed = BookingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        error: 'validation_failed',
        fields: parsed.error.issues.reduce((acc, i) => {
          acc[i.path[0]] = i.message;
          return acc;
        }, {}),
      });
    }
    const input = parsed.data;

    const pkg = findPackage(input.packageId);
    if (!pkg) {
      return res
        .status(422)
        .json({ error: 'validation_failed', fields: { packageId: 'Unknown package.' } });
    }

    // NOTE: price comes from the server catalogue, never from the request body.
    const { pricePerPerson, total, advance } = quote(pkg, input.travelers);
    const reference = makeReference();

    const result = await queries.insertBooking({
      reference,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone,
      package_id: pkg.id,
      package_name: pkg.name,
      travelers: input.travelers,
      travel_date: input.travelDate,
      requests: input.requests || null,
      price_per_person: pricePerPerson,
      total_amount: total,
      advance_amount: advance,
    });

    const bookingId = result.lastInsertRowid;

    const order = await createOrder({
      amount: advance,
      currency: 'INR',
      receipt: reference,
      notes: { reference, package: pkg.name, travelers: String(input.travelers) },
    });

    await queries.insertPayment({
      booking_id: bookingId,
      provider_order_id: order.id,
      amount: advance,
      currency: 'INR',
    });

    res.status(201).json({
      reference,
      demoMode: DEMO_MODE,
      razorpayKeyId: config.razorpay.keyId || null,
      order: { id: order.id, amount: advance, currency: 'INR' },
      booking: {
        packageName: pkg.name,
        duration: pkg.duration,
        travelers: input.travelers,
        travelDate: input.travelDate,
        pricePerPerson,
        totalAmount: total,
        advanceAmount: advance,
      },
      prefill: { name: input.fullName, email: input.email, contact: input.phone },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/:reference — status lookup (used by the confirmation view)
bookingsRouter.get('/bookings/:reference', async (req, res, next) => {
  try {
  const b = await queries.bookingByReference(req.params.reference);
  if (!b) return res.status(404).json({ error: 'not_found' });

  res.json({
    reference: b.reference,
    status: b.status,
    packageName: b.package_name,
    travelers: b.travelers,
    travelDate: b.travel_date,
    totalAmount: b.total_amount,
    advanceAmount: b.advance_amount,
    createdAt: b.created_at,
  });
  } catch (err) { next(err); }
});
