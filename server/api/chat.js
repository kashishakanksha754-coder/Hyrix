// POST /api/chat: the HYRIX website assistant (Claude + tools). Vercel Node serverless function.
// Body: { messages: [{ role: "user" | "assistant", content: string }, ...] }  (plain-text history kept by the browser)
// Reply: { reply: string, actions: [{ type: "emailed" | "handoff" | "open_form", ... }] }
// Env: ANTHROPIC_API_KEY (required); RESEND_API_KEY + MAIL_FROM (+ TEAM_EMAIL) for the email tools.
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './_knowledge.js';
import { sendMail, htmlEmail, mailConfigured, teamConfigured, EMAIL_RE } from './_mail.js';

const client = new Anthropic();
const MODEL = 'claude-opus-5-5';
const MAX_TURNS = 30, MAX_CHARS = 2000, MAX_LOOPS = 5, MAX_EMAILS = 2;

const TOOLS = [
  {
    name: 'email_visitor',
    description: 'Email the visitor a short, self-contained answer or summary. Only use an address the visitor typed in this chat, and only after they agreed to receive it.',
    strict: true,
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['to', 'subject', 'body'],
      properties: {
        to: { type: 'string', description: "The visitor's email address, exactly as they typed it." },
        subject: { type: 'string', description: 'Short subject line.' },
        body: { type: 'string', description: 'Plain-text email body (no markdown), 60–220 words, friendly and specific.' },
      },
    },
  },
  {
    name: 'notify_team',
    description: 'Hand the conversation to the HYRIX team by email (sales, support, custom questions, or anything you could not fully answer). Use only with the visitor’s email and agreement.',
    strict: true,
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['visitor_email', 'visitor_name', 'topic', 'summary'],
      properties: {
        visitor_email: { type: 'string' },
        visitor_name: { type: 'string', description: 'Empty string if unknown.' },
        topic: { type: 'string', enum: ['sales', 'support', 'pricing', 'other'] },
        summary: { type: 'string', description: 'What the visitor needs, in 2–6 sentences, including any details they gave (company, team size, hiring volume).' },
      },
    },
  },
  {
    name: 'open_form',
    description: 'Open a form on the website for the visitor: free trial, a paid plan sign-up (Starter or Growth), or talk to sales (Enterprise and custom needs).',
    strict: true,
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['form', 'plan'],
      properties: {
        form: { type: 'string', enum: ['trial', 'plan', 'sales'] },
        plan: { type: 'string', enum: ['starter', 'growth', 'none'], description: 'For form "plan" only; otherwise "none".' },
      },
    },
  },
];

// Best-effort per-instance rate limit (serverless instances don't share memory).
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000, max = 30;
  const list = (hits.get(ip) || []).filter((t) => now - t < win);
  list.push(now); hits.set(ip, list);
  return list.length > max;
}

