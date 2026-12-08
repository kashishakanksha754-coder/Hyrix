# HYRIXAI cinematic website: plan and status

Started 12 Nov 2026; first full version built 26 Nov 2026.

## Where we are (updated 26 Nov 2026): first full version BUILT ✅
- The site is in `site/`. View it locally: `cd site && python3 -m http.server 8080`, then open http://localhost:8080 (or `npx serve site`).
- Film: 34 s, 7 PixVerse clips chained frame-to-frame (`production/keyframes`, `production/clips`). Rebuild with `production/scripts/build-film.sh`.
- Audio: narrator plus a 7-line sample call plus a music bed (`site/assets/audio`, log in `production/03-audio-log.md`).
- Credits: 320 (film) + 48 (audio) = 368 spent. **Balance 1,462.**
- QA: every beat checked on desktop, mobile, video mode and no-video mode; sound playback verified. Screenshot tool: `production/qa/run.sh`.
- Debug URLs: `?gate=0&beat=3&t=0.5`, `?novideo=1`.

### Known small issues / next ideas
- Film: a brief room morph mid-C3 (particles → candidate), a fast light flash at C6→C7, and a blurry shape for about 1 s in C2. A re-roll is about 40 credits each, if wanted.
- Voices were picked from descriptions; listen and swap if needed (about 2–3 credits per line).
- Desktop film is 23 MB (loaded behind the entry gate; the animated fallback covers the wait).
- `site/dev/` holds test pages; exclude it when deploying.
- Not yet deployed (Vercel is available when you want it). Brand rename → `site/js/config.js` plus regenerate 3 voice lines.


### Update 26 Nov (evening): autoplay + 60 fps + nyx-style redesign
- **Autoplay** ("Play the film" on the intro, a Play/Pause pill on the stage, Space key): the video is the master clock and never pauses; per-chapter speed of 0.5–1× is ramped smoothly so narration fits; narration is preloaded and cued from the film clock. Tested end to end: 0 stalls, about 47 s, glides into the finale. Scroll, arrow keys or wheel hand control back.
- **Manual scroll** now plays forward natively instead of seeking every frame (less jitter).
- **Film is 60 fps** (motion-interpolated in `build-film.sh`; the build takes about 1 hour on this Mac).
- **Redesign in the nyx.today design language** (black, Montserrat, a gradient serif-italic accent word, pill buttons, steppers): the new interactive intro (`css/intro.css`, `js/intro.js`) and a site-wide restyle. Briefs: `production/briefs/DESIGN-DIRECTION.md`, `INTRO.md`, `RESTYLE.md`.
- Known minor issue: in the no-video fallback, "11:48 PM." is low-contrast over the bright monitor-glow animation.


### LIVE on Vercel (26 Nov 2026)
- **https://hyrixai-cinematic.vercel.app** (Vercel project `hyrixai-cinematic`, account used by the local Vercel CLI).
- Deploy: `production/scripts/deploy.sh` (stamps assets, assembles `dist/` = site + `server/api`, deploys to Vercel production).
- On real hosts the film streams (Range requests); the whole-file download is used only on localhost.


### Update 27 Nov 2026
- Logo: the supplied logo is processed by `production/scripts/make-logo.py` into `site/assets/brand/` (dark-glow and original-colour light variants, favicon, apple-touch, og-image).
- Narration follows scroll: changing section fades the old line out immediately, and the new line fades in after about 0.45 s settled; the music dips and swells.
- "Hear it yourself" has floating HYRIX AI and Aanya avatars that light up while speaking.
- Light theme (sun/moon toggle in the nav, the intro and the phone menu; default dark; saved in localStorage `hyrix-theme`). The film stage stays dark in both themes. Brief: `production/briefs/THEME.md`.


### AI assistant + live forms (1 Dec 2026)
- "Ask HYRIX" chat widget (`site/js/assistant.js`, `css/assistant.css`) → `server/api/chat.js`: Claude Opus 5.5, low effort, server-side refusal fallbacks, prompt caching. Knowledge base in `server/api/_knowledge.js` (product, pricing, voice rules, copy rules).
- Agent tools: `email_visitor` (only to an address the visitor typed), `notify_team` (handoff to TEAM_EMAIL, reply-to visitor), `open_form` (opens trial/plan/sales form).
- Forms → `server/api/lead.js` emails TEAM_EMAIL plus a confirmation to the visitor.
- **To switch on, set Vercel env vars:** ANTHROPIC_API_KEY (assistant); RESEND_API_KEY, MAIL_FROM (sender on a Resend-verified domain), TEAM_EMAIL (forms, emails, handoffs). Until then both endpoints return 503 and the UI says it's not switched on.

## Files
| File | What's in it |
|---|---|
| [01-product-context.md](01-product-context.md) | What the platform really does (from the BRD), plans and pricing, and claims we must NOT make |
| [02-website-concepts.md](02-website-concepts.md) | The 6 directions and the recommended hybrid, beat by beat |
| [03-pixverse-budget.md](03-pixverse-budget.md) | Credit costs, budget split and generation rules |
| [04-open-questions-and-next-steps.md](04-open-questions-and-next-steps.md) | Decisions needed, the next steps and a prompt to resume with |

## Goal (in the owner's words, summarised)
A new website for HYRIXAI that feels **immersive, cinematic and alive**, not flat. It should be a scroll-through, story-like experience that **shows and tells** (video and voice) what the platform does, why it is the best and what it offers, with minimal reading. It should be interactive, but focused on showing the product and its unique selling point. It must stay **short**: not a long page and not slow, a unique presentation that makes visitors stay and leaves them amazed.
