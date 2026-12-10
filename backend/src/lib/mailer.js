import nodemailer from 'nodemailer';

// Recipient comes only from .env so no personal address is stored in the repository
export const CONTACT_TO = process.env.CONTACT_TO;

const resendApiKey = process.env.RESEND_API_KEY;
const resendFrom = process.env.RESEND_FROM || 'Šećerless <onboarding@resend.dev>';
const mailerSendApiKey = process.env.MAILERSEND_API_TOKEN ||
  (resendApiKey?.startsWith('mlsn.') ? resendApiKey : null);
const mailerSendFrom = process.env.MAILERSEND_FROM || 'porudzbine@secerless.rs';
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

  if (mailerSendApiKey) {
    const response = await fetch('https://api.mailersend.com/v1/email', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: ['Bearer', mailerSendApiKey].join(' '),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: { email: mailerSendFrom, name: 'Šećerless' },
        to: [{ email: CONTACT_TO }],
        subject,
        text,
        ...(html ? { html } : {}),
        ...(replyTo ? { reply_to: { email: replyTo } } : {}),
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      let detail = body;
      try {
        const result = JSON.parse(body);
        detail = result.message || JSON.stringify(result.errors || result);
      } catch {
        // Keep the response body as a plain-text error detail.
      }
      throw new Error(`MailerSend email request failed (${response.status}): ${detail || 'Unknown API error'}`);
    }
    return true;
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

  console.warn('MAILERSEND_API_TOKEN, RESEND_API_KEY, or SMTP_USER/SMTP_PASS not set — email not sent:', subject);
  return false;
}
