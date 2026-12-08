# Design direction v2: "nyx-like" (shared by the INTRO and RESTYLE agents)

The owner wants the whole site to feel **familiar to https://nyx.today/** (an AI marketing-agents product). Adopt its *design language*. **Do not copy** its logo, copy text, images, product names or brand assets. Everything stays HYRIXAI.

Reference screenshots of nyx.today (view them with the Read tool):
`/private/tmp/claude-501/-Users-kashish-hyrix-new-website--ak/accdf231-dc03-4e6f-9098-82e92f9621f5/scratchpad/nyx/top.png` (hero), `.../nyx/sheet.jpg` (6 sections).

## What defines the nyx look (measured from the live site)
- **Background:** pure black `#000`, with a sparse twinkling **starfield**. The hero has wide, soft **silk light ribbons**: long translucent bands of blue-grey and violet light sweeping horizontally across the screen behind the headline, softly crossing each other.
- **Type:** **Montserrat** (Google Fonts), weight **600** for headings at **-0.035em** letter-spacing, very large (hero ~84px, h2 ~76px on desktop) with a tight line-height (~1.02). Body Montserrat 500, ~17px, off-white **`#F7F6F1`**.
- **Signature headline pattern:** line 1 off-white; line 2 a **gradient (violet `#6E62FF` → orchid `#B57BD8` → coral `#F0875F`)**, ending in ONE word set in a **serif italic** (we use Instrument Serif italic) that also carries the gradient. Example shape: "Run marketing / *with your* ***voice.***". Use this pattern for our major headlines.
- **Buttons:** pill-shaped. Primary = violet gradient (`#6B5CFF → #8C7CFF`) with a soft violet glow underneath and a trailing arrow "→". Secondary = an **outlined pill** (1px `rgba(255,255,255,.35)`, transparent, white text).
- **Eyebrow labels:** UPPERCASE, letter-spacing ~0.22em, 12–13px, muted, flanked by thin horizontal rules: `—— MEET THE AGENTS` or `—— TRUSTED BY ——`.
- **Stepper:** `(01) LAUNCH ——— (02) CREATE ——— (03) ANALYSE`, with numbers in small circles. The active step is filled violet and the line between steps fills with a violet→coral gradient.
- **Feature cards:** large rounded (24–28px) cards with **rich gradient fills** (deep blue-violet, magenta-plum, amber-copper), faint **concentric ring** line motifs, a product name in big serif italic, small uppercase meta labels, and glassy inner panels.
- **Side tab:** a vertical tab stuck to the right edge ("Demo Video") in a violet gradient, rotated text.
- Generous negative space; restrained motion; everything feels premium and calm.

## HYRIXAI tokens (both agents use exactly these)
```
--bg: #000000; --bg-2: #0a0912; --ink: #F7F6F1; --ink-2: rgba(247,246,241,.72); --ink-3: rgba(247,246,241,.48);
--violet: #6E62FF; --violet-2: #8C7CFF; --orchid: #B57BD8; --coral: #F0875F; --coral-2: #FFB199;
--grad-text: linear-gradient(90deg, #6E62FF 0%, #B57BD8 52%, #F0875F 100%);
--grad-btn: linear-gradient(135deg, #6B5CFF, #8C7CFF);
--violet-glow: rgba(110,98,255,.45);
--font-display: 'Montserrat', system-ui, sans-serif;   /* headings: 600, -0.035em */
--font-ui: 'Montserrat', system-ui, sans-serif;        /* body: 500 */
--font-serif: 'Instrument Serif', Georgia, serif;     /* italic accent words only */
```
Keep the existing token *names* used across `base.css` / `beats.css` (`--violet`, `--coral`, `--glass`, `--ink*`, `--font-display`, `--font-ui`, etc.) so nothing breaks. Remap their values and add the new ones. Text ≥ 14px. No horizontal scroll at 360px. Respect reduced motion.

## Copy rules (unchanged)
No compliance claims, no "video interviewer", no fake logos, customers or testimonials (we have NO "trusted by" logos, so don't invent any). Use `HYRIX.brand` / `HYRIX.t()` for brand mentions.
