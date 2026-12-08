# Cinematic scroll and autoplay website: implementation playbook

These are the techniques behind a scroll-driven, cinematic marketing site with smooth video, synced narration and an autoplay mode. Everything here was built and verified on a real project (no stalls in end-to-end autoplay tests; tested on Vercel). Reuse the patterns and parameters; adapt the content.

Stack: a static site with plain `<script>` files (no framework, no build step), one `requestAnimationFrame` loop, HTML5 `<video>` + `<audio>`, Canvas 2D, and ffmpeg for asset prep. No animation libraries are needed.

---

## 1. Architecture

```
#gate (entry screen, user gesture for audio)
#film  (tall section, e.g. 950vh)
  └─ .stage (position: sticky; top:0; height:100svh), layers bottom→top:
       video#film  →  canvas#ambient  →  .grade (vignette/grain)  →  #beats (UI cards)  →  #caption  →  #chapters
#finale (normal page flow: pricing, CTA, footer)
```

- **One rAF loop owns everything** (main.js). Each frame it builds a `state` object and passes it to every module (`Ambient.update(state)`, `Beats.update(state)`). Modules never run their own loops. This is what keeps it smooth and in sync.
- `state = { p, index, beat, t, beatsT[], vtime, hasVideo, reduced, mobile, now, dt, soundOn }`
  - `p` is 0..1 through `#film`; `index` is the current beat; `t` is 0..1 inside that beat; `beatsT[i]` is each beat's clamped local progress, used for cross-fades.
- A scroll listener only stores `scrollY` (passive). All reading and writing happens in the rAF loop. DOM writes happen only when a value changes.
- One config file (`window.CONFIG`) holds the beats, their `weight` (share of scroll length), which video `clips` each beat uses, captions, links and the brand. Every module reads it.
- Wrap every cross-module call in try/catch plus an existence guard, so one broken module never blanks the page.

## 2. Video: making AI clips feel like one continuous film

**Generation (no visible cuts):** make N+1 keyframe stills first, then generate each clip in **first-frame + last-frame ("transition") mode**: clip *i* goes from K*i* to K*i+1*. Neighbouring clips share an exact frame, so the joins are invisible.
- Use image-to-image with the previous still as a reference to keep characters consistent.
- Never ask the video model for text or UI; draw those in code.
- Ask for slow, smooth camera motion, because scrubbing amplifies jitter.
- Verify the cost of the first generation before batching.

**Build script (ffmpeg)**, per clip in parallel (`&` then `wait`):
```bash
# drop the duplicated first frame of clips 2..N, upscale, light sharpen, interpolate 24 → 60 fps
-vf "trim=start_frame=1,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,unsharp=5:5:0.45:5:5:0,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,format=yuv420p"
```
Then chain the clips with a short `xfade` (10 frames ≈ 1/6 s) to hide colour drift. Write `film.json = { duration, clipStarts[] }` from the real durations (ffprobe), so the site's beat timing always matches the footage.

**Web encode (critical for smooth seeking):**
```bash
-c:v libx264 -pix_fmt yuv420p -g 12 -keyint_min 12 -sc_threshold 0 -bf 0 -movflags +faststart -crf 23 -tune film -an
```
- Short GOP and no B-frames make seeks cheap. `faststart` lets it stream.
- Ship a 1080p desktop file and a 720p mobile file (choose by `innerWidth < 900`).
- 60 fps matters: at 0.5× playback you still get 30 real frames per second.

## 3. Scroll scrubbing without jitter

Map scroll to beats: `p = (scrollY - film.top) / (film.height - innerHeight)`. Beat segments come from normalised weights, and `t` is local progress. A beat's film range is `clipStarts[firstClip] → clipStarts[lastClip+1] - 0.04` (stop just before the next clip's first frame). An optional `hold` plays the range over `t∈[0,hold]` and then holds the last frame, which gives a code animation room to run.

**Don't seek every frame**; that is the main source of stutter. Use a playback-driven controller:
```js
const diff = target - video.currentTime;
if (!reduced && diff > 0.025 && diff < 1.6) {          // forward: PLAY toward the target (native decode = smooth)
  setRate(clamp(diff * 2.4, 0.3, 3)); if (video.paused) video.play().catch(()=>{});
} else if (Math.abs(diff) <= 0.025) {
  if (!video.paused) video.pause();
} else {                                               // backwards / big jump: eased seek
  if (!video.paused) video.pause();
  vtime += (target - vtime) * (1 - Math.pow(0.85, dt / 16));
  if (!video.seeking && Math.abs(video.currentTime - vtime) > 1/60) video.currentTime = vtime;
}
// setRate(r): only write playbackRate when it changes by > 0.004
```

