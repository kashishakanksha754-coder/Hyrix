// Email sending through Resend's REST API (https://resend.com/docs/api-reference/emails/send-email).
// Env: RESEND_API_KEY, MAIL_FROM (a sender on a domain verified in Resend, e.g. "HYRIX <hello@yourdomain.com>"),
//      TEAM_EMAIL (where handoffs and form leads go).
export function mailConfigured() {
  return !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export function teamConfigured() {
  return mailConfigured() && !!process.env.TEAM_EMAIL;
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function htmlEmail(title, bodyText, footer) {
  const paras = String(bodyText).split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;line-height:1.6">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#f7f6f1;font-family:Montserrat,Segoe UI,Arial,sans-serif;color:#0e0c1a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 18px;font-weight:700;letter-spacing:.12em;color:#5b4cf5">HYRIX</p>
<div style="background:#fff;border-radius:16px;padding:26px 24px;border:1px solid #eceaf3">
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3">${esc(title)}</h1>${paras}</div>
<p style="margin:18px 0 0;font-size:12px;color:#6b6880">${esc(footer || 'Sent by the HYRIX assistant.')}</p>
</div></body></html>`;
}

export async function sendMail({ to, subject, text, html, replyTo }) {
  if (!mailConfigured()) throw new Error('mail_not_configured');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: Array.isArray(to) ? to : [to],
      subject,
      text,
      html: html || htmlEmail(subject, text),
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`mail_failed_${res.status}: ${detail.slice(0, 200)}`);
  }
  return res.json();
}

export const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
