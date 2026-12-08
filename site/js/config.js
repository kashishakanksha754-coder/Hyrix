/* Shared configuration: the single source of truth for every module.
   To rename the brand (e.g. to "Verbi"), change `brand` here and regenerate the voiceover. */
window.HYRIX = {
  brand: 'HYRIXAI',
  /* Only "Sign in" leaves this site: it opens the existing dashboard login. Nothing else links to the old website. */
  appBase: 'https://uat.hyrixai.com',
  links: { login: '/login' },
  /* Where the on-site forms (free trial, plan sign-up, talk to sales) send their details. Set ONE of these to go live:
     endpoint: a URL that accepts a JSON POST (e.g. a Formspree form URL or your own API);
     email:    an address; submitting then opens the visitor's email app with everything pre-filled. */
  leads: { endpoint: '/api/lead', email: '' },
  /* Website AI assistant (server: /api/chat, Claude). */
  assistant: { endpoint: '/api/chat' },


  film: {
    desktop: 'assets/video/film-1080.mp4',
    mobile: 'assets/video/film-720.mp4',
    poster: 'assets/video/poster.jpg',
    meta: 'assets/video/film.json',   // { duration, clipStarts[] }, written by production/scripts/build-film.sh
    clipCount: 7                       // used to split the duration evenly if film.json can't be fetched (e.g. file://)
  },

  audio: {
    manifest: 'assets/audio/manifest.json'
  },

  /* Scroll story. `weight` = share of the film section's scroll length.
     `clips` = which film clips (0-based) play during this beat.
     `hold`  = fraction of the beat over which the clips play; afterwards the last frame holds
               (used by "read" so the code-driven funnel has room to run over the particle frame). */
  beats: [
    { id: 'problem',   label: 'The pile',           weight: 1.0, clips: [0],
      /* *asterisks* mark the key phrase shown in the brand gradient in the subtitle */
      caption: 'Right now, a *thousand applications* are waiting. One recruiter. And the *right person* is somewhere in that pile.' },
    { id: 'read',      label: 'Read & rank',        weight: 1.6, clips: [1], hold: 0.3,
      caption: '{brand} *reads every résumé*, scores it against the role, and shows you *exactly why*.' },
    { id: 'prescreen', label: 'Pre-screen call',    weight: 1.3, clips: [2],
      caption: 'Then it *calls them*. A *real voice conversation* that checks what matters, before anyone books a meeting.' },
    { id: 'assess',    label: 'Assessment',         weight: 1.2, clips: [3],
      caption: 'It runs the assessment and *keeps it honest*, logging every integrity event for *a person to review*.' },
    { id: 'interview', label: 'Interview & expert', weight: 1.3, clips: [4],
      caption: 'It *interviews in depth*. Your experts add *their verdict*.' },
    { id: 'offer',     label: 'Offer & morning',    weight: 1.6, clips: [5, 6],
      caption: "The *offer goes out*. And when you're back at your desk, your *shortlist is waiting*, with every decision on the record." }
  ],
  finaleCaption: '{brand}. *One AI* for the *whole hiring journey*.',

  /* Height of the film section in viewport heights (scroll length of the whole story). */
  filmScrollVh: 950,

  /* Funnel (beat "read"): gate x-positions as a fraction of stage width. ambient.js draws the gates, beats.js labels them. */
  funnel: {
    total: 1000,
    gates: [
      { x: 0.20, label: 'Read & score',  survivors: 1000 },
      { x: 0.33, label: 'Pre-screen',    survivors: 320 },
      { x: 0.46, label: 'Assessment',    survivors: 120 },
      { x: 0.59, label: 'Interview',     survivors: 45 },
      { x: 0.72, label: 'Expert review', survivors: 18 },
      { x: 0.85, label: 'Offer',         survivors: 10 }
    ],
    illustrativeNote: 'Illustrative scenario'
  },

  /* Plans: from "Hyrix / Recruit AI: Pricing Plans" (final plan structure, USD, Nov 2026).
     Internal figures on that sheet (COGS, gross margin, cost basis) are intentionally NOT published. */
  plans: [
    { id: 'free', name: 'Free trial', for: 'Try before buying', price: '$0', per: '/ 14 days', billing: 'No card needed',
      limits: [['1', 'seat'], ['1', 'active job'], ['50', 'AI résumé screens + assessments (total)'], ['3', 'AI voice screens: pre-screen + interview (total)']],
      addons: [], cta: 'Start free trial' },
    { id: 'starter', name: 'Starter', for: 'SMB / direct company', price: '$249', per: '/mo', billing: 'Monthly · annual saves ~15%',
      limits: [['3', 'seats'], ['5', 'active jobs'], ['300', 'AI résumé screens + assessments / mo'], ['30', 'AI voice screens / mo']],
      addons: ['Voice: +10 screens for $35 ($3.50 each)', 'Résumés: $5 per 100 (min 100)'], cta: 'Choose Starter' },
    { id: 'growth', name: 'Growth', for: 'Recruitment agency', price: '$749', per: '/mo', billing: 'Monthly · annual saves ~15%', highlight: true, tag: 'Best for agencies',
      limits: [['10', 'seats'], ['25', 'active jobs'], ['1,500', 'AI résumé screens + assessments / mo'], ['100', 'AI voice screens / mo']],
      addons: ['Voice: +25 screens for $75 ($3.00 each)', 'Résumés: $4 per 100 (min 300)'], cta: 'Choose Growth' },
    { id: 'enterprise', name: 'Enterprise', for: 'Enterprise', price: '$2,499', pre: 'From', per: '/mo', billing: 'Annual contract only',
      limits: [['Unlimited', 'seats'], ['Unlimited', 'active jobs'], ['8,000', 'AI résumé screens + assessments / mo'], ['300', 'AI voice screens / mo']],
      addons: ['Voice: +50 screens for $125 ($2.50 each)', 'Résumés: $3 per 100 (min 1,000)'], cta: 'Talk to sales' }
  ],
  pricingSub: 'Start free for 14 days. No card needed. Prices in USD.',
  voiceRules: {
    title: 'How voice screens are counted',
    lead: '1 voice screen = 15 minutes of AI call time (pre-screen or interview).',
    points: ['Every call counts as at least 1 screen.', 'After 15 minutes, time is counted in 5-minute blocks.', 'Your balance shows as screens + minutes, e.g. “17 screens + 10 min left”.'],
    examples: [['6 min call', '1 screen'], ['16 min call', '1 screen + 5 min'], ['38 min call', '2 screens + 10 min']]
  },
};

/* Helpers shared by modules */
window.HYRIX.t = function (s) { return String(s).replace(/\{brand\}/g, window.HYRIX.brand); };
window.HYRIX.url = function (key) { return window.HYRIX.appBase + (window.HYRIX.links[key] || '/'); };