**Loading:**
- On real hosts, **stream** (`video.src = url`; the host must support HTTP Range, as Vercel and Netlify do).
- On localhost dev servers without Range support (e.g. `python -m http.server`), fetch the whole file into a Blob URL, or seeking silently snaps back to 0.
- Detect the environment with `location.hostname`.
- `hasVideo` becomes true only on `loadeddata` with `duration > 0`. Fade the video in.
- Until then, the canvas fallback scene is shown, so the page is never blank.
- On iOS, do one muted `play()`/`pause()` on the first touch if `readyState < 2`.

## 4. Autoplay: video is the master clock

The goal: the film plays natively and never pauses, and narration fits each chapter.
- **Per-chapter speed:** `rate_i = clamp(clipLen_i / (LEAD + voDuration_i + TAIL), 0.5, 1)`, with LEAD=0.45 s and TAIL=0.75 s. Add a per-beat minimum real duration where a code animation needs time.
- **Ramp speed across chapter boundaries** with a smoothstep over about 0.9 s of film time, so motion never steps. Set `playbackRate` every frame (when it changes). Never pause.
- **Everything follows `video.currentTime`:** find the beat whose range contains it, compute `t`, then `window.scrollTo({top: yFor(beat,t), behavior:'instant'})` (set your stored `scrollY` too). Cards, captions and the chapter rail then update through the normal scroll pipeline.
- **Narration cue:** fire `playVO(beat)` once when `(v - beatStart) / rate_i >= LEAD` (real seconds into the chapter), and track `voDone[i]`.
- **Start:** wait until `readyState >= 4` (can play through), or 5 s, before `play()`. Show buffering % from `video.buffered`. If the film never loads, run the same pacing on a virtual clock over the fallback scenes, and hand over to the video at the same timestamp if it arrives later.
- **The user takes over** on `wheel`, `touchmove` or arrow/Page keys: pause, `stopVO()`, and return to scroll mode (reset the scroll-scrub easing so it snaps to the current position). Space toggles play/pause. Clicking a chapter during autoplay seeks the film there and keeps playing.
- **End:** pause on the last frame and glide to the next section with a custom cubic ease over about 1.9 s.
- Pause the video when the tab is hidden, and resume when it's visible.

## 5. Audio: immersive, never laggy

- Use **HTMLAudioElement** (works even on `file://`, unlike `fetch`). Give every element `preload='auto'`.
- **Audio may only start after a user gesture:** the entry gate's "Play" / "Enter with sound" click is that gesture. Store the preference, but never auto-start.
- **Preload every narration line when sound is enabled** (create an element per line and call `.load()`), so cues start instantly and stay in sync.
- **Music bed:** use two elements of the same track and crossfade to the other one about 2 s before the end, for a seamless loop. Base volume about 0.32.
- **Ducking:** while a voice plays, fade the music to about 0.12 over 650 ms, then restore it over about 1.4 s after (a slow swell). Use timer-based volume fades (`setInterval` 30 ms), not rAF.
- **Narration transitions:** the new line starts at volume 0 and fades to 1 over about 550 ms. A stopped or replaced line fades out over about 700 ms, then pauses and resets.
- **Scroll mode keeps narration synced to the section:**
```js
if (index !== vo.index) {            // section changed → fade the current line out immediately
  vo.index = index; vo.since = now; vo.fired = false;
  if (vo.speaking || leftFinale) { vo.speaking = null; Sound.stopVO(); }
  return;
}
if (!vo.fired && now - vo.since >= 450) { vo.fired = true; if (inFilm && soundOn) { vo.speaking = id; Sound.playVO(id); } }
```
  The 450 ms "settle" stops fast scrolling from stuttering through lines.
- Keep manual cueing silent while autoplay is running **or pending**; otherwise you get double narration.
- Captions are always on (accessibility, and the page works muted).
- **Asset prep:** trim silence (`silenceremove` forward + `areverse` trick, keeping about 80 ms), then two-pass **linear** `loudnorm`: voice about −16 LUFS, music about −23 LUFS, TP −1.5. Measure durations with ffprobe into a `manifest.json`, which the autoplay pacing reads.

## 6. UI overlays tied to scroll

