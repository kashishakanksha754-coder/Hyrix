# Shot list and PixVerse prompts

**Film:** one continuous 35-second shot made from 7 clips of 5 seconds each, scrubbed by scroll on the website.
**Rule that removes every gap:** each clip **ends on exactly the image the next clip starts on**.

---

## How the "no gaps" chain works

```
K1 ──C1──▶ K2 ──C2──▶ K3 ──C3──▶ K4 ──C4──▶ K5 ──C5──▶ K6 ──C6──▶ K7 ──C7──▶ K8
```

- **K1–K8** are still images (keyframes).
- **C1–C7** are PixVerse clips made in **Transition mode (first frame + last frame)**. Clip C3 uses K3 as its first frame and K4 as its last.
- Because neighbouring clips share a frame, `production/scripts/build-film.sh` can join them with no visible cut. It also removes the duplicate frame and blends 4 frames at each join, which hides tiny colour shifts.

---

## Step 0: make the 8 keyframes first

The keyframes are what keep the film consistent, so they are worth getting right. **Do not spend PixVerse video credits until all 8 stills look right side by side.**

- **Where:** any image generator (ChatGPT/DALL·E, Gemini, Midjourney, Flux, or PixVerse's image tool if it is cheap on your plan). Using a free image tool saves PixVerse credits for video.
- **Size:** 16:9, at least 1920×1080.
- **Keep the subject in the centre third.** The site crops the centre for phones, so anything important at the edges is lost.
- **Consistency:** make K4 first, then generate **K5 and K6 using K4 as a reference image** ("same person, same room, same clothes"). Do the same for the recruiter: K1 is the reference for K2 and K8.
- **Never** put text, logos, UI, numbers or readable screens in any image. The website draws all of that in code, sharp and correct.

### Style line: add this to every image prompt
> cinematic film still, photoreal, 35mm anamorphic lens, shallow depth of field, soft volumetric light, deep violet and indigo shadows with warm coral highlights, subtle film grain, clean composition, subject centered, 16:9. No text, no letters, no logos, no user interface, no readable screens.

| Key | Scene | Image prompt (+ style line) |
|---|---|---|
| **K1** | The problem | A recruiter seen from behind over the shoulder, sitting at a desk in a dark modern office at midnight, surrounded by tall uneven stacks of paper résumés, a single monitor glowing soft violet, rain on the large window behind, blurred city lights. Lonely, overwhelmed, quiet. |
| **K2** | Into the screen | Extreme close-up of the same monitor's glowing surface filling most of the frame, pure soft violet light with gentle glow, the recruiter's shoulder silhouette dark and out of focus at the left edge. Abstract, no content on screen. |
| **K3** | Particle space | Thousands of tiny glowing violet and white light particles floating in deep dark space, gently flowing from left to right in a soft stream, a few particles glowing warm coral. Abstract, elegant, centered. |
| **K4** | The candidate | A young professional sitting at a home desk in the evening, warm lamp light, wearing wireless earbuds, laptop open (screen not visible), smiling slightly while speaking. A small soft glowing violet orb of light floats beside the laptop at eye level. Cozy, hopeful. |
| **K5** | Assessment | Same person, same room, same clothes (use K4 as reference), now focused and leaning toward the laptop, typing. The lamp is dimmer, the scene cooler, and a thin calm ring of violet light gently surrounds the desk. Concentrated, calm. |
| **K6** | Interview | Same person, same room (use K4 as reference), sitting upright and speaking confidently with an open hand gesture. The violet orb is larger and brighter, pulsing beside them, and warm rim light falls on their face. Confident, proud. |
| **K7** | Light bloom | The frame filled with a soft bright bloom of violet-white light fading into warm peach and coral sunrise tones at the edges. Abstract, luminous, no objects. |
| **K8** | Morning | The same office as K1 at sunrise. Golden-coral light pours through the large window, the paper stacks are gone, and the desk is clean and tidy. The recruiter (use K1 as reference), seen from the side, has just arrived holding a coffee cup and is smiling at the softly glowing monitor (screen not visible). Calm, relieved, bright. |

---

## Step 1: the 7 clips

**PixVerse settings for every clip:** Transition mode (first + last frame), **5 seconds**, 16:9, **audio OFF** (audio costs extra and we do sound separately), motion strength low or medium, and **note the seed** of every test you like.

**Motion rule:** the motion must be **slow and smooth**. Scrubbing amplifies any fast movement or jitter, and a slow camera move looks far more premium.

### Negative prompt: use on every clip
> text, letters, words, subtitles, logo, watermark, user interface, readable screen, flicker, jitter, fast motion, camera shake, morphing face, distorted hands, extra fingers, cuts, scene change

| Clip | First → Last | Website beat | Motion prompt | Final resolution |
|---|---|---|---|---|
| **C1** | K1 → K2 | 1 · Problem | Slow, steady dolly push-in over the recruiter's shoulder toward the glowing monitor. Rain drifts softly on the window. The monitor glow grows until it fills the frame. Smooth, cinematic, no cuts. | **1080p** |
| **C2** | K2 → K3 | 2 · Read & rank | The violet glow of the screen gently dissolves into thousands of tiny light particles that drift apart and begin flowing left to right through dark space. Continuous, elegant, slow. | 720p (upscaled) |
| **C3** | K3 → K4 | 3 · Pre-screen | The flowing particles slowly gather and condense into one small glowing violet orb, while the dark space gradually resolves into the warm home office and the candidate appears beside the orb, smiling as they begin to speak. Slow, magical, seamless. | 720p (upscaled) |
| **C4** | K4 → K5 | 4 · Assessment | The candidate stops speaking, nods, leans toward the laptop and starts typing with focus. The lamp light slowly cools, and a calm thin ring of violet light gently fades in around the desk. Subtle slow camera drift to the right. | **1080p** |
| **C5** | K5 → K6 | 5 · Interview + expert | The candidate finishes typing, sits upright and begins speaking confidently with a small hand gesture. The violet orb grows and pulses softly in rhythm with their voice, and warm rim light rises on their face. Slow push-in. | **1080p** |
| **C6** | K6 → K7 | 6a · Offer | The orb's light slowly expands and blooms, filling the whole frame with soft violet-white light that warms into peach and coral tones. Gentle, luminous, no cuts. | 720p (upscaled) |
| **C7** | K7 → K8 | 6b · Morning | The warm bloom of light slowly settles and resolves into sunrise light pouring through a large office window, revealing the clean desk and the smiling recruiter arriving with coffee. Slow, steady pull-back. | **1080p** |

Abstract and light-only clips (C2, C3, C6) are rendered at 720p. Upscaling them is invisible, and it saves about 180 credits. The clips with people (C1, C4, C5, C7) get 1080p for sharp faces and detail.

---

## Step 2: the credit-saving order of work

1. **Test each clip at the lowest resolution** (360p or 540p, 5s, audio off). Write down the seed of any version you like.
2. **Re-render only the approved version at its final resolution with the same seed**, so the motion stays the same.
3. If a test fails, **change the prompt, not just the seed**. A blind re-roll is the biggest credit waste.
4. Test the hard transitions first: **C3** (particles → person) and **C6/C7** (bloom → morning). If C3 won't work after 3 tries, use the fallback below.
5. **Before every render, check the credit cost shown in PixVerse.** If your version charges more than about 150 credits for a 5-second 1080p clip, render everything at 720p (the build script upscales cleanly).

### Fallback for C3 if particles → person keeps failing
Make an extra keyframe **K3b** (the orb alone in the dark, with the candidate's room faintly visible) and split C3 into K3 → K3b and K3b → K4. This costs one extra low-resolution test, but each half is much easier for the model.

---

## Credit budget (from about 1,800)

> **Superseded (26 Nov):** real prices from the account are image 10 and v5.6 720p 5 s clip 80. The live plan is 8 keyframes + 7 clips at 720p, with no low-res tests, ≈ 640 credits plus retries, capped at 950. See `briefs/FILM.md`.


Costs are estimates from PixVerse's published table (about 60 credits for 5s at 720p and about 120 for 5s at 1080p) and from third-party figures for low-resolution clips. Confirm in your account before you start.

| Item | Count | Each | Credits |
|---|---|---|---|
| Low-resolution tests (about 2 per clip) | 14 | ~20–30 | ~350 |
| Finals at 1080p (C1, C4, C5, C7) | 4 | ~120 | ~480 |
| Finals at 720p (C2, C3, C6) | 3 | ~60 | ~180 |
| Retries for failed finals (budget for 2) | 2 | ~120 | ~240 |
| **Total planned** | | | **~1,250** |
| **Left in reserve** | | | **~550** |

Keyframes made in a free image tool cost 0 PixVerse credits.

---

## Step 3: hand-off

Put the final clips in `production/clips/` named exactly `c1.mp4` … `c7.mp4`, then run:

```bash
cd "production"
./scripts/build-film.sh
```

It joins the clips seamlessly, upscales to 1080p, sharpens slightly, and writes the website video files to `site/assets/video/`: a desktop file, a phone file, and a poster image. The site detects them automatically. Until then it plays the built-in animated version.
