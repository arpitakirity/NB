import crypto from 'node:crypto';
import { config, DEMO_MODE } from './config.js';

const API = 'https://api.razorpay.com/v1';

function authHeader() {
  const token = Buffer.from(
    `${config.razorpay.keyId}:${config.razorpay.keySecret}`
  ).toString('base64');
  return `Basic ${token}`;
}

/**
 * Create an order with Razorpay. In DEMO_MODE we mint a local order id with
 * the same shape so the rest of the pipeline is exercised identically.
 */
export async function createOrder({ amount, currency = 'INR', receipt, notes }) {
  if (DEMO_MODE) {
    return {
      id: 'order_demo_' + crypto.randomBytes(8).toString('hex'),
      amount,
      currency,
      receipt,
      status: 'created',
      demo: true,
    };
  }

  const res = await fetch(`${API}/orders`, {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount, // paise
      currency,
      receipt,
      notes,
      payment_capture: 1,
    }),
  });

  const body = await res.json();
  if (!res.ok) {
    const msg = body?.error?.description || 'Razorpay order creation failed';
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return body;
}

/**
 * Razorpay signs `order_id|payment_id` with your key secret. If our own HMAC
 * doesn't match the one the browser handed us, the "success" is forged.
 * timingSafeEqual avoids leaking information through comparison timing.
 */
export function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  if (DEMO_MODE) return true;
  if (!signature) return false;

  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return safeEqual(expected, signature);
}

/** Webhooks are signed over the exact raw request body. */
export function verifyWebhookSignature(rawBody, signature) {
  if (!config.razorpay.webhookSecret || !signature) return false;
  const expected = crypto
    .createHmac('sha256', config.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');
  return safeEqual(expected, signature);
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
