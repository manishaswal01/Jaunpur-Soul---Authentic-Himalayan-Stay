const nodemailer = require('nodemailer');
const env = require('../config/env');
const prisma = require('../config/prisma');

let cachedTransporter = null;

function getTransporter() {
  if (env.emailMode === 'console' || !env.smtpHost || !env.smtpUser || env.smtpPass?.startsWith('re_your_')) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return cachedTransporter;
}

function buildHtmlTemplate(title, bodyHtml) {
  return `
    <div style="font-family: Georgia, serif; background:#FAF7F2; padding:32px; color:#1C1C1C;">
      <div style="max-width:620px; margin:0 auto; background:#FFFFFF; border:1px solid #E5DFD3; border-radius:12px; overflow:hidden;">
        <div style="background:#1F3A2E; color:#FAF7F2; padding:28px 32px; text-align:center;">
          <h1 style="margin:0; letter-spacing:3px; font-size:24px;">JAUNPUR SOUL</h1>
          <p style="margin:6px 0 0; font-size:12px; letter-spacing:2px; color:#C5A059; text-transform:uppercase;">Experience the Soul of the Himalayas</p>
        </div>
        <div style="padding:32px; font-family: Arial, sans-serif; line-height:1.6; font-size:14px;">
          <h2 style="margin-top:0; color:#1F3A2E; font-family: Georgia, serif;">${title}</h2>
          ${bodyHtml}
          <hr style="border:none; border-top:1px solid #E5DFD3; margin:24px 0;" />
          <p style="font-size:12px; color:#666; margin:0;">
            Miriyagaon, Nainbagh, Jaunpur, Tehri Garhwal, Uttarakhand, India<br/>
            Phone / WhatsApp: +91 9410505636
          </p>
        </div>
      </div>
    </div>
  `;
}

async function sendEmail({ to, subject, title, htmlBody, userId = null, type = 'EMAIL' }) {
  const fullHtml = buildHtmlTemplate(title || subject, htmlBody);
  const transporter = getTransporter();

  let status = 'CONSOLE_PREVIEW';
  let errorMsg = null;
  let sentAt = new Date();

  if (transporter) {
    try {
      await transporter.sendMail({
        from: env.emailFrom,
        to,
        subject,
        html: fullHtml,
      });
      status = 'SENT';
    } catch (err) {
      status = 'FAILED';
      errorMsg = err.message;
      sentAt = null;
      console.error(`[EmailService] Failed sending to ${to}:`, err.message);
    }
  } else {
    console.log(`[EmailService:DEV_PREVIEW] To: ${to} | Subject: ${subject}`);
  }

  try {
    await prisma.notification.create({
      data: {
        userId,
        recipient: to,
        subject,
        body: htmlBody,
        type,
        status,
        error: errorMsg,
        sentAt,
      },
    });
  } catch (logErr) {
    console.error('[EmailService] Notification log failed:', logErr.message);
  }

  return { status, error: errorMsg };
}

async function sendAdminAlert(subject, htmlBody) {
  const settings = await prisma.businessSettings.findUnique({ where: { id: 'default' } }).catch(() => null);
  const adminEmail = settings?.emailAddress || env.adminNotificationEmail;
  return sendEmail({
    to: adminEmail,
    subject: `[JAUNPUR SOUL Admin] ${subject}`,
    title: subject,
    htmlBody,
    type: 'ADMIN_ALERT',
  });
}

