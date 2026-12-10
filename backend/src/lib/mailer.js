import nodemailer from 'nodemailer';

// Recipient comes only from .env so no personal address is stored in the repository
export const CONTACT_TO = process.env.CONTACT_TO;

const resendApiKey = process.env.RESEND_API_KEY;
const resendFrom = process.env.RESEND_FROM || 'Šećerless <onboarding@resend.dev>';
const transporter = CONTACT_TO && process.env.SMTP_USER && process.env.SMTP_PASS
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (Number(process.env.SMTP_PORT) || 465) === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

export async function sendMail({ subject, text, html, replyTo }) {
  if (!CONTACT_TO) {
    console.warn('CONTACT_TO not set — email not sent:', subject);
    return false;
  }

  if (resendApiKey) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: ['Bearer', resendApiKey].join(' '),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [CONTACT_TO],
        subject,
        text,
        ...(html ? { html } : {}),
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(`Resend email request failed (${response.status}): ${result?.message || 'Unknown API error'}`);
    }
    return true;
  }

  if (transporter) {
    await transporter.sendMail({
      from: `"Šećerless" <${process.env.SMTP_USER}>`,
      to: CONTACT_TO,
      replyTo,
      subject,
      text,
      ...(html ? { html } : {}),
    });
    return true;
  }

  console.warn('RESEND_API_KEY or SMTP_USER/SMTP_PASS not set — email not sent:', subject);
  return false;
}
