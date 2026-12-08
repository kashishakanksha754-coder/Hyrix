# INTRO agent brief: the new entry page (gate)

The current entry gate (`#gate` in `site/index.html`) is a flat wordmark and two buttons. The owner finds it flat and empty. Replace it with a **creative, unique, interactive, animated** intro page in the nyx-like design language. Read `production/briefs/DESIGN-DIRECTION.md` and the nyx screenshots it lists first, plus `site/SPEC.md` for context.

## You own
- The `#gate` block inside `site/index.html`: replace its inner markup only. Don't touch anything else in index.html, except adding `<link rel="stylesheet" href="css/intro.css">` after the other stylesheets and `<script src="js/intro.js"></script>` **before** `js/main.js`.
- New files: `site/css/intro.css` and `site/js/intro.js`. Test pages: `site/dev/intro-*`.
- Do NOT edit `main.js`, `base.css`, `beats.*`, `ambient.js` or `audio.js` (the RESTYLE agent edits `base.css` and `beats.css` at the same time).

## Hooks main.js relies on (MUST keep)
- The root element `<div id="gate" role="dialog" aria-modal="true" …>`. main.js adds `.is-leaving` to it when the visitor enters, then hides it after 900 ms. Make `.is-leaving` a beautiful exit: e.g. the ribbons accelerate and streak, the content blurs and scales up slightly, then everything fades to black, all within about 900 ms.
- Buttons, delegated via click on `#gate` and `closest('[data-gate]')`:
  - `data-gate="play"`: **primary** pill. Label "Play the film", with a play icon and a trailing →. It must contain an element `.gate-play-label`. It is the default and focused button.
  - `data-gate="sound"`: outlined pill "Scroll at my own pace".
  - `data-gate="silent"`: a small text link "Enter without sound".
- main.js applies `html.gated` while the gate is open (scroll locked).
- Film download progress: `window.HyrixEngine && HyrixEngine` exists after boot. Don't depend on it. Optionally show a hairline progress shimmer on the play button by polling the CSS class `html.has-video`, which appears when the film is ready (e.g. switch the subtle "loading" shimmer off).

## What to build
A full-screen intro on **pure black**, which must feel alive within the first second:
1. **Silk ribbons + starfield** (canvas 2D or WebGL, your own lightweight rAF that **stops completely once the gate closes**): 5–8 long translucent light ribbons (blue-grey, violet, a hint of coral) flowing slowly across the screen behind the headline, with a sparse twinkling starfield. **Interactive:** ribbons gently bend and brighten toward the pointer, like a soft magnetic field; on touch devices they respond to tilt or touch. Hovering the Play button makes the ribbons speed up slightly and glow brighter. DPR ≤ 2 and 60 fps; pause when the tab is hidden; a static frame for reduced motion.
2. **A cursor spotlight:** a soft radial violet glow following the pointer (desktop only).
3. **Headline** in the nyx pattern (Montserrat 600, huge, tight tracking):
   line 1: "Hire the right people," and line 2 (gradient): "with one *AI.*", with "AI." in Instrument Serif italic carrying the gradient.
   Staggered entrance per word (blur 10px → 0, y 24px → 0, opacity).
   Sub-line (Montserrat 500, ~18px, `--ink-2`): "HYRIXAI reads, calls, tests and interviews every candidate, all the way to a signed offer. Watch the 90-second story." (use `HYRIX.brand`).
4. **A living "voice orb"** between the sub-line and the buttons, or above the headline as a small emblem: a glowing violet orb with a thin animated waveform ring that "speaks" (an idle, slow, subtle pulse). When the pointer is near the play button, the waveform gets more energetic. This links visually to the orb in the film.
5. **CTAs:** the primary glowing violet pill **"▶ Play the film →"** is magnetic (it moves a few px toward the cursor, springs back) and has a light sweep across it on hover. Next to it, the outlined pill "Scroll at my own pace". Below them the small "Enter without sound" link and a tiny line "Best with sound · 90 seconds".
6. **A journey stepper** near the bottom, nyx-style: `(01) READ —— (02) CALL —— (03) ASSESS —— (04) INTERVIEW —— (05) REVIEW —— (06) OFFER`. It auto-advances every ~1.4 s (the active circle fills violet, and the connecting line fills violet→coral), looping, as a preview of the story. Hovering a step pauses it and shows a one-line tooltip (e.g. READ: "Every résumé scored 0–100 against the role"). Facts only from SPEC copy rules. On mobile, show numbers only, or a compact 3-at-a-time view.
7. A top-left **wordmark** "HYRIX**AI**" (AI in the gradient) and an eyebrow above the headline: `—— AI HIRING, END TO END`.
8. **Keyboard:** Enter triggers play. Focus states are visible. The gate is still a dialog, with labelled controls. Respect reduced motion (no ribbons motion, no magnet, no stagger, but the same layout).
9. **Mobile (390×844 and 360×740):** the stacked layout still looks designed; the headline is around 40–44px; full-width buttons; no overflow.

## Test (required)
Serve `site/` with `python3 -m http.server -d "/Users/kashish/hyrix new website -ak/site" 8141` (start and stop it within the same shell command as the screenshots; background servers are blocked). Screenshot with `production/qa/cdp-shot.mjs` (the usage is in its header; see `production/qa/run.sh` for an example runner) at 1440×900 at 0.4 s, 1.5 s and 4 s after load, plus the hover state (dispatch pointer events from eval to the play button), plus 390×844. View them with Read and iterate until the result is **stunning**, clearly in the nyx family, and not flat or empty. Then click `[data-gate=play]` through eval and screenshot about 400 ms later (the exit animation) and at 1.5 s (gate gone, film visible). Check that the console has no errors. `node --check site/js/intro.js` must pass.

## Final report
What you built (short), the interactions, the performance measures taken, and known issues.
