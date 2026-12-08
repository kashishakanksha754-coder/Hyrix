# RESTYLE agent brief: bring the whole site into the nyx-like design language

Read `production/briefs/DESIGN-DIRECTION.md` (and view the nyx screenshots it lists), `site/SPEC.md`, then the current `site/css/base.css`, `site/css/beats.css`, `site/js/beats.js` and `site/index.html` (`<head>` + nav).

## You own
`site/css/base.css`, `site/css/beats.css`, the `<head>` font link and the `<header class="nav">` markup in `site/index.html`, and **markup-only** tweaks in `site/js/beats.js` (class names and small structural wrappers for the new headline pattern, eyebrows and stepper; don't change its logic, timing or data). Test pages go in `site/dev/restyle-*`.
**Do NOT touch:** the `#gate` block in index.html, `css/intro.css` or `js/intro.js` (the INTRO agent builds those now); `main.js`, `ambient.js`, `audio.js`. Keep all existing ids, `data-*` hooks and class names that JS uses (`.beat`, `[data-at]`, `.on`, `#caption .caption-line`, `#chapters .ch-*`, `#auto-toggle .auto-*`, `.is-hidden`, `.is-away`, `html.autoplaying`, `.nav-sound`, `#sound-toggle`, `#menu-toggle`, `#nav-menu`, etc.). If you rename a class, update every reference.

## Do
1. **Fonts:** replace the Google Fonts link with Montserrat (400, 500, 600, 700) and Instrument Serif (regular and italic). Remap the tokens per the direction doc: pure black background, off-white ink, the new violet/orchid/coral values, `--grad-text` and `--grad-btn`, and `--font-display`/`--font-ui` → Montserrat. Add a `--font-serif` token for italic accents. Find every place that used `--font-display` expecting the serif (beat headlines like "11:48 PM.", "Every résumé, read.", "9:02 AM", the signature, the finale headlines, "Hear it yourself", pricing title) and decide per element. The **nyx pattern** is Montserrat 600 bold headlines with ONE serif-italic gradient accent word. Keep serif italic for: the signature in the offer card, "9:02 AM"-style time stamps, and the accent words.
2. **Buttons:** primary = violet gradient pill with glow and a trailing arrow (add the arrow via `::after` "→" on `.btn-primary` unless the button has `.no-arrow`); secondary = outlined pill. Update `.btn-sm` and `.btn-lg` consistently.
3. **Nav:** nyx-like. Wordmark "HYRIX**AI**" (AI in the gradient); links in Montserrat 500 15px; an outlined-pill "Sign in"; a primary pill "Start free →"; the sound toggle as a small round outlined button. Transparent over the film, with a subtle black blur after scrolling. Keep the mobile menu working.
4. **Beat overlays (beats.css + markup tweaks):** cards become darker, more refined glass (`rgba(10,9,18,.62)`, 1px `rgba(255,255,255,.08)` border, 20–24px radius) with tidy uppercase tracked meta labels. Beat headlines ("Every résumé, read.") use the nyx headline pattern: Montserrat 600, tight tracking, the last word in serif-italic gradient (e.g. "Every résumé, *read.*", and "11:48 PM." stays a serif-italic time stamp in the gradient). Funnel gate labels become a nyx-style stepper (numbers in small circles + uppercase labels + connecting rules), keeping their x positions.
5. **Captions:** Montserrat 500, a slightly larger, calmer look.
6. **Chapter rail:** restyle as a refined vertical nyx-style stepper (numbered small circles, a violet active fill, a violet→coral progress line); labels stay hover-only.
7. **The `#auto-toggle` pill** (play/pause control on the stage, styles at the end of base.css): match the new buttons.
8. **Finale:**
   - Hero headline in the nyx pattern: "One AI for the" / gradient "whole hiring *journey.*", with an eyebrow above: `—— THE WHOLE JOURNEY`.
   - The 7-stage journey strip becomes the nyx numbered stepper `(01) RÉSUMÉ —— (02) PRE-SCREEN …`.
   - "Hear it yourself" becomes a **rich gradient feature card** (deep blue-violet, with faint concentric rings and the title "Hear it *yourself.*").
   - Pricing: eyebrow `—— PRICING`, a headline "Simple, *transparent* pricing." in the pattern; cards are dark with a thin border, and the Growth card has a violet gradient border and glow plus a "For growing teams" chip.
   - The final CTA headline "Your next great hire is / already *in the pile.*" in the pattern, with large pill buttons.
   - Footer: black, thin top rule, nyx-like columns, the tagline in muted text.
   - Add a nyx-like **vertical side tab** fixed to the right edge on desktop, labelled "Play film", in a violet gradient. Clicking it calls `window.HyrixEngine && HyrixEngine.play(true)` and scrolls to `#film` first if the page is in the finale. Hide it while `html.autoplaying` or `html.gated` is set, and on mobile.
9. Keep everything legible over the film (text shadows where needed), ≥ 14px, no overflow at 360px, and reduced-motion safe.

## Test (required)
Serve `site/` with `python3 -m http.server -d "/Users/kashish/hyrix new website -ak/site" 8151` (start and stop it within the same shell command; background servers are blocked) and screenshot with `production/qa/cdp-shot.mjs` (the usage is in its header; see `production/qa/run.sh`). Use `?gate=0&novideo=1&beat=N&t=0.7` for N = 0..5 (headless can't repaint paused video, so use novideo for overlay checks), `?gate=0&beat=6` for the finale (use a tall window, 1440×3600), and mobile 390×844 for beats 1, 3, 5 and the finale. View every shot with Read and iterate until the site is clearly in the nyx family, premium and consistent. Check that the console has no errors.

## Final report
What changed (file by file, short), any class renames, and known issues.
