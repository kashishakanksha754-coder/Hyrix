// POST /api/lead: receives the website's free-trial / plan / talk-to-sales forms and emails them to the team,
// with a short confirmation to the visitor. Env: RESEND_API_KEY, MAIL_FROM, TEAM_EMAIL.
import { sendMail, htmlEmail, teamConfigured, EMAIL_RE } from './_mail.js';

const PLAN_NAMES = { free: 'Free trial', starter: 'Starter', growth: 'Growth', enterprise: 'Enterprise' };
const clip = (v, n) => String(v ?? '').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!teamConfigured()) return res.status(503).json({ error: 'not_configured' });

  const b = req.body || {};
  const lead = {
    type: ['trial', 'plan', 'sales'].includes(b.type) ? b.type : 'sales',
    plan: PLAN_NAMES[b.plan] ? b.plan : null,
    billing: b.billing === 'annual' ? 'annual' : (b.billing === 'monthly' ? 'monthly' : null),
    name: clip(b.name, 120), email: clip(b.email, 200), company: clip(b.company, 160),
    seats: clip(b.seats, 10), teamSize: clip(b.teamSize, 40), hiringVolume: clip(b.hiringVolume, 60), message: clip(b.message, 3000),
  };
  if (!lead.name || !lead.company || !EMAIL_RE.test(lead.email)) return res.status(400).json({ error: 'invalid' });

  const label = { trial: 'Free trial request', plan: `Plan sign-up: ${PLAN_NAMES[lead.plan] || ''} (${lead.billing || 'monthly'})`, sales: 'Talk to sales' }[lead.type];
  const lines = [
    `Name: ${lead.name}`, `Email: ${lead.email}`, `Company: ${lead.company}`,
    lead.plan && `Plan: ${PLAN_NAMES[lead.plan]}`, lead.billing && `Billing: ${lead.billing}`,
    lead.seats && `Seats: ${lead.seats}`, lead.teamSize && `Team size: ${lead.teamSize}`,
    lead.hiringVolume && `Hiring volume: ${lead.hiringVolume}`, lead.message && `\nMessage:\n${lead.message}`,
  ].filter(Boolean).join('\n');

  try {
    await sendMail({ to: process.env.TEAM_EMAIL, subject: `[HYRIX website] ${label} · ${lead.company}`, text: lines,
      html: htmlEmail(`${label} · ${lead.company}`, lines, 'Reply to this email to contact the visitor directly.'), replyTo: lead.email });
    const thanks = {
      trial: `Thanks for starting a HYRIX free trial. We're setting up your 14-day workspace for ${lead.company} and will email you the sign-in details shortly.`,
      plan: `Thanks for choosing the HYRIX ${PLAN_NAMES[lead.plan] || ''} plan (${lead.billing || 'monthly'} billing). Our team will be in touch shortly to set up ${lead.company}'s workspace.`,
      sales: `Thanks for reaching out. Our team will reply to you shortly to set up a walkthrough of HYRIX for ${lead.company}.`,
    }[lead.type];
    await sendMail({ to: lead.email, subject: 'We got your request · HYRIX', text: `Hi ${lead.name.split(/\s+/)[0]},\n\n${thanks}\n\nThe HYRIX team`, replyTo: process.env.TEAM_EMAIL })
      .catch((e) => console.error('[lead] confirmation failed', e && e.message));
  } catch (e) {
    console.error('[lead] send failed', e && e.message);
    return res.status(502).json({ error: 'send_failed' });
  }
  return res.status(200).json({ ok: true });
}
