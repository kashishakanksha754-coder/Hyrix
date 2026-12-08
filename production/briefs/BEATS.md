# BEATS agent brief

Goal: `site/js/beats.js` + `site/css/beats.css`, the code-drawn **product truth** layered over the film. These are frosted-glass UI moments that rise out of each scene and show what HYRIXAI really does, plus the finale (sample call, pricing, CTA, footer). This is what makes the site feel alive and credible: sharp, correct UI over emotional footage.

## Read first (mandatory)
`site/SPEC.md` (contract, tokens, **copy rules**), `site/js/config.js` (beats, funnel gates, plans, pricingNote, helpers) and `production/01-shot-list-and-prompts.md` (what the footage shows behind your cards; keep cards out of the centre third where the subject is: use the left/right edges and the lower area).
You own ONLY `site/js/beats.js` and `site/css/beats.css` (plus test files `site/dev/beats-*`). A plain script exposing `window.Beats = { init(el), update(state), initFinale(el) }`. No own rAF loop.

## Mechanics
- `init(el)` builds one `.beat[data-beat=id]` container per beat inside `#beats`. A beat is visible when `state.beatsT[i]` is in (0,1), with cross-fades at the edges (opacity from t: in over 0–0.08, out over 0.92–1).
- Reveal elements with `data-at="0.25"` (and an optional `data-out="0.8"`): add `.on` when t ≥ at (and t < out). CSS transitions do the animation (translateY 14px → 0, blur 6px → 0, opacity; staggered). Scrolling backwards reverses them.
- Number and progress animations (counters, rings, bars, timers, typing) are driven **directly by t** (scrub-linked, so they rewind on scroll back). Only write to the DOM when the displayed value changes.
- `#beats` has pointer-events:none; interactive cards/buttons set pointer-events:auto.
- Every demo card gets a small "Sample" tag. The funnel scene shows "Illustrative scenario".
- Mobile (< 760px): the cards become a compact stack at the bottom (above the caption), max 2 visible at once, ≥ 14px text, no horizontal overflow at 360px.
- Accessibility: cards are real text; decorative SVGs aria-hidden; respect reduced motion.

## Beat content (exact copy; illustrative data)
1. **problem**: a big serif italic line top-left: *"11:48 PM."* (at 0.1); below: "1,000 applications. One open role. One recruiter." (at 0.2); a small glass chip with a counter: "Unread résumés: 0 → 1,000" counting with t from 0.15 to 0.75.
2. **read**: top-left headline (serif) "Every résumé, read." + sub "Scored 0–100 against the role, and it shows its working." (at 0.3). **Gate labels**: small uppercase labels positioned at `left: gates[i].x * 100%` near the bottom third, fading in at 0.3, each with a live count that ticks down as particles pass (derive it from t: gate i becomes active at t ≈ 0.25 + i*0.11; show its `survivors`). A bottom-right chip: "1,000 in → 10 shortlisted" + the "Illustrative scenario" tag. A hint chip "Tap any light to see why it moved" (pulsing dot) from 0.4. **Pick card**: listen for `hyrix:pick`. Show a glass card near (but clamped inside the viewport, never covering the click point) with: label, a **match ring** (SVG, score + band colour: Strong = coral, Good = violet, Fair = amber, Low = muted), six labelled bars with weights (Skills 40% · Title & meaning 20% · Experience 15% · Location 10% · Education 10% · Recency 5%), "Reached: <gate>", a status line (advanced / not advanced / held for human review: "A person reviews borderline results" / shortlisted), and a footer "✓ Logged to audit trail". Closes on ×, Esc, clicking elsewhere, or leaving the beat.
3. **prescreen**: left card "AI pre-screen · Live" with a pulsing red dot, an animated voice waveform (CSS bars, animated only while visible), and transcript lines revealed with t (typed character by character by t):
   - HYRIXAI: "Hi Aanya, I'm HYRIXAI, an AI assistant calling about the Senior Backend Engineer role."
   - Aanya: "Hi! Yes, go ahead."
   - HYRIXAI: "The role is three days a week in our Bengaluru office. Does that work for you?"
   - Aanya: "Yes, that works for me."
   Right card "Knock-out checks": ✓ Right to work · ✓ Min. 3 years' experience · ✓ Office 3 days/week (each ticking on in sequence), then "Noted": Notice period 30 days · Salary within budget. Footer: "Up to 8 minutes · transcript, recording and score." A small **match ring** "Aanya Sharma · 87 Strong" fills with t.
