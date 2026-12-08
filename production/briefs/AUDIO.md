# AUDIO agent brief

Goal: the site should be *listened to*, not read. Produce the narration, a sample AI pre-screen conversation and a music bed with the PixVerse CLI, and write the site's sound module.

## Read first
`site/SPEC.md` (Sound API, ownership, copy rules) and `site/js/config.js` (beat ids and captions = the narration script).
You own ONLY `site/js/audio.js`, `site/assets/audio/*` and `production/03-audio-log.md`.

## PixVerse CLI (authenticated; authorised by the owner)
- `cd /Users/kashish/Desktop/Hyrix-X-AI/tools/pixverse && npx --no-install pixverse <args> --json`. Don't modify that folder. Never print credentials, the email or the nickname.
- Explore: `voice --help`, `create voice --help`, `music --help`, `create music --help`. Balance: `account info --json` → `.credits.total`.
- History: TTS `speech-2.8-hd` = 2–4 credits per line. Music: `lyria-3-pro-preview` = 20, `music-2.6` = 40, `music-3.0` = 50.
- **Budget cap 100 credits.** Check the balance after the first TTS line and after the music. If a TTS line costs more than 10, stop and report.
- The FILM agent shares 5 concurrent slots. Exit code 7 means wait 20–30 s and retry with the same `--idempotency-key`.
- Download with `curl -sSfL`. ffmpeg: `production/tools/node_modules/ffmpeg-static/ffmpeg`. ffprobe: `production/tools/node_modules/ffprobe-static/bin/darwin/$(uname -m | sed s/x86_64/x64/)/ffprobe`.

## 1. Narrator
ONE preset voice: warm, calm, confident, premium documentary or keynote feel, natural English, unhurried. Generate one file per line: the 6 beat captions plus `finaleCaption` from config.js, with `{brand}` replaced. **Write the brand as "Hyrix A.I." in the TTS text** for pronunciation. Go slightly slower than default if a speed setting exists.
Files: `site/assets/audio/vo-problem.mp3, vo-read.mp3, vo-prescreen.mp3, vo-assess.mp3, vo-interview.mp3, vo-offer.mp3, vo-finale.mp3`.

## 2. Sample pre-screen call (`sample-1.mp3` … `sample-7.mp3`)
AI = a friendly, professional, clear voice (not the narrator); Candidate = a natural voice with a different timbre.
1. AI: "Hi Aanya, I'm Hyrix A.I., an AI assistant calling about the Senior Backend Engineer role. Is now a good time for a few quick questions?"
2. Candidate: "Yes, sure, go ahead."
3. AI: "Great. The role is three days a week from our Bengaluru office. Does that work for you?"
4. Candidate: "Yes, that works for me."
5. AI: "And how many years have you worked with distributed systems?"
6. Candidate: "About five years, mostly on payments infrastructure."
7. AI: "Thank you, Aanya. That's everything for now. The hiring team will be in touch soon."
In the manifest, the display text says "HYRIXAI".

## 3. Music → `music.mp3`
Prefer `lyria-3-pro-preview` (20 credits), at the longest duration for that price: "slow cinematic ambient score, warm analog synth pads, soft felt piano motif, gentle low pulse, hopeful and premium, around 70 bpm, no vocals, no drums, seamless loop". Trim it and add a 2 s fade in and out.

## 4. Post-processing
Trim silence (keep about 80 ms). Loudnorm the VO and sample lines to about −16 LUFS and the music to about −23 LUFS. Export mp3 at 128 kbps or more (if there's no libmp3lame, use `.m4a` AAC and update the manifest).

## 5. `site/assets/audio/manifest.json`
```json
{ "vo": { "problem": {"src":"assets/audio/vo-problem.mp3","dur":5.2}, "...": {}, "finale": {} },
  "sample": [ {"who":"ai","text":"Hi Aanya, I'm HYRIXAI, …","src":"assets/audio/sample-1.mp3","dur":6.1} ],
  "music": {"src":"assets/audio/music.mp3","dur":60.0} }
```
Durations come from ffprobe; paths are relative to `site/`.

## 6. `site/js/audio.js` → `window.Sound` (exactly per SPEC)
- A plain script; HTMLAudioElement (works on file://). Fetch the manifest; on failure use an embedded copy with the real values. Fail silently on missing files.
- `enable()` (called from a click): music loops at ~0.32 with a 1.5 s fade-in, dispatches `hyrix:sound {on:true}`. `disable()` fades out and dispatches `{on:false}`. `toggle()`, `isOn()`. Store the preference in localStorage (`hyrix-sound`) inside try/catch, but never auto-start without a click.
- Seamless music loop: crossfade to a second Audio element about 2 s before the end.
- `playVO(id)`: fade out the current VO and play the new one, ducking the music to ~0.12 and restoring it over 0.8 s after. A no-op when sound is off. `stopVO()`, `voDuration(id)`.
- `playSample(onLine, onEnd)`: 7 lines with ~250 ms gaps, `onLine(i, line)` and `onEnd()`, music ducked, VO stopped first. If sound is off, call `enable()` first. `stopSample()`.
- Fades on timers (no rAF). `node --check site/js/audio.js` must pass.

## Final report
Credits spent, voices used, files produced, problems. No credentials or personal info. Also write `production/03-audio-log.md`.
