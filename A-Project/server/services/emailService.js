import nodemailer from 'nodemailer';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console({ format: winston.format.simple() })],
});

const isEmailConfigured =
  process.env.EMAIL_USER &&
  process.env.EMAIL_USER !== 'mock_user' &&
  process.env.EMAIL_PASS &&
  process.env.EMAIL_PASS !== 'mock_pass';

let transporter = null;

if (isEmailConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: process.env.EMAIL_PORT === '465', // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  logger.info('Nodemailer SMTP Transporter initialized.');
} else {
  logger.warn('SMTP settings missing or mock. Emails will be logged to console instead of sent.');
}

export const sendEmail = async ({ to, subject, html, text }) => {
  if (isEmailConfigured && transporter) {
    try {
      const info = await transporter.sendMail({
        from: `"E-Commerce Premium Marketplace" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]*>/g, ''), // Basic html-to-text strip
      });
      logger.info(`Email sent successfully: ${info.messageId}`);
      return info;
    } catch (err) {
      logger.error(`Error sending email: ${err.message}`);
      throw err;
    }
  } else {
    logger.info(`
================ MOCK EMAIL SENT ================
To: ${to}
Subject: ${subject}
Content: ${text || html.substring(0, 300)}...
=================================================
    `);
    return { mockSent: true, messageId: `mock_${Date.now()}` };
  }
};

export const sendVerificationOTP = async (email, otp) => {
  const subject = 'Verify Your Account - E-Commerce Premium';
  const html = `
    <div style="font-family: Arial, sans-serif; background-color: #0F0F10; color: #FFFFFF; padding: 20px; border-radius: 8px; max-width: 600px; margin: auto;">
      <h2 style="color: #10B981; border-bottom: 1px solid #27272A; padding-bottom: 10px;">Verify Your Email Address</h2>
      <p style="font-size: 16px;">Welcome! Please verify your account using the OTP below:</p>
      <div style="background-color: #1A1A1E; padding: 15px; border-radius: 6px; text-align: center; margin: 20px 0; border: 1px solid #27272A;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #10B981;">${otp}</span>
      </div>
      <p style="font-size: 14px; color: #A1A1AA;">This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
    </div>
  `;
  return sendEmail({ to: email, subject, html });
};

export const sendPasswordReset = async (email, token) => {
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
  const subject = 'Password Reset Request - E-Commerce Premium';
  const html = `
    <div style="font-family: Arial, sans-serif; background-color: #0F0F10; color: #FFFFFF; padding: 20px; border-radius: 8px; max-width: 600px; margin: auto;">
      <h2 style="color: #10B981; border-bottom: 1px solid #27272A; padding-bottom: 10px;">Reset Your Password</h2>
      <p style="font-size: 16px;">You requested a password reset. Click the button below to choose a new password:</p>
      <div style="text-align: center; margin: 20px 0;">
        <a href="${resetUrl}" style="background-color: #10B981; color: #FFFFFF; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="font-size: 14px; color: #A1A1AA;">If the button above does not work, copy and paste this URL into your browser:</p>
      <p style="font-size: 12px; color: #3B82F6; word-break: break-all;">${resetUrl}</p>
      <p style="font-size: 14px; color: #A1A1AA; margin-top: 20px;">This link is valid for 1 hour.</p>
    </div>
  `;
  return sendEmail({ to: email, subject, html });
};

export const sendInvoiceEmail = async (email, order) => {
  const subject = `Order Confirmed #${order.parentOrderId.substring(0, 8)}`;
  const itemsListHtml = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #27272A; color: #E4E4E7;">${item.title} x ${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #27272A; text-align: right; color: #E4E4E7;">₹${item.price.toFixed(2)}</td>
    </tr>`
    )
    .join('');

  const html = `
    <div style="font-family: Arial, sans-serif; background-color: #0F0F10; color: #FFFFFF; padding: 20px; border-radius: 8px; max-width: 600px; margin: auto;">
      <h2 style="color: #10B981; border-bottom: 1px solid #27272A; padding-bottom: 10px;">Order Confirmation</h2>
      <p>Thank you for shopping with us! Your order has been placed and is currently being processed.</p>
      <p style="font-weight: bold; color: #E4E4E7;">Order ID: ${order.parentOrderId}</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background-color: #1A1A1E; color: #10B981;">
            <th style="padding: 10px; text-align: left;">Item</th>
            <th style="padding: 10px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsListHtml}
          <tr>
            <td style="padding: 10px; font-weight: bold; color: #10B981;">Total (incl. Delivery & GST)</td>
            <td style="padding: 10px; text-align: right; font-weight: bold; color: #10B981;">₹${order.totals.total.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
      <p style="font-size: 14px; color: #A1A1AA;">We'll email you updates as the order status changes.</p>
    </div>
  `;
  return sendEmail({ to: email, subject, html });
};
