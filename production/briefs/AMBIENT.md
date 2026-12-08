# AMBIENT agent brief

Goal: `site/js/ambient.js`, the canvas layer that (a) draws the interactive "1,000 résumés → shortlist" funnel, and (b) paints a full cinematic fallback scene for the whole story when the AI film isn't loaded, so the site is NEVER blank.

## Read first (mandatory)
`site/SPEC.md`, `site/js/config.js` (`HYRIX.beats`, `HYRIX.funnel`) and `production/01-shot-list-and-prompts.md` (what the real film shows: night office → monitor glow → particle space → violet orb beside a candidate → cooler assessment light with a ring → the orb grows in the interview → a bloom into a coral sunrise morning). The fallback should evoke the same journey abstractly.

You own ONLY `site/js/ambient.js` (plus test files `site/dev/ambient-*`). A plain script exposing `window.Ambient = { init(canvas), update(state) }`. **No own rAF loop**: main.js calls `update(state)` every frame; animate with `state.dt`.

## General
Canvas 2D. DPR capped at 2 (1.5 on mobile). Handle resize. Pre-render glow sprites offscreen; use `lighter` compositing. 60 fps on a laptop and ≥ 40 on a mid phone (fewer particles on mobile). With `state.reduced`, freeze drift but keep the scroll-driven changes. Palette: violet #7c5cff/#a78bfa, coral #ff7a59/#ffb199, amber #f5b544, bg #07060d. No text on the canvas.

## Mode A: `state.hasVideo === true`
Transparent. Only (1) a very subtle dust/bokeh layer, and (2) the funnel during beat "read" (index 1): fade in at t≈0.22–0.32 (the video holds on its particle frame from t=0.3) over a soft dark wash (~0.45 alpha), and fade out at t≈0.92–1.0.

## Mode B: `state.hasVideo === false` (fallback)
Paint the full frame. Drive it from `state.p` and `state.beatsT` so the scenes **morph continuously** (no hard switches):
1. problem: a deep indigo night, slow diagonal rain streaks, city bokeh, and a soft blurred violet "monitor glow" rectangle in the centre (no content) that grows and brightens until it fills the screen.
2. read: the glow dissolves into particles → the funnel.
3. prescreen: the survivors swirl into one glowing **orb** (layered radial glow, soft rim) centre-left, over a warm amber-to-violet dusk gradient. The rim ripples as if speaking (noise modulation).
4. assess: cooler tones; a thin rotating ring around the orb plus a slow scanning arc.
5. interview: the orb grows and pulses; soft concentric ripples; a warm rim light.
6. offer: the orb blooms into violet-white light that warms into a peach → coral → gold **sunrise** with gentle rays, ending calm and bright.
Before the film (index -1) and in the finale (index 6): a calm dark violet ambient.

## Funnel (both modes), beat "read", driven by `t`
- `HYRIX.funnel.total` particles (600 on mobile, same proportions). Seeded deterministic profiles: score 0–100 ≈ the weighted sum of the sub-scores (skills 40, title 20, experience 15, location 10, education 10, recency 5), and the furthest gate reached, so that the survivor counts match `gates[].survivors` (Offer = 10). Score correlates with distance travelled.
- ~12 particles at the Assessment gate are **held for human review**: they turn amber, pause, then some continue ("nothing auto-rejected; borderline goes to a person").
- Flow: particles enter from the left in a loose vertical band (the middle ~55% of the height), move right as t goes ~0.25 → 0.9, and narrow toward the centre line at each gate. At its last gate a particle drifts down and dims to ~15% (soft, no red). Survivors brighten; the final 10 glow **coral** with a halo by t≈0.85.
- Gates: thin glowing vertical lines at `gates[i].x * width` (beats.js renders the HTML labels).
- **Picking**: `canvas.style.pointerEvents='auto'` only while the funnel is visible, otherwise 'none'. Pointer cursor within 16px of a particle, with a hover ring. On click or tap, dispatch `hyrix:pick` with `detail = { id:'#0427', label:'Applicant #0427', score, band:'Strong'|'Good'|'Fair'|'Low', breakdown:{skills,title,experience,location,education,recency}, reached:'<gate label>', status:'advanced'|'not-advanced'|'human-review'|'shortlisted', x, y }` (CSS px). Keyboard: `tabindex=0` while interactive; Enter/Space picks a random shortlisted particle.

## Test (required)
`site/dev/ambient-test.html`: a full-screen canvas loading `../js/config.js` and `../js/ambient.js`, its own rAF building a fake `state` from a `p` slider (map p to beats with the config weights), a hasVideo checkbox, `?p=0.25&video=0` params, and an on-page log of `hyrix:pick`. Screenshot via file://:
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1440,900 --virtual-time-budget=3000 --screenshot=<scratchpad>/ambient-<p>.png "file:///Users/kashish/hyrix%20new%20website%20-ak/site/dev/ambient-test.html?p=<p>&video=0"`
Scratchpad: `/private/tmp/claude-501/-Users-kashish-hyrix-new-website--ak/accdf231-dc03-4e6f-9098-82e92f9621f5/scratchpad`. Take about 10 screenshots across p (computed from the weights), one funnel with video=1 and one at 390×844. View them with Read and iterate until every one is genuinely cinematic and premium: smooth gradients (dither against banding), nothing demo-ish. `node --check` must pass.

## Final report
One line per scene, the performance measures taken, the pick detail shape, known issues.
