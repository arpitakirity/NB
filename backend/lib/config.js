import 'dotenv/config';

const bool = (v) => String(v || '').trim().length > 0;

export const config = {
  port: Number(process.env.PORT || 3000),
  env: process.env.NODE_ENV || 'development',
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },

  adminKey: process.env.ADMIN_API_KEY || '',

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Wild & Wander <bookings@example.com>',
  },
};

// When no Razorpay credentials are present we simulate the gateway so the
// project still runs end to end on a fresh clone. Everything else -- order
// records, signature checks, state transitions -- behaves identically.
export const DEMO_MODE =
  !bool(config.razorpay.keyId) || !bool(config.razorpay.keySecret);

if (DEMO_MODE) {
  console.warn(
    '[config] No Razorpay keys found -> running in DEMO_MODE (payments are simulated).'
  );
}
