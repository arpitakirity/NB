import { Router } from 'express';
import { queries, markPaid } from '../lib/db.js';
import { verifyCheckoutSignature, verifyWebhookSignature } from '../lib/razorpay.js';
import { sendBookingConfirmation } from '../lib/mailer.js';
import { DEMO_MODE } from '../lib/config.js';

export const paymentsRouter = Router();

/**
 * POST /api/payments/verify
 * Called by the browser after Razorpay Checkout reports success.
 *
 * A browser saying "I paid" proves nothing. We only trust it because the
 * payload carries an HMAC signed with our key secret, which only Razorpay
 * and this server know.
 */
paymentsRouter.post('/payments/verify', async (req, res, next) => {
  try {
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body || {};

    if (!orderId) return res.status(400).json({ error: 'missing_order_id' });

    const payment = await queries.paymentByOrderId(orderId);
    if (!payment) return res.status(404).json({ error: 'unknown_order' });

    // Idempotent: a double-submit or a webhook that landed first is fine.
    if (payment.status === 'captured') {
      const booking = await queries.bookingById(payment.booking_id);
      return res.json({ status: 'paid', reference: booking.reference, alreadyProcessed: true });
    }

    const ok = verifyCheckoutSignature({ orderId, paymentId, signature });
    if (!ok) {
      await queries.failPayment({ order_id: orderId, raw: JSON.stringify(req.body) });
      return res.status(400).json({ error: 'signature_mismatch' });
    }

    const booking = markPaid({
      order_id: orderId,
      payment_id: paymentId || (DEMO_MODE ? 'pay_demo_local' : null),
      verified: true,
      raw: JSON.stringify(req.body),
    });

    // Fire and forget — the payment is already captured either way.
    sendBookingConfirmation(booking).catch(() => {});

    res.json({
      status: 'paid',
      reference: booking.reference,
      packageName: booking.package_name,
      advanceAmount: booking.advance_amount,
      balanceDue: booking.total_amount - booking.advance_amount,
    });
  } catch (err) {
    if (err.message === 'unknown_order') return res.status(404).json({ error: 'unknown_order' });
    next(err);
  }
});

/**
 * POST /api/payments/upi-claim
 * For the QR page: the customer says they've sent a UPI transfer and gives the
 * UTR. This deliberately does NOT mark the booking paid — a self-declaration
 * isn't proof. It records the claim for an operator to reconcile against the
 * bank statement. Razorpay Checkout remains the auto-verified path.
 */
paymentsRouter.post('/payments/upi-claim', async (req, res, next) => {
 try {
  const { reference, utr } = req.body || {};
  const booking = await queries.bookingByReference(String(reference || ''));
  if (!booking) return res.status(404).json({ error: 'unknown_reference' });

  if (!/^[A-Za-z0-9]{8,22}$/.test(String(utr || ''))) {
    return res.status(422).json({ error: 'invalid_utr', message: 'Enter the 12-digit UPI reference number from your app.' });
  }

  console.log(`[upi-claim] ${booking.reference} claims UTR ${utr} for ${booking.advance_amount / 100} INR`);

  res.json({
    status: 'awaiting_verification',
    reference: booking.reference,
    message: 'Thanks — we will confirm within a few hours once the transfer clears.',
  });
 } catch (err) { next(err); }
});

/**
 * POST /api/payments/webhook
 * The authoritative path. If the customer closes the tab mid-redirect the
 * browser callback never fires, but this still does. Mounted with a raw body
 * parser in server.js because the signature covers the exact bytes.
 */
paymentsRouter.post('/payments/webhook', async (req, res) => {
  const signature = req.get('x-razorpay-signature');
  const raw = req.body; // Buffer

  if (!verifyWebhookSignature(raw, signature)) {
    return res.status(401).json({ error: 'invalid_signature' });
  }

  let event;
  try {
    event = JSON.parse(raw.toString('utf8'));
  } catch {
    return res.status(400).json({ error: 'bad_json' });
  }

  // Always 200 quickly; Razorpay retries on anything else.
  res.json({ received: true });

  try {
    const entity = event?.payload?.payment?.entity;
    if (!entity) return;
    const orderId = entity.order_id;
    const existing = await queries.paymentByOrderId(orderId);
    if (!existing || existing.status === 'captured') return;

    if (event.event === 'payment.captured') {
      const booking = markPaid({
        order_id: orderId,
        payment_id: entity.id,
        verified: true,
        raw: raw.toString('utf8'),
      });
      sendBookingConfirmation(booking).catch(() => {});
      console.log(`[webhook] booking ${booking.reference} marked paid`);
    } else if (event.event === 'payment.failed') {
      await queries.failPayment({ order_id: orderId, raw: raw.toString('utf8') });
      await queries.setBookingStatus('failed', existing.booking_id);
    }
  } catch (err) {
    console.error('[webhook] processing error:', err.message);
  }
});
