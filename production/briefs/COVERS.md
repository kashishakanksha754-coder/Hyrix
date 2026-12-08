# COVERS brief: 5 alternative cover pages (intro screen) for HYRIX

The owner says the current cover (the `#gate` intro in `site/index.html`) "looks flat and AI-generated". We are prototyping **5 completely different cover pages** so they can choose one. Each is a **standalone HTML file**: `site/dev/covers/vN.html` (N = your version number). Self-contained CSS and JS inside the file; no frameworks or external JS libraries. Google Fonts only.

## Must keep (same in every version)
- **Text (exact):**
  - headline "Hire the right people," / "with one *AI.*", with "AI." in Instrument Serif italic;
  - sub-line "HYRIXAI reads, calls, tests and interviews every candidate, all the way to a signed offer. Watch the 90-second story.";
  - a small eyebrow "AI hiring, end to end" is optional.
- **Fonts:** Montserrat (Google Fonts, `wght@100..900`) for everything, plus Instrument Serif italic for the accent word. Weights and sizes are yours.
- **Brand:** the logo lockup top-left (`../../assets/brand/mark.png` + `../../assets/brand/wordmark.png` on dark, or `mark-light.png` + `wordmark-light.png` on light). Colours: violet `#6E62FF` / `#8C7CFF`, orchid `#B57BD8`, coral `#F0875F`, ink `#0E0C1A`, off-white `#F7F6F1`. Use them with restraint; you may pick dark OR light for your version.
- **CTAs:** a primary button "Play the film", a secondary "Scroll at my own pace" and a small text link "Enter without sound". In the prototype they can link to `../../index.html` (the real site).
- **Layout:** text on the **left**, a **live, working graphic on the right** that represents the whole platform (or its key moment). On mobile (≤ 760px) stack them: text first, graphic below, scaled to fit. No horizontal overflow at 360px.

## The most important rule: it must NOT look AI-generated
**Banned:** glowing orbs/spheres, starfields, sparkles or ✨, neon gradient blobs or mesh gradients, purple haze everywhere, generic "AI brain" or circuit motifs, everything-centred layouts, emoji, stock-looking 3D, lorem ipsum, placeholder grey bars pretending to be UI (if you show UI, show **real content**).

**Do:**
- **real product details from the BRD:** candidate names (Aanya Sharma, Rahul Mehta, Sara Khan, Vikram Rao, Neha Gupta…), roles (Senior Backend Engineer, Product Designer…), match scores 0–100 with bands (Strong ≥80, Good ≥60), knock-out checks (right to work, min. experience, office 3 days/week), notice period, salary ₹42,00,000 / year, integrity score, expert verdict "Suitable", offer signed by typed name;
- **considered typography:** hierarchy, tabular numbers, hairline rules, small uppercase labels used sparingly;
- **one strong idea per version** and **purposeful motion** (it tells the hiring story; nothing decorative for its own sake);
- **craft details:** subtle paper grain or grid where it fits, precise spacing, real shadows, nothing blurry or hazy;
- a polish level like a top product studio's work (Linear, Stripe, Pitch, Teenage Engineering, editorial magazines).

**Product truth (don't claim beyond this):**
- One AI for the whole journey: résumé read and scored 0–100 → AI **voice** pre-screen call (≤ 8 min, knock-out checks) → online assessment (MCQ, coding, written, spoken) with integrity monitoring → AI **voice** interview (≤ 30 min) → expert review (Suitable / Not suitable) → offer signed by typed name → hired.
- Every automated decision is logged; nothing is auto-rejected at assessment (borderline goes to a person).
- **Don't** claim GDPR or compliance, a video AI interviewer, bias-free scoring or customer logos. Label demo data subtly (e.g. a small "Sample" tag) where it looks like real data.

## Motion and quality bar
- The graphic must be **alive**: loop its story every ~8–14 s, smooth at 60 fps (CSS/SVG/canvas, transform and opacity, no layout thrash). Respect `prefers-reduced-motion` with a static, complete frame.
- Text entrance: refined and quick (≤ 1.2 s), not gimmicky.
- One optional interaction (hover or cursor) that reveals more of the product. Not required.
- Must fit one screen on 1440×900 **and** 1366×700 with nothing cut off; mobile 390×844 is readable.

## Test it yourself (required)
- Serve `site/` with `python3 -m http.server -d "/Users/kashish/hyrix new website -ak/site" <YOUR_PORT>` **inside the same shell command** as the screenshots (background servers are blocked); kill it at the end.
- Screenshot with `node "/Users/kashish/hyrix new website -ak/production/qa/cdp-shot.mjs" <CHROME_PORT> <out.png> 1440,900 "http://localhost:<YOUR_PORT>/dev/covers/vN.html" <waitMs>`. Start Chrome first: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --user-data-dir=<scratch>/chrome-vN --remote-debugging-port=<CHROME_PORT> about:blank &`, then poll `http://127.0.0.1:<CHROME_PORT>/json/version` until it answers.
- Use **your own ports** (given in your prompt) so you don't clash with the other agents running in parallel.
- Capture 1440×900 at about 1 s, 4 s and 9 s (the animation states), 1366×700, and 390×844. View them with Read and iterate until it looks like a top studio's work and **not AI-made**.
- Scratch folder: `/private/tmp/claude-501/-Users-kashish-hyrix-new-website--ak/accdf231-dc03-4e6f-9098-82e92f9621f5/scratchpad/covers/`.
- Only create or edit `site/dev/covers/vN.html` (plus any `site/dev/covers/vN-*.svg/png` assets you need). Touch nothing else.

## Final report
3–5 lines: the concept, what the graphic does, the interaction (if any), and known issues.
