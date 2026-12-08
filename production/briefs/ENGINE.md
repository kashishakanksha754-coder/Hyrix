# ENGINE agent brief

Goal: the page skeleton, base styles and scroll/video engine of the cinematic HYRIXAI site. Other agents build ambient.js, beats.js/css and audio.js in parallel.

## Read first (mandatory)
`site/SPEC.md` (the contract) and `site/js/config.js` (`window.HYRIX`, with the helpers `HYRIX.t()` and `HYRIX.url()`).
You own ONLY `site/index.html`, `site/css/base.css`, `site/js/main.js` (plus test files `site/dev/engine-*`). Guard every call into the other modules (`window.Ambient && ...`) and wrap each init in try/catch, so the page works whether or not they exist.

## index.html
- Head: title "HYRIXAI: One AI for the whole hiring journey", a meta description (no compliance claims), viewport, theme-color #07060d, OG basics, favicon `https://uat.hyrixai.com/favicon.png`. Google Fonts: Instrument Serif (regular and italic) and Inter 400/500/600, with preconnect. CSS: `css/base.css` then `css/beats.css`. Scripts at the end of the body: `js/config.js, js/audio.js, js/ambient.js, js/beats.js, js/main.js` (plain scripts, no libraries).
- **Gate** `#gate` (full screen at load): the "HYRIXAI" wordmark with a soft violet glow orb behind it, a serif line *"Hiring, told in ninety seconds."*, small text "Best with sound", a primary button "Enter with sound" (`Sound.enable()`) and a secondary "Enter without sound". It fades out in about 900 ms and unlocks scrolling. Preload the video in the background meanwhile. `?gate=0` skips it.
- **Nav** (fixed, minimal): brand; links "The story" (#film), "Pricing" (#pricing), "Jobs" (`HYRIX.url('jobs')`), "Sign in" (`HYRIX.url('login')`); a primary "Start free" (`HYRIX.url('signup')`); a sound toggle (SVG speaker, `aria-pressed`, calls `Sound.toggle()`, listens for `hyrix:sound`). Mobile: brand, Start free, sound and a compact menu.
- `<section id="film">`, height `HYRIX.filmScrollVh`vh, containing a sticky `.stage` (100svh) with the layers in SPEC order: `video#film-video` (muted playsinline preload=auto), `canvas#ambient`, `.grade`, `div#beats`, `div#caption` (aria-live=polite), `nav#chapters`, and `.scroll-cue` ("Scroll to begin" with an animated line; hidden after p > 0.015).
- `<section id="finale"></section>`, left empty (beats.js fills it, including #pricing and the footer).

## base.css
The SPEC tokens on `:root`, resets, body background `--bg`, a fluid type scale (body ≥ 15px), the gate, nav, stage and layers (SPEC z-order), `.grade` (radial vignette plus a very subtle animated grain from an inline SVG noise data-URI, paused for reduced motion), the caption (bottom centre, max-width 760px, Inter 500 ~18–20px, text-shadow, a fade class, ≥ 15px and above the safe area on mobile), the chapter rail (right, vertical, 6 dots with a progress fill, labels on hover/focus, the active one glowing violet; on mobile a thin top progress bar instead), buttons (primary violet-gradient pill with glow, secondary glass), focus-visible rings, reduced motion, and no horizontal scroll at 360px. Premium, restrained, with generous spacing.

## main.js
- On DOMContentLoaded, call `Sound.init()`, `Ambient.init(canvas)`, `Beats.init(beatsEl)`, `Beats.initFinale(finaleEl)`, each guarded and in try/catch.
- `p = (scrollY - film.offsetTop) / (film.offsetHeight - innerHeight)`, clamped. Beat segments come from the normalised `weight`s. Compute `index`, `t` and `beatsT[]`: index -1 before the film, 6 after it.
- Video: `film-720.mp4` if `innerWidth < 900`, otherwise `film-1080.mp4`. Fetch `HYRIX.film.meta`; on failure, split the duration evenly into `clipCount` parts. `hasVideo` becomes true only after `loadeddata` with a duration > 0 and no error. `?novideo=1` forces false and never sets src. The video stays at opacity 0 until then, followed by a 600 ms fade. Target time per SPEC (`clips`, `hold`). Ease `vtime` exponentially (~0.15 per 16 ms; snap on reduced motion). Set `currentTime` only when `!video.seeking` and |Δ| > 1/60. Never call play(), except a muted play/pause on the first touch on iOS if the first frame doesn't show.
- One rAF loop builds the SPEC `state` and calls `Ambient.update(state)` and `Beats.update(state)`. Pause when the tab is hidden. A passive scroll listener only stores scrollY.
- Captions: `HYRIX.t(beat.caption)` while t is in [0.06, 0.94], cross-faded; the finale caption when the finale is in view. Always visible (accessibility).
- VO: when the index changes and stays stable for 350 ms, call `Sound.playVO(beat.id)` if `Sound.isOn()`. Don't replay the same id within 25 s. Play `'finale'` once when the finale headline enters view (IntersectionObserver).
- Chapter rail from `HYRIX.beats` labels: a click smooth-scrolls to the beat start + 8%. Keyboard accessible. Touch the DOM only when values change.
- Debug: `?beat=N&t=X` jumps there after layout; `?gate=0`; `?novideo=1`.
- `node --check` must pass.

## Test (required)
Write `site/dev/engine-stubs.js` (minimal Ambient/Beats/Sound stubs defined only if undefined) and `site/dev/engine-test.html` (a copy of index.html using the stubs; fix relative paths). Serve with `python3 -m http.server -d "/Users/kashish/hyrix new website -ak/site" 8101` in the background. Screenshot with:
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1440,900 --virtual-time-budget=4000 --screenshot=<scratchpad>/engine-<name>.png "http://localhost:8101/dev/engine-test.html?gate=0&novideo=1&beat=2&t=0.5"`
Scratchpad: `/private/tmp/claude-501/-Users-kashish-hyrix-new-website--ak/accdf231-dc03-4e6f-9098-82e92f9621f5/scratchpad`. Also screenshot the gate and a 390×844 view. View them with Read and fix what you see. Load the real index.html once too: it must not throw on missing modules. Stop the server at the end.

## Final report
Files, how the mapping works (5 lines), SPEC ambiguities you resolved, known issues.
