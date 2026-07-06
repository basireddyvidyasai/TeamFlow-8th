const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');
const User = require('../models/User');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

async function sendEmail(user, notification) {
  if (!user.emailNotifications) return { sent: false, reason: 'opt-out' };

  const transport = getTransporter();
  if (!transport) {
    console.log(`[Email mock] To: ${user.email} | ${notification.title}: ${notification.message}`);
    return { sent: false, reason: 'no-smtp' };
  }

  try {
    await transport.sendMail({
      from: process.env.FROM_EMAIL || 'teamflow@example.com',
      to: user.email,
      subject: `[TeamFlow] ${notification.title}`,
      text: notification.message,
      html: `<p>${notification.message}</p><p><a href="${notification.link || '#'}">View in TeamFlow</a></p>`,
    });
    return { sent: true };
  } catch (err) {
    console.error('Email send failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function createNotification({ userId, type, title, message, link, dedupeKey, metadata = {} }) {
  const existing = await Notification.findOne({ dedupeKey });
  if (existing) return existing;

  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    link,
    dedupeKey,
    metadata,
  });

  const user = await User.findById(userId);
  if (user) {
    const emailResult = await sendEmail(user, notification);
    notification.emailSent = emailResult.sent;
    if (!emailResult.sent && emailResult.reason && emailResult.reason !== 'opt-out' && emailResult.reason !== 'no-smtp') {
      notification.metadata = { ...notification.metadata, emailError: emailResult.reason };
    }
    await notification.save();
  }

  return notification;
}

module.exports = { createNotification, sendEmail };
