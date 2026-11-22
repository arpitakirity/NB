import nodemailer from 'nodemailer';
import { config } from './config.js';

const enabled = Boolean(config.smtp.host);

const transporter = enabled
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

const rupees = (paise) => '₹' + (paise / 100).toLocaleString('en-IN');

export async function sendBookingConfirmation(booking) {
  const subject = `Booking confirmed — ${booking.reference}`;
  const text = [
    `Hello ${booking.full_name},`,
    ``,
    `Your trip is confirmed.`,
    ``,
    `Reference    : ${booking.reference}`,
    `Package      : ${booking.package_name}`,
    `Start date   : ${booking.travel_date}`,
    `Travelers    : ${booking.travelers}`,
    `Trip total   : ${rupees(booking.total_amount)}`,
    `Advance paid : ${rupees(booking.advance_amount)}`,
    `Balance due  : ${rupees(booking.total_amount - booking.advance_amount)} (payable to your guide on arrival)`,
    ``,
    `Your guide will call within 24 hours to finalise pickup details.`,
    ``,
    `— Wild & Wander, North Bengal`,
  ].join('\n');

  if (!enabled) {
    console.log('\n--- [mailer: no SMTP configured, printing instead] ---');
    console.log(`To: ${booking.email}\nSubject: ${subject}\n\n${text}`);
    console.log('------------------------------------------------------\n');
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  try {
    await transporter.sendMail({
      from: config.smtp.from,
      to: booking.email,
      subject,
      text,
    });
    return { delivered: true };
  } catch (err) {
    // A mail failure must never roll back a captured payment.
    console.error('[mailer] send failed:', err.message);
    return { delivered: false, reason: err.message };
  }
}
