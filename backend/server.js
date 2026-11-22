import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { config, DEMO_MODE } from './lib/config.js';
import { bookingsRouter } from './routes/bookings.js';
import { paymentsRouter } from './routes/payments.js';
import { adminRouter } from './routes/admin.js';
import { initDatabase, pool } from './lib/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', 1);

/* ---------- Security headers ----------
 * The CSP is deliberately explicit rather than disabled. Each entry below
 * exists because a specific asset on the site needs it.
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // 'unsafe-inline' is needed only because index1.html still has an
        // inline <script>. Move it to /js/ and you can drop this.
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        mediaSrc: ["'self'"],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        frameSrc: ['https://api.razorpay.com', 'https://checkout.razorpay.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

if (config.corsOrigins.length) {
  app.use(cors({ origin: config.corsOrigins, credentials: false }));
}

/* ---------- Webhook must see the RAW body (signature covers exact bytes) ----- */
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json', limit: '256kb' }),
  (req, res, next) => paymentsRouter(req, res, next)
);

app.use(express.json({ limit: '64kb' }));

/* ---------- Rate limiting on the write paths ---------- */
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests', message: 'Too many attempts. Try again shortly.' },
});
app.use('/api/bookings', writeLimiter);
app.use('/api/payments/verify', writeLimiter);

/* ---------- Routes ---------- */
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, demoMode: DEMO_MODE, uptime: process.uptime() })
);

app.use('/api', bookingsRouter);
app.use('/api', paymentsRouter);
app.use('/api/admin', adminRouter);

/* ---------- Static site ---------- */
app.use(express.static(path.resolve(__dirname, '../dist'), { extensions: ['html'] }));

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

/* ---------- Error handler ---------- */
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'server_error' : 'request_failed',
    message:
      config.env === 'production' && status === 500
        ? 'Something went wrong. Please try again.'
        : err.message,
  });
});

await initDatabase();

const server = app.listen(config.port, () => {
  console.log(`\n  Wild & Wander running on http://localhost:${config.port}`);
  console.log(`  Payment mode: ${DEMO_MODE ? 'DEMO (simulated)' : 'Razorpay (live keys loaded)'}\n`);
});

process.on('SIGTERM', async () => { server.close(); await pool.end(); });
process.on('SIGINT', async () => { server.close(); await pool.end(); });
