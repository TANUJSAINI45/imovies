import nodemailer from 'nodemailer';
import env from '../config/env.js';

let cachedTransporter = null;

const getTransporter = async () => {
  if (cachedTransporter) return cachedTransporter;

  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
    return cachedTransporter;
  }

  return null;
};

/**
 * Sends a formatted booking confirmation email via SMTP, or logs a rich
 * console confirmation fallback if SMTP credentials are not configured.
 */
export const sendBookingConfirmation = async ({ user, booking, show, movie, payment }) => {
  const formattedDate = new Date(show.showDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const subject = `iMovies Ticket Confirmed — ${movie.title} (${booking.bookingCode})`;
  const textBody = [
    `Hi ${user.name},`,
    '',
    'Your iMovies ticket is confirmed!',
    `Booking Code : ${booking.bookingCode}`,
    `Movie        : ${movie.title}`,
    `Theater      : ${show.theaterName} (${show.screenName}), ${show.city}`,
    `Showtime     : ${formattedDate} at ${show.showTime}`,
    `Seats        : ${booking.seats.join(', ')}`,
    `Total Paid   : ₹${booking.totalAmount} via ${payment.gateway} (${payment.transactionId})`,
    '',
    'Present your digital QR ticket at the cinema entrance. Enjoy the show!',
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; background:#0f172a; color:#f8fafc; padding:24px; border-radius:12px;">
      <h2 style="color:#e11d48; margin:0 0 8px;">iMovies — Ticket Confirmed</h2>
      <p style="color:#cbd5e1;">Hi ${user.name}, your seats are reserved!</p>
      <div style="background:#1e293b; padding:16px; border-radius:8px; margin:16px 0;">
        <p><strong>Booking ID:</strong> ${booking.bookingCode}</p>
        <p><strong>Movie:</strong> ${movie.title}</p>
        <p><strong>Theater:</strong> ${show.theaterName} (${show.screenName}), ${show.city}</p>
        <p><strong>Date & Time:</strong> ${formattedDate} • ${show.showTime}</p>
        <p><strong>Seats:</strong> ${booking.seats.join(', ')}</p>
        <p><strong>Amount Paid:</strong> ₹${booking.totalAmount} (${payment.gateway} • ${payment.transactionId})</p>
      </div>
      <p style="font-size:12px; color:#94a3b8;">Movie ticket booking made simple — iMovies</p>
    </div>
  `;

  try {
    const transporter = await getTransporter();
    if (transporter) {
      const info = await transporter.sendMail({
        from: env.SMTP_FROM,
        to: user.email,
        subject,
        text: textBody,
        html: htmlBody,
      });
      console.log(`[Notification] Email sent to ${user.email}: ${info.messageId}`);
      return { delivered: true, mode: 'smtp', messageId: info.messageId };
    }

    // Graceful console fallback when SMTP is not configured
    console.log('\n================= [iMovies Email Confirmation Preview] =================');
    console.log(`To      : ${user.email}`);
    console.log(`Subject : ${subject}`);
    console.log(textBody);
    console.log('========================================================================\n');

    return { delivered: true, mode: 'console-mock' };
  } catch (error) {
    console.error(`[Notification] Failed to send email to ${user.email}:`, error.message);
    return { delivered: false, error: error.message };
  }
};