function cleanHistory(raw) {
  if (!Array.isArray(raw)) return null;
  const msgs = raw.slice(-MAX_TURNS).map((m) => ({
    role: m && m.role === 'assistant' ? 'assistant' : 'user',
    content: String((m && m.content) || '').slice(0, MAX_CHARS).trim(),
  })).filter((m) => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();      // must start with a user turn
  const merged = [];                                                 // merge accidental same-role neighbours
  for (const m of msgs) {
    const last = merged[merged.length - 1];
    if (last && last.role === m.role) last.content += '\n\n' + m.content; else merged.push({ ...m });
  }
  return merged.length && merged[merged.length - 1].role === 'user' ? merged : null;
}

async function runTool(name, input, ctx) {
  if (name === 'open_form') {
    const form = ['trial', 'plan', 'sales'].includes(input.form) ? input.form : 'sales';
    const plan = form === 'plan' && ['starter', 'growth'].includes(input.plan) ? input.plan : null;
    ctx.actions.push({ type: 'open_form', form, plan });
    return `The ${form}${plan ? ' (' + plan + ')' : ''} form will open on the visitor's screen as soon as they read your reply. Tell them it's there.`;
  }
  if (name === 'email_visitor' || name === 'notify_team') {
    if (ctx.emails >= MAX_EMAILS) return { error: 'Email limit for this message reached. Do not send more.' };
    const addr = String(name === 'email_visitor' ? input.to : input.visitor_email).trim();
    if (!EMAIL_RE.test(addr)) return { error: 'That is not a valid email address. Ask the visitor to check it.' };
    if (!ctx.userText.includes(addr.toLowerCase())) return { error: 'This address was not typed by the visitor in this chat. Ask them for their email address first.' };
    if (name === 'email_visitor') {
      if (!mailConfigured()) return { error: 'Email is not set up on this website yet. Apologise and suggest the forms or a later follow-up instead.' };
      const subject = String(input.subject || 'Your HYRIX answer').slice(0, 140);
      const body = String(input.body || '').slice(0, 4000);
      await sendMail({ to: addr, subject, text: body, html: htmlEmail(subject, body, 'You asked the HYRIX assistant to email you this answer.'), replyTo: process.env.TEAM_EMAIL || undefined });
      ctx.emails++; ctx.actions.push({ type: 'emailed', to: addr });
      return `Email sent to ${addr}.`;
    }
    if (!teamConfigured()) return { error: 'Team handoff is not set up on this website yet. Apologise and suggest the "Talk to sales" form.' };
    const subject = `[HYRIX assistant · ${input.topic}] ${input.visitor_name || addr}`;
    const transcript = ctx.history.map((m) => `${m.role === 'user' ? 'Visitor' : 'Assistant'}: ${m.content}`).join('\n\n');
    const text = `Visitor: ${input.visitor_name || '(name not given)'} <${addr}>\nTopic: ${input.topic}\n\nSummary:\n${input.summary}\n\n— Conversation —\n${transcript}`;
    await sendMail({ to: process.env.TEAM_EMAIL, subject, text, html: htmlEmail(subject, text, 'Reply to this email to answer the visitor directly.'), replyTo: addr });
    ctx.emails++; ctx.actions.push({ type: 'handoff', to: addr });
    return 'The team has been notified and will reply to the visitor by email.';
  }
  return { error: `Unknown tool ${name}` };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'not_configured' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return res.status(429).json({ error: 'rate_limited' });

  const history = cleanHistory(req.body && req.body.messages);
  if (!history) return res.status(400).json({ error: 'bad_request' });

  const ctx = {
    actions: [], emails: 0, history,
    userText: history.filter((m) => m.role === 'user').map((m) => m.content).join('\n').toLowerCase(),
  };
  const messages = history.map((m) => ({ role: m.role, content: m.content }));
  const replyParts = [];

  try {
    for (let loop = 0; loop < MAX_LOOPS; loop++) {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',                 // on a rare safety decline, the API retries on a fallback model
        output_config: { effort: 'low' },     // chat: fast, concise
        cache_control: { type: 'ephemeral' }, // caches the frozen system prompt + tools across turns
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        messages,
      });

      for (const b of response.content) if (b.type === 'text' && b.text.trim()) replyParts.push(b.text.trim());

      if (response.stop_reason === 'refusal') {
        replyParts.length = 0;
        replyParts.push("I can't help with that one, but I'm happy to answer questions about HYRIX, pricing or getting started.");
        break;
      }
      if (response.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: response.content }); continue; }
      if (response.stop_reason !== 'tool_use') break;

      messages.push({ role: 'assistant', content: response.content });
      const results = [];
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;
        let out;
        try { out = await runTool(block.name, block.input || {}, ctx); }
        catch (e) { console.error('[chat] tool failed', block.name, e && e.message); out = { error: 'That action failed. Apologise briefly and offer another way to help.' }; }
        const isErr = typeof out === 'object' && out && out.error;
        results.push({ type: 'tool_result', tool_use_id: block.id, content: isErr ? out.error : String(out), ...(isErr ? { is_error: true } : {}) });
      }
      messages.push({ role: 'user', content: results });
    }
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'rate_limited' });
    if (error instanceof Anthropic.AuthenticationError) { console.error('[chat] bad ANTHROPIC_API_KEY'); return res.status(503).json({ error: 'not_configured' }); }
    if (error instanceof Anthropic.APIError) { console.error('[chat] API error', error.status, error.message); return res.status(502).json({ error: 'upstream_error' }); }
    console.error('[chat] unexpected', error);
    return res.status(500).json({ error: 'server_error' });
  }

  const reply = replyParts.join('\n\n') || 'Sorry, I lost my train of thought. Could you ask that again?';
  return res.status(200).json({ reply, actions: ctx.actions });
}
