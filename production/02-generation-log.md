# Generation log (FILM agent)

Date: 2026-11-26. Tool: PixVerse CLI. Account balance is shared with the AUDIO agent, so per-item cost is taken from each result's `cost_credits` and from `account usage` records (by item ID), not from balance deltas alone.

- Starting balance: **1,830**
- Images: `gemini-nano-banana-2.1`, `--aspect-ratio 16:9 -q 1080p`. The API returns 1376x768 PNG; each was upscaled (lanczos) to a 1920x1080 JPG (q2). Seed: not supported by this model (CLI drops it).
- Clips: `create transition`, `v5.6`, `-q 720p -d 5 --no-audio`, prompt = shot-list motion prompt + ", slow smooth cinematic camera, clean frame, no on-screen text". Output 1280x720. No seed given; result URLs end `_seed0` (random seed, not reported by the API).
- Actual prices: images **0 credits** (account usage shows 0 for all 8); clips **40 credits** per 5 s 720p (8 credits/s, half the 16/s in the brief). Both below the stop thresholds.

| # | Item | Model / settings | Ref | Item ID | Credits | Balance after (shared) | Output | Status | Running total |
|---|---|---|---|---|---|---|---|---|---|
| 1 | K1 | nano-banana-2.1, 16:9, 1080p | none | 437397292836684 | 0 | 1828 | keyframes/k1.jpg | Accepted. Recruiter from behind, monitor centred, no legible text. | 0 |
| 2 | K3 | same | none | 437397383464976 | 0 | 1782 | keyframes/k3.jpg | Accepted. Particle stream, centred. | 0 |
| 3 | K4 | same | none | 437397383424593 | 0 | 1782 | keyframes/k4.jpg | Accepted. Candidate centred, laptop screen faces away, orb beside. | 0 |
| 4 | K7 | same | none | 437397383437667 | 0 | 1782 | keyframes/k7.jpg | Accepted. Violet-white to coral bloom. | 0 |
| 5 | K2 | same | K1 | 437397465900397 | 0 | 1782 | keyframes/k2.jpg | Accepted. Matches K1 person/monitor; screen is abstract. | 0 |
| 6 | K8 | same | K1 | 437397465732971 | 0 | 1782 | keyframes/k8.jpg | Accepted. Same man, same office at sunrise, monitor edge-on. | 0 |
| 7 | K5 | same | K4 | 437397465429046 | 0 | 1782 | keyframes/k5.jpg | Accepted. Same person/room/clothes, violet ring. | 0 |
| 8 | K6 | same | K4 | 437397465745304 | 0 | 1782 | keyframes/k6.jpg | Accepted. Same person, larger orb, hand OK. | 0 |
| 9 | C1 K1→K2 | v5.6 transition 720p 5s no audio | | 437397573157112 | 40 | 1742 | clips/c1.mp4 | Accepted. Continuous push-in, no cut, ends on K2. | 40 |
| 10 | C2 K2→K3 | same | | 437397746216158 | 40 | — (parallel) | clips/c2.mp4 | Accepted. Particles stream out of screen; a blurry clip-like shape on a paper stack (not legible). | 80 |
| 11 | C3 K3→K4 | same | | 437397748662534 | 40 | — | clips/c3.mp4 | Accepted. Particles condense to orb, room fades in; room layout differs mid-clip then settles on K4. No K3b fallback needed. | 120 |
| 12 | C4 K4→K5 | same | | 437397747334400 | 40 | — | clips/c4.mp4 | Accepted. Orb dissolves, ring fades in. | 160 |
| 13 | C5 K5→K6 | same | | 437397749357852 | 40 | — | clips/c5.mp4 | Accepted. Ring fades, orb grows, hand gesture clean. | 200 |
| 14 | C6 K6→K7 | same | | 437397751402654 | 40 | 1542 | clips/c6.mp4 | Accepted. Orb blooms into frame; bloom is fastest in the last ~1 s. | 240 |
| 15 | C7 K7→K8 (try 1) | same, shot-list prompt | | 437397959042589 | 40 | 1502 | (scratch only) | **Rejected**: monitor shows a UI-like screen with text lines at 0.75–2 s, and a second monitor morphs into the first. | 280 |
| 16 | C7 K7→K8 (retry) | same; prompt rewritten: wide side view, monitor edge-on with screen facing away, "screen content never visible, no objects morph" | | 437398121470986 | 40 | 1462 | clips/c7.mp4 | Accepted. Bloom settles into window light, slow pull-back, no screen content. | 320 |

**FILM agent total: 320 credits** (8 images x 0 + 8 clips x 40). Balance at end of FILM work: **1,462** (shared account; the remainder of the drop from 1,830 is AUDIO agent usage).

## Assembly
`./scripts/build-film.sh` → `site/assets/video/film-1080.mp4` (1920x1080, 24 fps, 34.08 s, 32 MB), `film-720.mp4` (11 MB), `poster.jpg` (179 KB), `film.json` (clipStarts 0, 4.959, 9.792, 14.625, 19.459, 24.292, 29.125).
Join check: frames at ±0.3 s around every clipStart viewed; no visible jumps at any join. C6→C7 passes through the bloom quickly (about 0.5 s each side), which reads as a flash of light rather than a cut.