// Ready-to-use transactional email helpers
const emailTemplates = {
  registrationConfirmation: (user) =>
    sendEmail({
      to: user.email,
      userId: user.id,
      subject: 'Welcome to JAUNPUR SOUL — Registration Confirmed',
      title: `Namaste ${user.fullName}!`,
      htmlBody: `<p>Welcome to <strong>JAUNPUR SOUL</strong>. Your account is now active.</p>
        <p>You can now book Himalayan homestay suites, reserve guided trekking adventures, download GST invoices, and manage your stays from your personal dashboard.</p>`,
    }),

  passwordReset: (user, resetToken) =>
    sendEmail({
      to: user.email,
      userId: user.id,
      subject: 'Reset Your JAUNPUR SOUL Password',
      title: 'Password Reset Request',
      htmlBody: `<p>Hi ${user.fullName},</p>
        <p>Use the link or token below to reset your password (valid for 1 hour):</p>
        <p><a href="${env.clientUrl}/reset-password?token=${resetToken}" style="background:#1F3A2E;color:#fff;padding:10px 18px;text-decoration:none;border-radius:6px;display:inline-block;">Reset Password</a></p>
        <p style="font-size:12px;color:#555;">Token: <code>${resetToken}</code></p>`,
    }),

  bookingReceived: (booking, roomName) =>
    sendEmail({
      to: booking.guestEmail,
      userId: booking.userId,
      subject: `Booking Received — ${booking.bookingCode} | JAUNPUR SOUL`,
      title: 'Your Homestay Booking Request is Received',
      htmlBody: `<p>Namaste ${booking.guestName},</p>
        <p>We have received your homestay reservation request:</p>
        <ul>
          <li><strong>Booking ID:</strong> ${booking.bookingCode}</li>
          <li><strong>Room:</strong> ${roomName}</li>
          <li><strong>Check-in:</strong> ${new Date(booking.checkInDate).toDateString()}</li>
          <li><strong>Check-out:</strong> ${new Date(booking.checkOutDate).toDateString()}</li>
          <li><strong>Total Amount:</strong> ₹${Number(booking.totalAmount).toLocaleString('en-IN')}</li>
          <li><strong>Status:</strong> ${booking.status}</li>
        </ul>`,
    }),

  bookingConfirmed: (booking, roomName) =>
    sendEmail({
      to: booking.guestEmail,
      userId: booking.userId,
      subject: `Booking Confirmed — ${booking.bookingCode} | JAUNPUR SOUL`,
      title: 'Your Himalayan Stay is Confirmed!',
      htmlBody: `<p>Namaste ${booking.guestName},</p>
        <p>We are delighted to confirm your stay at <strong>JAUNPUR SOUL</strong>.</p>
        <ul>
          <li><strong>Booking ID:</strong> ${booking.bookingCode}</li>
          <li><strong>Room:</strong> ${roomName}</li>
          <li><strong>Check-in:</strong> ${new Date(booking.checkInDate).toDateString()} (12:00 PM)</li>
          <li><strong>Check-out:</strong> ${new Date(booking.checkOutDate).toDateString()} (10:00 AM)</li>
        </ul>
        <p>Need directions to Miriyagaon, Nainbagh? Reach us anytime on WhatsApp at +91 9410505636.</p>`,
    }),

  paymentSuccessful: (recipientEmail, guestName, bookingCode, amount, userId) =>
    sendEmail({
      to: recipientEmail,
      userId,
      subject: `Payment Receipt — ${bookingCode} | JAUNPUR SOUL`,
      title: 'Payment Successful',
      htmlBody: `<p>Namaste ${guestName},</p>
        <p>We have received your payment of <strong>₹${Number(amount).toLocaleString('en-IN')}</strong> for booking <strong>${bookingCode}</strong>.</p>
        <p>You can download your PDF invoice anytime from your Customer Dashboard.</p>`,
    }),

  paymentFailed: (recipientEmail, guestName, bookingCode, reason, userId) =>
    sendEmail({
      to: recipientEmail,
      userId,
      subject: `Payment Failed — ${bookingCode} | JAUNPUR SOUL`,
      title: 'Payment Could Not Be Completed',
      htmlBody: `<p>Namaste ${guestName},</p>
        <p>Your recent payment attempt for booking <strong>${bookingCode}</strong> could not be verified (${reason || 'Gateway declined'}).</p>
        <p>Please retry from your dashboard or contact us at +91 9410505636.</p>`,
    }),

  bookingCancelled: (recipientEmail, guestName, bookingCode, reason, userId) =>
    sendEmail({
      to: recipientEmail,
      userId,
      subject: `Booking Cancelled — ${bookingCode} | JAUNPUR SOUL`,
      title: 'Booking Cancellation Update',
      htmlBody: `<p>Namaste ${guestName},</p>
        <p>Your booking <strong>${bookingCode}</strong> has been cancelled.</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
        <p>Applicable refunds (per our cancellation policy) will be processed within 5–7 business days.</p>`,
    }),

  trekBookingConfirmation: (booking, trekName, startDate) =>
    sendEmail({
      to: booking.contactEmail,
      userId: booking.userId,
      subject: `Trek Reservation — ${booking.bookingCode} | JAUNPUR SOUL`,
      title: 'Your Himalayan Trek Booking',
      htmlBody: `<p>Namaste ${booking.contactName},</p>
        <p>Your trekking reservation is recorded:</p>
        <ul>
          <li><strong>Booking ID:</strong> ${booking.bookingCode}</li>
          <li><strong>Trek:</strong> ${trekName}</li>
          <li><strong>Start Date:</strong> ${new Date(startDate).toDateString()}</li>
          <li><strong>Participants:</strong> ${booking.participantCount}</li>
          <li><strong>Total Amount:</strong> ₹${Number(booking.totalAmount).toLocaleString('en-IN')}</li>
        </ul>`,
    }),
};

module.exports = { sendEmail, sendAdminAlert, emailTemplates };