- Reveal elements with `data-at="0.25"` (and optional `data-out`): toggle an `.on` class when `t >= at`. CSS transitions (translateY 14px→0, blur 6px→0, opacity, staggered) do the animation, and scrolling back reverses it automatically.
- **Counters, rings, bars, timers and typing effects are computed directly from `t`** (scrub-linked, so they rewind), with a DOM write only when the displayed value changes.
- Make the overlay container `pointer-events:none`, and only the cards and buttons `auto`.
- **Gotcha:** a parent with `opacity < 1` breaks `backdrop-filter` on its children in Chrome. Fade per element (a CSS variable), not the container.
- Label demo data as "Sample" or "Illustrative".

## 7. Canvas layers (never blank, always smooth)

- An ambient canvas paints a **full fallback scene per beat** while the video isn't ready, morphing continuously with `p` (no hard switches). Once the video is ready, it turns transparent and draws only the extras (particles, dust).
- **Performance:** cap DPR at 2 (1.5 on mobile); pre-render glow sprites once into offscreen canvases; use additive `globalCompositeOperation='lighter'` for light; reduce counts on mobile; add an adaptive quality drop if frames take more than 24 ms; and stop the loop completely when the element is gone or the tab is hidden.
- **Anti-banding:** draw a small noise tile at about ±3/255 each frame.
- **Soft "silk/aurora" light without hard edges:** don't fill polygons, because twists create bow-tie "X" shapes. Instead stroke the centre line 6–9 times from wide to narrow at about 0.03 alpha each with `lighter` blending, then add 2–3 fine 0.8 px threads. A pointer "magnetic field" works with a Gaussian falloff: `f = exp(-(dx²+dy²))`, `y += (pointerY - y)*f*0.3`.
- In a light theme, use `source-over` blending with low-alpha lilac on an opaque base (faint strokes over a transparent canvas come out grey).

## 8. Theming (light and dark) without breaking the cinematic part

- Put an inline `<head>` script, before the CSS, that sets `html[data-theme]` from `localStorage` (default dark). This avoids a flash.
- Tokens live on `:root` with a `html[data-theme=light]` override. **Re-scope the dark tokens onto the film stage** (`html[data-theme=light] .stage { …dark tokens… }`) so the cinematic section stays dark.
- Switch the nav style only when the light section actually reaches it: test `finale.getBoundingClientRect().top <= navHeight` in the loop and toggle a class.
- Add a short `html.theme-anim` class (about 400 ms) on toggle for colour cross-fades.

## 9. QA that actually catches these bugs

- **Chrome headless via the DevTools Protocol** (a small Node script: `Page.navigate`, `Runtime.evaluate` with `awaitPromise`, `Page.captureScreenshot`). The plain `--screenshot` flag renders scrolled pages black.
- **Headless doesn't repaint paused, seeked video.** Verify frames by drawing the video to a canvas and sampling the average colour per timestamp.
- **Telemetry evals:** sample `currentTime`, `playbackRate`, `paused`, beat and `t` every 250 ms during autoplay and count stalls. Monkey-patch `HTMLMediaElement.prototype.play` to log which audio file starts at which film time. Listen for `waiting` events.
- **Use a fresh `--user-data-dir` per run**, or you'll test cached JS.
- Check `document.documentElement.scrollWidth === innerWidth` at 360 and 390 px (no horizontal overflow).
- Debug URL params: `?beat=3&t=0.6` (jump), `?novideo=1` (fallback), `?gate=0` (skip the gate), `?autoplay=1`.

## 10. Pitfalls we hit (and the fixes)

| Symptom | Cause | Fix |
|---|---|---|
| Video stuck on frame 1 locally | Dev server without HTTP Range | Blob URL on localhost; stream on real hosts |
| 20 s wait before the film on the live site | Downloading the whole 25 MB file as a blob | Stream; start autoplay at `readyState >= 4` |
| Stutter while scrolling | Seeking every frame | Playback-driven forward scrub; seek only backwards |
| Choppy slow motion | 24 fps played at 0.5× | Interpolate to 60 fps (`minterpolate` mci) |
| Narration doubled | Manual cue fired while autoplay was waiting to start | Silence manual cues while autoplay is on, ending or pending |
| The old section's voice keeps talking | Lines were only *replaced* (with a "don't repeat" rule) | Fade out immediately on section change; fade in after settling |
| Voice starts late on the live site | Audio elements created lazily | Preload all lines when sound is enabled |
| Hard-edged ribbons / "X" knots | Filled polygons with twist | Layered soft strokes plus thin threads |
| Frosted cards lose their blur while fading | Parent opacity | Fade per element |
| Light theme's nav wrong over the last film frame | Class toggled at "film ended", not at position | Toggle by finale position under the nav |