4. **assess**: left card "Assessment · Question 7 of 12 · Coding" with a timer counting down from 24:00 driven by t, and a progress dots row. Right card "Integrity": a big score 100 → 90 at t≈0.5 with an event row appearing "02:14 · Tab switch · logged (−10)". The colour stays green (≥ 80). A chip cloud of what's monitored: Tab switches · Copy-paste (blocked) · Full screen · Face presence · Multiple faces · Phone · Audio · Screen share. A bottom line: "Borderline score? A person reviews it. Nothing is rejected automatically."
5. **interview**: left card "AI interview · Technical · up to 30 min": Strengths: "Clear system-design thinking", "Owns trade-offs"; Concerns: "Limited Kubernetes depth"; Keywords matched: Kafka · PostgreSQL · Idempotency (chips). At 0.45, a right card "Expert review": "Priya R. · Staff Engineer", a verdict pill **Suitable** (coral), reason chips "Strong interview" "Skills match". At 0.65, a bottom-centre "Overall evaluation" stacked bar: Résumé 15% · Pre-screen 20% · Assessment 25% · Interview 40%, filling to **84 · Strong**.
6. **offer**: left card "Offer · Senior Backend Engineer", ₹42,00,000 / year, joining 6 Jan 2027, expiry in 7 days; a signature field where "Aanya Sharma" types itself in (driven by t 0.1–0.35, in a handwritten-feel serif italic) → a "Signed ✓" pill (coral) at 0.4. From 0.55 the morning card (right): *"9:02 AM"* (serif) "Your shortlist is ready." with 3 rows (avatar initials, name, score ring mini, stage): Aanya Sharma 84 · Offer signed; Rahul Mehta 81 · Interview; Sara Khan 78 · Expert review. Footer "✓ Every automated decision, on the audit trail."

## Finale (`initFinale(el)`, normal page flow after the film)
- A hero headline in big serif: *"One AI for the whole hiring journey."* Sub: "Read. Call. Assess. Interview. Review. Offer. With your team in control."
- A **journey strip** of 7 stages (Résumé → Pre-screen → Assessment → Interview → Expert review → Offer → Hired) with simple inline-SVG line icons, connected by a glowing line that draws in when scrolled into view (IntersectionObserver).
- A **"Hear it yourself"** panel: a big round play button and "Sample pre-screen call · 30 seconds". On click, `Sound.playSample(onLine, onEnd)` runs (guard if Sound is missing; show "Audio unavailable"), and a transcript shows each line as it plays (the active line is highlighted, with who is speaking). Stop button. Note under the player: "Sample call, recorded for this page." (Nothing else; make no claims about disclosure or compliance.)
- **Pricing** `<section id="pricing">`: from `HYRIX.plans` (the highlighted plan gets a violet glow border and the tag "For growing teams"), each card with name, price + per, credits, a feature list, and a CTA (Enterprise → `HYRIX.url('contact')` "Talk to sales"; others → `HYRIX.url('signup')` "Start free" / "Choose Starter" / "Choose Growth"). Below: `HYRIX.pricingNote`.
- **Final CTA**: serif *"Your next great hire is already in the pile."* plus buttons "Start free" (signup) and "Talk to sales" (contact).
- **Footer**: the brand, tagline "One AI for the whole hiring journey.", links Privacy (`HYRIX.url('privacy')`), Terms, Contact, Jobs, Sign in, and "© 2026 HYRIXAI". No compliance badges.
- Use `HYRIX.t()` / `HYRIX.brand` for every brand mention (the brand may change).

## Test (required)
`site/dev/beats-test.html`: a full-screen dark stage with a gradient placeholder background, loading `../js/config.js`, a stub `Sound` (if undefined), `../js/beats.js`, `../css/beats.css` and a minimal inline copy of the SPEC tokens (base.css may not exist yet; if it does, link `../css/base.css`). Its own rAF with a fake state from `?beat=N&t=X` (and a slider). A button that dispatches a fake `hyrix:pick`. Render the finale below. Screenshot via file://:
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1440,900 --virtual-time-budget=3000 --screenshot=<scratchpad>/beats-<n>.png "file:///Users/kashish/hyrix%20new%20website%20-ak/site/dev/beats-test.html?beat=2&t=0.7"`
Scratchpad: `/private/tmp/claude-501/-Users-kashish-hyrix-new-website--ak/accdf231-dc03-4e6f-9098-82e92f9621f5/scratchpad`. Shoot every beat at t = 0.3 and 0.8, the pick card, the finale (use `?finale=1` to scroll there; take a tall window like 1440×2600), and mobile 390×844 for beats 2, 4 and 6. View them with Read and iterate until it looks like a premium product launch (Apple / Linear / Stripe level): perfect alignment, consistent radii and spacing, crisp type, nothing cramped. `node --check` must pass.

## Final report
Files, a one-line summary per beat, interactions, known issues.
