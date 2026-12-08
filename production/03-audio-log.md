# 03 – Audio log (AUDIO agent)

## Credits
| Item | Model | Credits |
|---|---|---|
| 7 narration lines | speech-2.8-hd | 15 (2+2+3+2+2+3+1) |
| 7 sample-call lines | speech-2.8-hd | 13 (3+1+2+1+2+2+2) |
| Music bed | lyria-3-pro-preview | 20 |
| **Total** | | **48 / 100 cap** |

Balance checks: after the first TTS line (2 credits) and after the music, the account balance had dropped by exactly 48 credits in total. No retries were needed and there were no exit-code-7 waits.

## Voices (PixVerse presets, MiniMax speech-2.8-hd, language `en`)
- Narrator: `minimax_english_trustworth_man` ("Trustworthy Man"), speed 0.92.
- Sample call, AI: `minimax_english_compelling_lady1` ("Compelling Lady"), speed 1.0.
- Sample call, candidate (Aanya): `minimax_english_upbeat_woman` ("Upbeat Woman"), speed 1.0.
- The TTS text spells the brand "Hyrix A.I." for pronunciation. Manifest display text uses "HYRIXAI".

## Music
`lyria-3-pro-preview`, `--instrumental`. Prompt: "slow cinematic ambient score, warm analog synth pads, soft felt piano motif, gentle low pulse, hopeful and premium, around 70 bpm, no vocals, no drums, seamless loop". Lyria has no fixed-duration option, so it chose the length: 162 s. Shape: a soft start, a build from about 26 s to 110 s, then a soft tail. I kept the whole piece because it starts and ends softly, which suits the loop. Linear loudnorm keeps the dynamics.

## Post-processing (production/tools ffmpeg-static, libmp3lame available)
- Silence trimmed at both ends with `silenceremove` at −50 dB, keeping 80 ms.
- Two-pass linear `loudnorm` with TP −1.5. VO and sample lines target −16 LUFS; the results are −16.3 to −18.2 (`vo-finale` and `vo-read` are a little lower because the true-peak ceiling limits them). Music: −23.4 LUFS with a 2 s fade in and a 2 s fade out.
- mp3 at 128 kbps, 44.1 kHz. VO and sample lines are mono, music is stereo (2.6 MB).
- Processing script (outside the project): the scratchpad `process.py`. Raw downloads are kept in the scratchpad `raw/`.

## Files (site/assets/audio/)
| File | Duration (s) |
|---|---|
| vo-problem.mp3 | 6.06 |
| vo-read.mp3 | 7.63 |
| vo-prescreen.mp3 | 7.29 |
| vo-assess.mp3 | 5.36 |
| vo-interview.mp3 | 3.76 |
| vo-offer.mp3 | 8.18 |
| vo-finale.mp3 | 5.02 |
| sample-1…7.mp3 | 8.86, 1.78, 5.56, 2.12, 3.08, 3.47, 4.88 |
| music.mp3 | 161.93 |
| manifest.json | durations from ffprobe |

## site/js/audio.js
`window.Sound` per SPEC. It uses HTMLAudioElement and timer-based fades (no rAF). The manifest is fetched, with an embedded fallback holding the same values for file://. Music loops at 0.32 with a 1.5 s fade-in, and a two-element crossfade starts 2 s before the end. VO and the sample call duck the music to 0.12, and the music restores over 0.8 s. The sample call plays its lines with 250 ms gaps, and a safety timer moves on if a file is missing. The preference is stored in `localStorage['hyrix-sound']` inside try/catch and never auto-starts. There is also an extra read-only `Sound.preference()`. `node --check` passes. A Node smoke test with a mocked Audio element ran the enable, sample, VO and disable flow.

## Notes / problems
- None blocking. I haven't listened to the voices myself. Choices were made from the preset metadata, so a quick listen is recommended. If a voice needs swapping, re-run the TTS (about 2 to 3 credits per line) and `process.py`.
- If the brand is renamed, regenerate `vo-read`, `vo-finale` and `sample-1`, then update the manifest text and the FALLBACK block in audio.js.
