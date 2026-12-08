# 02: Website concepts

## The ground rule for all concepts
AI video (PixVerse) **cannot render a real UI, text or numbers accurately**. So:
- **PixVerse = the emotional footage**: people, places, light, mood, transitions.
- **Code = the product truth**, overlaid live on the footage: score ring, live transcript, integrity meter, expert verdict, offer signature.

Mixing the two is what makes the page feel *alive* and interactive rather than a passive video.

---

## 1. "One Candidate": a scroll-driven short film
Follow one applicant from "Apply" to "Signed". Scrolling moves a continuous camera through about 7 chapters (one per stage). HYRIXAI appears as a glowing purple presence (light, not a robot).
- **Interactive:** tap a scene and the real UI rises from it (match ring to 87, live call transcript, integrity flags, the expert's "Suitable", the typed-name signature).
- **Feeling:** human and warm.
- **PixVerse:** about 8–10 clips. The biggest emotional payoff.

## 2. "1,000 → 1": the living funnel
A real-time 3D field of 1,000 glowing résumé particles. Scrolling pulls them through each stage gate: some pass, some are held for human review.
- **Interactive:** click any particle to see *why* it moved (score breakdown, gate hit, audit-log entry). A slider sets "how many applicants do you get?" and the funnel rebuilds.
- **Feeling:** a powerful machine. It also shows explainability and the audit trail as trust.
- **PixVerse:** 2–3 clips (opening and closing). Mostly code; the cheapest option.

## 3. "The Night Shift": before and after
A recruiter switches off the lights at 6 PM, buried in résumés. Scrolling = the clock (7 PM, 11 PM, 3 AM). HYRIXAI calls, tests and interviews through the night across a sleeping city. At 9 AM there is a shortlist on screen.
- **Interactive:** a scrubbable clock, live counters, tap a moment to hear a call snippet.
- **Feeling:** relief. It sells the outcome.
- **PixVerse:** about 8 clips (city time-lapse, office, morning reveal).

## 4. "Talk to it": a voice-first site
The site opens with a voice. The visitor takes a **real 60-second mock pre-screen** in the browser with their mic, then the page builds *their own* report card (score, transcript, highlights).
- **Feeling:** the strongest "mind blow" moment.
- **PixVerse:** minimal.
- **Risks:** spends real voice minutes (10 credits per minute), needs abuse/rate limits, and needs AI-disclosure and consent screens (still drafts per the BRD).

## 5. "The Hiring Engine": a fly-through 3D world
One continuous 3D space with a station or room per stage. Scrolling flies the camera through it, and PixVerse clips play on screens inside the world.
- **Interactive:** pause, orbit, open a station.
- **Feeling:** premium, keynote-level.
- **PixVerse:** about 5 clips as textures.
- **Risks:** the heaviest build; needs care on phones.

## 6. "Choose your seat": one story, four viewpoints (an overlay for any of the above)
The visitor picks **Recruiter / Candidate / Hiring Manager / Expert**, and the same 60-second journey plays from that seat (time saved / a fair and fast process / control and approvals / one clean review queue). They can switch seats mid-story.

---

## ⭐ Recommended: the hybrid (about 90 seconds of scroll, about 8 screens)
**Spine = #1 One Candidate, framed by #3 Night Shift (before/after), #2's funnel as the "scale" moment, and a mini #4 voice demo as the finale.**

| # | Beat | Made with | Length |
|---|---|---|---|
| 0 | **"Enter with sound"** gate (browsers need a click before audio anyway) | code | 1 screen |
| 1 | The problem: a recruiter buried in résumés at night | PixVerse | 1 scroll |
| 2 | 1,000 résumés become particles; HYRIXAI reads and ranks them | code (WebGL) | 1 scroll |
| 3 | Zoom into one candidate: the voice pre-screen, with the live transcript writing itself | PixVerse + code UI | 1 scroll |
| 4 | Assessment and integrity: "the eye that watches fairly" | PixVerse + code UI | 1 scroll |
| 5 | AI voice interview, then the expert review verdict | PixVerse + code UI | 1 scroll |
| 6 | Offer signed; morning, and the recruiter sees the shortlist | PixVerse | 1 scroll |
| 7 | "Hear it yourself": a 20-second voice demo, plus pricing and the CTA in one tight panel | code | 1 screen |

- A voiceover (about 70 words in total) carries the story, so there is very little on-screen text. Captions make it work sound-off too.
- **Why:** emotion (a person) + scale (the funnel) + proof (real UI) + wow (the voice demo), with each beat on one screen so the site stays short.

### Technical notes for the build (to be confirmed)
- Scroll scrubbing: GSAP ScrollTrigger (or similar). For smooth scrubbing, either encode the video with every frame as a keyframe or extract an image sequence drawn on a canvas (the Apple-style method).
- Funnel: Three.js / WebGL particles.
- Voiceover: a separate tool (e.g. ElevenLabs), not PixVerse audio.
- Mobile: lighter video versions, reduced-motion fallback, captions.
