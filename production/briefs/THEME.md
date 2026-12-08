# THEME agent brief: add a light theme to the whole website

The owner asked for a light theme across the whole site, in addition to the current dark one. Read `production/briefs/DESIGN-DIRECTION.md` (the nyx-like language; nyx.today itself has a sun-icon light/dark toggle), `site/SPEC.md`, then the current `site/index.html`, `site/css/base.css`, `site/css/beats.css`, `site/css/intro.css`, `site/js/intro.js` and `site/js/beats.js`.

## Decisions (already made)
- **Toggle:** a round outlined sun/moon icon button, `#theme-toggle` (`aria-pressed`, `aria-label` "Switch to light theme"/"Switch to dark theme"):
  - in the nav, next to the sound button;
  - a second one in the intro gate's top-right corner, next to "THE STORY · 90 SECONDS";
  - in the mobile nav, as well.
  Both toggles stay in sync.
- **Mechanism:** `html[data-theme="light"]` / `html[data-theme="dark"]`. Add a tiny inline `<head>` script (before the CSS paints) that reads `localStorage['hyrix-theme']` inside try/catch; **default = dark** (the cinematic default) when nothing is saved. Toggling saves the choice and adds a short `html.theme-anim` class (~400 ms) so colours cross-fade smoothly. No transition on first paint.
- **The film stage stays cinematic in both themes.** `.stage` (the video, the overlay cards, captions, chapter rail and `#auto-toggle` over the footage) keeps the DARK tokens in light mode: scope the dark token values back onto `.stage` under `html[data-theme=light]`. The nav over the film should stay readable: in light mode, while the stage is on screen the nav uses dark-on-film styling (the existing look); once over light sections (finale) it switches to the light look. The engine adds `html.in-finale` when the finale is reached, so use that.
- **Light palette** (nyx-like off-white):
  - `--bg: #F7F6F1; --bg-2: #EFEDE6; --ink: #0E0C1A; --ink-2: rgba(14,12,26,.70); --ink-3: rgba(14,12,26,.50);`
  - violet `#5B4CF5` (darker, for contrast), orchid `#9B5CC4`, coral `#E0663D`; `--grad-text: linear-gradient(90deg,#5B4CF5,#9B5CC4 52%,#E0663D)`.
  - Glass cards: white at about .78 alpha, a 1px `rgba(14,12,26,.08)` border and soft shadows (`0 20px 60px -30px rgba(40,30,90,.25)`).
  - Body text contrast must be AA (4.5:1).
- **Logo:** light versions already exist at `site/assets/brand/mark-light.png` and `wordmark-light.png` (the logo's original colours, made for white). In every `.brand-lockup` (index.html nav and intro, plus the footer markup in `beats.js`), add the light `<img>`s alongside the dark ones with classes `.on-dark` / `.on-light`, and show the right pair per theme. The nav over the film in light mode keeps the dark logo (see above).
- **Intro gate (`intro.css` + `intro.js`):** the light variant has an off-white background and the same layout. In `intro.js`, read the theme and draw the aurora with **normal** compositing (not `lighter`) in soft lilac/violet at low alpha so it reads on off-white, and replace the stars with tiny soft grey-violet specks. React live when the theme toggles: redraw, with no reload.
- **Finale sections:** journey stepper, pricing, final CTA and footer go light. The "Hear it yourself" card keeps its rich blue-violet gradient (it is a coloured feature card; this is fine in light mode too), and so do its floating avatars. Pricing cards are white with borders; the Growth card keeps its gradient border and glow.
- `meta name="theme-color"` updates with the theme.

## You own
`site/css/base.css`, `site/css/beats.css`, `site/css/intro.css`, `site/js/intro.js`, plus markup-only additions in `site/index.html` (the head script, toggles, light logo imgs) and in `site/js/beats.js` (footer logo imgs). Keep every existing id, class and `data-*` hook. Do not edit `main.js`, `audio.js` or `ambient.js`; if you truly need an engine hook, report it instead.

## Test (required)
Serve with `python3 -m http.server -d "/Users/kashish/hyrix new website -ak/site" 8161`, starting and stopping it within the same shell command (background servers are blocked), and screenshot with `production/qa/cdp-shot.mjs` (see `production/qa/run.sh`). Use a **fresh `--user-data-dir` per run** to avoid stale caches, and set the theme with eval: `localStorage.setItem('hyrix-theme','light'); location.reload()`, or click the toggle.

Shots, in light AND dark: the intro at 1440×900 and 390×844; `?gate=0&novideo=1&beat=1&t=0.7` and `beat=4` (the stage must stay dark and cinematic in light mode); the finale at 1440×3600; the footer; and the toggle switching live. View every shot with Read and iterate until the light theme looks premium and nyx-like (clean off-white, crisp ink, refined shadows) and the dark theme is unchanged. No console errors; no horizontal overflow at 360px. `node --check` must pass on edited JS.

## Final report
What changed (file by file, short), how the toggle works, and known issues.
