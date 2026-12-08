# Site build spec: the contract every module follows

Static site with no build step. Plain `<script>` files (no ES modules), so it also opens from `file://`. All shared settings live in `js/config.js` (`window.HYRIX`); read it, never duplicate it.
Serve locally with `npx serve site` or `python3 -m http.server -d site 8080`.

## The experience
One full-screen **stage** pinned while the user scrolls through a tall `#film` section (`HYRIX.filmScrollVh` vh). Scrolling scrubs a 35-second film and drives 6 **beats** (`HYRIX.beats`). Each beat has a voiceover line, a caption and code-drawn product UI over the footage. After the film comes `#finale` ("Hear it yourself", pricing, CTA, footer). The whole page is about 90 seconds of scrolling.

**Nothing may ever be blank.** With no film files (not generated yet, or failed to load), `ambient.js` paints a full cinematic fallback scene for every beat, and the site must still look finished. With the film, ambient draws only the transparent extras (funnel, dust).

## Layers inside `.stage` (bottom → top)
| z | Element | Owner |
|---|---|---|
| 1 | `<video id="film-video">` | main.js |
| 2 | `<canvas id="ambient">` (transparent unless in fallback mode) | ambient.js |
| 3 | `.grade` (vignette + subtle grain, CSS only) | base.css |
| 4 | `#beats` (overlay UI; pointer-events:none except cards/buttons) | beats.js / beats.css |
| 5 | `#caption` (aria-live="polite") | main.js |
| 6 | `#chapters` (chapter rail) | main.js |

## File ownership: edit only your own files
| File | Owner |
|---|---|
| `js/config.js`, `SPEC.md` | lead (read only for agents) |
| `index.html`, `css/base.css`, `js/main.js` | ENGINE |
| `js/ambient.js` | AMBIENT |
| `js/beats.js`, `css/beats.css` | BEATS |
| `js/audio.js`, `assets/audio/*` | AUDIO |
| `assets/video/*` (via `production/scripts/build-film.sh`) | FILM |

Script order in index.html: `config.js, audio.js, ambient.js, beats.js, main.js`. CSS: `base.css`, then `beats.css`.
Fonts (Google Fonts): **Instrument Serif** (cinematic display lines, often italic) and **Inter** (400/500/600, UI and body).

## Design tokens (defined in base.css `:root`; every module uses these variables)
```
--bg: #07060d;  --bg-2: #0e0b1a;
--ink: #f4f1ff; --ink-2: rgba(244,241,255,.72); --ink-3: rgba(244,241,255,.48);
--violet: #7c5cff; --violet-2: #a78bfa; --violet-glow: rgba(124,92,255,.45);
--coral: #ff7a59; --coral-2: #ffb199; --amber: #f5b544; --green: #4ade80; --red: #f87171;
--glass: rgba(18,14,34,.58); --glass-border: rgba(167,139,250,.22);
--radius: 18px; --blur: 18px;
--font-display: 'Instrument Serif', Georgia, serif;
--font-ui: 'Inter', system-ui, -apple-system, sans-serif;
--ease: cubic-bezier(.2,.7,.1,1);
```
The site is dark only by design (cinematic). Body text is at least 14px. Cards are frosted glass (`--glass`, `backdrop-filter: blur(var(--blur))`, 1px `--glass-border`). Accent glow is violet; the coral accent marks success and humans. **No horizontal scroll at 360px width.** Respect `prefers-reduced-motion`.

## Runtime contract
`main.js` runs **the only `requestAnimationFrame` loop** and calls, every frame:
```js
Ambient.update(state);   // ambient.js
Beats.update(state);     // beats.js
```
`state`:
```js
{
  p,          // 0..1 progress through #film
  index,      // current beat index 0..5 (-1 before the film, 6 = finale)
  beat,       // HYRIX.beats[index] or null
  t,          // 0..1 progress inside the current beat
  beatsT,     // array of 6 local progresses, each clamped 0..1 (lets modules cross-fade neighbours)
  vtime,      // current film time in seconds (smoothed)
  hasVideo,   // true once the film is loaded and playable
  reduced,    // prefers-reduced-motion
  mobile,     // innerWidth < 760
  now, dt,    // ms timestamp, ms since the last frame
  soundOn     // Sound.isOn()
}
```
Init calls (main.js, after DOMContentLoaded): `Ambient.init(canvasEl)`, `Beats.init(beatsEl)`, `Beats.initFinale(finaleEl)`, `Sound.init()`.

### Events (window CustomEvents)
- `hyrix:pick`: dispatched by ambient.js when a funnel particle is clicked. `detail = { id, label, score, band, breakdown:{skills,title,experience,location,education,recency}, reached, status: 'advanced'|'not-advanced'|'human-review'|'shortlisted', x, y }`. beats.js shows the "why" card.
- `hyrix:sound`: `detail = { on }`, dispatched by audio.js when sound is toggled.

### Sound API (audio.js → `window.Sound`)
```js
Sound.init()            // loads assets/audio/manifest.json (fails quietly)
Sound.enable()/disable()/toggle()/isOn()
Sound.playVO(id)        // id = beat id or 'finale'; stops the previous VO, ducks the music
Sound.stopVO()
Sound.playSample(onLine, onEnd) // plays the sample pre-screen conversation; onLine(index, line) as each line starts
Sound.stopSample()
Sound.voDuration(id)    // seconds, or null
```
Music starts on enable() and loops softly, then fades out on disable(). Everything must fail silently if files are missing. Store the sound preference in localStorage inside try/catch.

### Video timing (main.js)
`film.json` gives `clipStarts`. Beat video range = `clipStarts[first clip]` → `clipStarts[last clip + 1]` (or duration). If `hold` is set, the range plays over `t ∈ [0, hold]` and then holds on its last frame. If film.json can't be fetched, split `video.duration` evenly into `clipCount` parts. Use `film-720.mp4` when `innerWidth < 900`. Scrub by easing `vtime` toward its target and setting `video.currentTime` only when `!video.seeking` and the change is more than 1/60 s.

### Debug URL parameters (main.js)
`?beat=2&t=0.6` scrolls straight to that point on load. `?novideo=1` forces fallback mode. `?gate=0` skips the entry gate. These are needed for automated screenshots.

## Product truth: copy rules (from the BRD; do not break)
- Never say: GDPR / any compliance claim, "video interviewer" (the AI interviewer is **voice**), bias-free / bias-aware, diverse shortlists, "no candidate accounts", "10× faster", multiple languages, $ prices.
- "1,000 → 10" is an **illustrative scenario**: label it.
- The sample people and data are illustrative: label demo cards "Sample".
- True facts you may use: match score 0–100 (weights skills 40 / title & meaning 20 / experience 15 / location 10 / education 10 / recency 5; bands Strong ≥80, Good ≥60, Fair ≥40, Low <40); voice pre-screen up to 8 min with knock-out checks (experience, location, right to work, certification, shift) and noted answers (notice period, salary vs budget); assessments (multiple choice, coding, open-ended, spoken) with integrity monitoring (tab switches, copy-paste blocked, leaving full screen, face absent, multiple faces, phone, audio anomalies, screen-share loss; integrity score 100 − 10 per event; the session ends after 3 events); borderline scores go to a person and nothing is auto-rejected at assessment; AI voice interview up to 30 min (Technical / Managerial / HR / Case study) with strengths, concerns and keyword matches; expert review (Suitable / Not suitable / Need more info + reasons); offers signed by typed name; overall evaluation = résumé 15 + pre-screen 20 + assessment 25 + interview 40; every automated decision logged to an audit trail; résumés by portal, bulk upload, or email inbox.
