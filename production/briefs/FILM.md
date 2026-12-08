# FILM agent brief

Goal: generate 8 keyframe stills and 7 PixVerse transition clips with the PixVerse CLI, QA them visually, and assemble the film. Credits are scarce and are real money.

## Read first
`production/01-shot-list-and-prompts.md`: keyframes K1–K8, clips C1–C7, exact image and motion prompts, the style line, and the C3 fallback (K3b). Follow its prompts. **The cost and resolution plan below overrides the budget and resolution notes in that file.**

## PixVerse CLI (already authenticated; the project owner authorised its use)
- Run from: `cd /Users/kashish/Desktop/Hyrix-X-AI/tools/pixverse && npx --no-install pixverse <args> --json`
- Do NOT modify anything inside `/Users/kashish/Desktop/Hyrix-X-AI/`. Never print credentials, tokens, the account email or the nickname.
- Balance: `npx --no-install pixverse account info --json` → `.credits.total` (1,830 at the start). Help: `create image --help`, `create transition --help`.
- The result JSON contains a media URL. Download it with `curl -sSfL -o <file> <url>` (Python urllib gets a 403).
- Concurrency: 5 generations at once, shared with the AUDIO agent. Exit code 7 means wait 20–30 s and retry. Use a unique `--idempotency-key` per attempt (reuse it on network retries of the same attempt).
- ffmpeg: `production/tools/node_modules/ffmpeg-static/ffmpeg`. ffprobe: `production/tools/node_modules/ffprobe-static/bin/darwin/<arm64|x64>/ffprobe`.

## Measured prices (this account's history)
- Image `gemini-nano-banana-2.1` (or `gemini-nano-banana-2`) = **10 credits**.
- Video `v5.6` at **720p = 16 credits per second, so a 5-second clip = 80**.
- After your FIRST image and your FIRST clip, re-check the balance. If the image cost more than 20 or the clip more than 100: STOP and report.

## Budget (hard)
- Spend cap **950 credits**. Never let the balance drop below **880**.
- Plan: 8 keyframes (~80) + 7 clips at 720p (~560) ≈ 640.
- Max 2 regenerations per keyframe, max 1 retry per clip (change the prompt; no blind re-rolls).
- No low-resolution tests, no audio (`--no-audio`), no `upscale`, no off-peak or relax mode.

## Step 1: keyframes → `production/keyframes/k1.jpg … k8.jpg`
- `create image --prompt "<scene prompt> <style line>" -m gemini-nano-banana-2.1 --aspect-ratio 16:9 -q 1080p` (+ `--images <ref.jpg>` where a reference is listed). Save a high-quality JPG at 1920×1080 or larger.
- Wave 1 (parallel): K1, K3, K4, K7. Wave 2 (parallel): K2 (ref K1), K8 (ref K1), K5 (ref K4), K6 (ref K4). Reference prompts say "same person, same room, same clothes, same lighting style as the reference".
- QA every keyframe by viewing it with the Read tool. Reject it for any text, letters, UI, logo or readable screen; a subject outside the centre third; a distorted face or hands; or inconsistency with its reference. Check the whole set shares one grade (deep violet/indigo shadows, warm coral highlights).

## Step 2: clips → `production/clips/c1.mp4 … c7.mp4`
- `create transition --images kN.jpg kN+1.jpg --prompt "<motion prompt>, slow smooth cinematic camera, clean frame, no on-screen text" -m v5.6 -q 720p -d 5 --no-audio --idempotency-key <uuid> --json`
- C1 first and check its cost; then C2–C6 in parallel; then C7.
- QA: extract frames at 0, 1, 2, 3, 4 s and the last frame into the scratch dir and view them. Check that the first and last frames match the keyframes, there are no cuts, no text, no melting faces or hands, and the motion is slow.
- C3 (particles → person) is the hardest. If it fails, use the K3b fallback: one extra keyframe plus two 5 s clips (C3a K3→K3b, C3b K3b→K4), concatenated into `c3.mp4` so the build still sees 7 clips.

## Step 3: assemble
`cd "/Users/kashish/hyrix new website -ak/production" && ./scripts/build-film.sh` writes `site/assets/video/film-1080.mp4`, `film-720.mp4`, `poster.jpg` and `film.json`. Extract frames at ±0.3 s around each clipStart and view them to confirm there are no visible jumps.

## Log (required)
Keep `production/02-generation-log.md` current: item, model, settings, seed, credits (balance before and after), output path, accepted or rejected and why, running total, final balance.

## Final report
Credits spent, final balance, what was accepted, retries, QA concerns (joins, C3), output sizes. No credentials or personal info.
