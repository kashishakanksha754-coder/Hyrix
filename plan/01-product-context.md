# 01: Product context (source of truth = BRD, 3 Nov 2026)

> The old site (uat.hyrixai.com) is out of date. Where it and the BRD disagree, **the BRD wins**.

## Brand
- The product is called **HYRIXAI** today. A rename to **"Verbi"** is in progress, so confirm with the owner (Abhishek) before fixing the logo or wordmark.
- Current visual system: a purple colour family with a **coral accent**, no dark mode and no custom font. We are **free to propose a new system**.
- Owner's taste (from the dashboard direction): vivid, glanceable, interactive, but never cramped. Body text ≥ 14px.

## What it is, in one line
**One AI that runs the entire hiring journey**: it reads the résumé, calls the candidate, tests them, interviews them, gets an expert's opinion and gets them to a signed offer. A human stays in control and every automated decision is audited.

## The journey (the story spine for the website)
1. **Apply / intake**: candidate portal, recruiter bulk CV upload (PDF/DOCX), and an **email résumé inbox** (connect a mailbox or forward mail; the AI decides whether an attachment is a real résumé).
2. **Résumé reading + match score (0–100)**: weighted skills 40%, title/meaning 20%, experience 15%, location 10%, education 10%, recency 5%. Bands: Strong ≥80, Good ≥60, Fair ≥40, Low <40.
3. **AI voice pre-screen call** (up to 8 minutes): knock-out gates (minimum experience, location, right to work, certification, age, shift) plus informational questions (notice period, salary vs budget, reason for change). Live transcript, recording, score per question. The AI introduces itself as an AI.
4. **Online assessment**: multiple choice, coding, open-ended and *spoken* answers. **Integrity monitoring** logs tab switches, copy-paste (blocked), leaving full screen, face absent, multiple faces, a phone, audio anomalies and loss of screen share. The session ends after 3 violations. Integrity score = 100 − 10 per violation. **Nothing is auto-rejected**: borderline scores go to a human.
5. **AI voice interview** (up to 30 minutes): Technical, Managerial, HR or Case Study. Results include strengths, concerns, keyword matches and gaps, transcript, recordings (webcam and screen are recorded by the browser; the interviewer itself is **voice**).
6. **Expert (SME) review**, optional: scorecard plus a Suitable / Not suitable / Need more info verdict, with a quorum of experts.
7. **Offer**: generated from a template. The candidate signs by typing their name. Approvals are possible. Then **Hired**.

Overall evaluation = résumé 15% + pre-screen 20% + assessment 25% + interview 40%.

## Other strengths worth showing
- An **audit trail** for every automated decision; an approvals engine; fixed roles (Admin, Manager, Recruiter, SME, Candidate).
- Job-board syndication and LinkedIn posting (Growth plan).
- A candidate portal: browse jobs, apply, take each step, track status, accept the offer.
- Personal data is masked before it is sent to the AI.

## Plans (INR per month, no annual plans)
| Plan | Price | Credits/month | Adds |
|---|---|---|---|
| Free | ₹0 | 500 | AI assessment, talent search, résumé scoring, voice pre-screen, voice interview |
| Starter | ₹16,500 | 5,000 | + bulk upload |
| Growth | ₹49,700 | 25,000 | + job-board syndication |
| Enterprise | Contact sales | — | SSO on request, success manager, SLA, custom rubrics |

- **10 credits = 1 minute of AI voice.** Voice is the only thing that spends credits.
- Sign-up bonus: 500 credits. Nothing locks when the trial ends.
- Top-ups: 2,500 credits for ₹12,500 · 10,000 for ₹37,500 ("Save 25%") · 50,000 for ₹1,45,000 ("Save 42%").
- The pricing page may show a dollar reference with "you're billed in Indian rupees".

## ❌ Claims the website must NOT make (BRD Part C §16, Part D §1.2 and §5)
- "GDPR compliant", or any privacy-law compliance claim (legal has not cleared it).
- An AI **video** interviewer (it is voice).
- "Bias-aware scoring", "diverse shortlists", "no candidate accounts".
- Multiple interface languages (English only), currencies other than INR for billing.
- Résumé-screen or active-role limits per plan (not enforced), AI offer letters as a per-plan feature.
- Human-led live interviews, Boolean search, interview auto-scheduling, multi-board posting beyond what exists.
- Old-site prices of $199 / $599 / $1,499.
- ⚠️ "1,000 applicants → 10 matches in 48 hours" / "10× faster" are **pilot targets**, not measured results. They can be used as an *illustrative scene*, never as a stated fact. The old testimonial was also labelled "Illustrative".

## Not built yet (don't show as live)
Multi-factor sign-in, single sign-on, the governed talent pool, WhatsApp/SMS (off), the role-aware dashboard (prototype only), candidate consent withdrawal and the self-serve human-review request.
