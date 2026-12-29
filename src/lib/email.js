import "server-only";
import nodemailer from "nodemailer";
import { formatDate } from "./utils";

const SENDER_EMAIL = process.env.SMTP_USER || "ideachat100@gmail.com";

function getTransporter() {
  const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;
  if (!pass) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: true,
    auth: {
      user: SENDER_EMAIL,
      pass,
    },
  });
}

function wrapHtml(title, bodyHtml) {
  return `
  <div style="font-family:Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden">
      <div style="background:#0f172a;color:#ffffff;padding:20px 24px">
        <h1 style="margin:0;font-size:20px;font-weight:800">StockMate</h1>
        <p style="margin:4px 0 0;font-size:12px;color:#cbd5e1">${title}</p>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6">
        ${bodyHtml}
      </div>
      <div style="border-top:1px solid #e2e8f0;padding:14px 24px;font-size:12px;color:#64748b;background:#f8fafc">
        Sent by StockMate (${SENDER_EMAIL})
      </div>
    </div>
  </div>`;
}

export async function sendEmail({ to, subject, html }) {
  if (!to) return false;
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[email] SMTP_PASS not set — skipped sending "${subject}" to ${to}`);
    return false;
  }
  try {
    await transporter.sendMail({
      from: `StockMate <${SENDER_EMAIL}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (err) {
    console.error(`[email] Failed to send "${subject}" to ${to}:`, err?.message || err);
    return false;
  }
}

export async function sendWelcomeEmail(business) {
  return sendEmail({
    to: business.email,
    subject: `Welcome to StockMate, ${business.name}!`,
    html: wrapHtml(
      "Welcome to StockMate",
      `<p>Hi <b>${business.name}</b>,</p>
       <p>Your StockMate business account has been created successfully! You can now manage your Online Stock, Local Stock, Invoices, and Project Ledger in one place.</p>
       <p>ආයුබෝවන්! ඔබගේ StockMate ව්‍යාපාර ගිණුම සාර්ථකව නිර්මාණය විය. දැන් Settings හරහා ඔබගේ Profile සම්පූර්ණ කර Subscription සක්‍රීය කරගන්න.</p>`
    ),
  });
}

export async function sendSubscriptionActivatedEmail(business, months, expiresAt) {
  const expText = formatDate(expiresAt, false);
  return sendEmail({
    to: business.email,
    subject: `Subscription Activated (${months} Month${months > 1 ? "s" : ""}) – StockMate`,
    html: wrapHtml(
      "Subscription Activated",
      `<p>Hi <b>${business.name}</b>,</p>
       <p>Your StockMate subscription has been confirmed and activated for <b>${months} month(s)</b>.</p>
       <p style="background:#ecfdf5;border:1px solid #a7f3d0;padding:12px;border-radius:10px;color:#065f46">
         <b>Valid until:</b> ${expText}
       </p>
       <p>ඔබගේ Subscription එක මාස ${months}ක් සඳහා සක්‍රීය කරන ලදී. (${expText} දක්වා වලංගුයි)</p>`
    ),
  });
}

export async function sendExpiryWarningEmail(business, daysLeft, expiresAt) {
  const expText = formatDate(expiresAt, false);
  return sendEmail({
    to: business.email,
    subject: `Action Needed: Your StockMate subscription expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
    html: wrapHtml(
      "Subscription Expiring Soon",
      `<p>Hi <b>${business.name}</b>,</p>
       <p>Your StockMate subscription will expire in <b>${daysLeft} day(s)</b> on <b>${expText}</b>.</p>
       <p style="background:#fffbeb;border:1px solid #fde68a;padding:12px;border-radius:10px;color:#92400e">
         Please renew your subscription from <b>Dashboard → Subscription</b> before ${expText} to avoid automatic cancellation.
       </p>
       <p>ඔබගේ Subscription එක අවසන් වීමට තව දින ${daysLeft}ක් (${expText}) පමණි. කරුණාකර ඉක්මනින් Renew කරන්න.</p>`
    ),
  });
}

export async function sendSubscriptionExpiredEmail(business) {
  return sendEmail({
    to: business.email,
    subject: `Your StockMate subscription has expired`,
    html: wrapHtml(
      "Subscription Expired",
      `<p>Hi <b>${business.name}</b>,</p>
       <p style="background:#fef2f2;border:1px solid #fecaca;padding:12px;border-radius:10px;color:#991b1b">
         Your StockMate subscription has expired and has been automatically deactivated.
       </p>
       <p>You can renew anytime from <b>Dashboard → Subscription</b> to continue adding products.</p>
       <p>ඔබගේ Subscription කාලය අවසන් වී ඇත. නැවත සක්‍රීය කිරීමට Dashboard → Subscription වෙත පිවිසෙන්න.</p>`
    ),
  });
}
