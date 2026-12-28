# Buraq Academy — Risks & Open Questions (Phase 0)

This document lists the key technical, operational, and product risks alongside the concise **Owner Decision Checklist** needed before writing feature code.

---

## 1. Risk Register

| ID | Risk | Severity | Likelihood | Mitigation |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | **Unstable rural/mobile internet during timed CBT** — Fetching 1 question at a time over slow 3G/4G could stall navigation or lose clicks. | High | High | Keep per-question JSON payloads tiny (`< 2 KB`); implement client-side IndexedDB/memory retry queue for autosaves with clear `Offline — retrying` indicator; add a 10-second server grace buffer for in-flight submissions at timeout. |
| **R-02** | **Single-VPS bottleneck at 300 concurrent CBT users** — Unpooled Prisma connections + autosave bursts + SSR could exhaust PostgreSQL connections or RAM. | High | Medium | Require minimum **4 vCPU / 8 GB RAM NVMe VPS**; run PgBouncer in front of PostgreSQL; use single-statement indexed upserts for `attempt_answers`; verify with a 300-VU **k6 load test** (`p95 < 1s`) in Phase 7 before public launch. |
| **R-03** | **Legitimate student locked out mid-exam on network/browser crash** — Strict "refuse second login while exam is running" could trap an honest student if their phone restarts. | High | Medium | Implement 15-second heartbeat with a **90-second inactivity unlock** (configurable) AND an instant Admin **"Clear Exam Lock"** button in Live Monitor. Timer continues on the server. |
| **R-04** | **Email-only notifications & resets cause high WhatsApp support load** — Many Android-first students mistype or rarely check email. | Medium | High | Validate email format clearly on signup; display status clearly inside the app on login; provide Admin-issued one-time temporary passwords for fast recovery; keep WhatsApp support button visible on payment/login screens. |
| **R-05** | **Scope creep delaying initial launch** — Building every Phase 1–6 extra (daily streaks, full CMS, advanced item analysis, GeoIP heuristics) before going live delays student onboarding and revenue. | High | Medium | Keep architecture ready for everything, and confirm with owner whether optional `[v1.1 Candidate]` items should follow immediately after a fast v1.0 CBT launch. |
| **R-06** | **Urdu/Arabic Nastaliq clipping or slow font load on low-end Android phones** — Heavy Nastaliq fonts can lag or clip diacritics. | Medium | Medium | Subset/self-host optimized WOFF2 fonts (`Noto Naskh Arabic` / `Noto Nastaliq Urdu`), enforce generous line-height (`2.0–2.2`), and test on real mid/low-end Android devices in Phase 4. |
| **R-07** | **Malicious or oversized receipt uploads** — 12 MB phone photos or disguised files uploaded by unauthenticated/new accounts. | Medium | Medium | Enforce 10 MB limit, client-side image compression, server-side magic-byte validation (`JPEG/PNG/WebP/PDF`), private R2 storage with short-lived signed URLs, and auth/upload rate limiting. |
| **R-08** | **Screenshot / phone-photo leaks of exam questions** — Cannot be prevented in any web browser. | Medium | High | Accepted honest limit per Launch Plan: deter casual copying (disable right-click/select/copy/print), deliver 1 question at a time, randomize order, and render faint traceable student watermark (`Name • Phone • ID`). |
| **R-09** | **Post-publication answer key error** — Publishing a wrong key undermines student trust. | Medium | Medium | Lock published results by default; provide an audited **Key Correction** workflow that records who/when/why, recalculates affected scores via `pg-boss`, stores score revision history, and notifies students. |

---

## 2. Open Questions for the Owner (Action Needed Before Phase 1)

Items **1–7** come directly from Section 13 of `Buraq Academy Launch Plan.pdf`; items **8–12** resolve the specific ambiguities we found in the plan.

### A. Business Content & Branding (from Section 13)
1. **Free Demo Test specs:** How many questions, duration (minutes), subjects, and marking rules should the Free Demo CBT have? *(Until confirmed, clearly labelled `[DEMO]` placeholders will be used.)*
2. **Courses, fees & payment accounts:** What are the exact course/test-series names, charges (PKR), bank/wallet name (e.g., Meezan/JazzCash/EasyPaisa), account title, and account number?
3. **Brand & contact details:** Do you have an existing logo (or would you like us to refine the concept mark in `docs/assets/buraq-logo-concept.svg`)? Please share your domain name, support phone, official email, WhatsApp number, and physical city/location.
4. **Policies:** Please provide your final **Refund Policy**, **Privacy Policy**, and **Terms** text (or confirm if you want standard draft templates created for your legal review).
5. **Merit Calculator formula:** Do you have the official ETEA merit formula (weights, version, source, and effective date) to load, or should we keep a `[DEMO]` placeholder until you supply it?
6. **Hosting, budget & scale:** What VPS provider/spec do you plan to use (we recommend at least 4 vCPU / 8 GB RAM for 300 concurrent CBT students), and how many total registered students do you expect in the first 3–6 months?
7. **Daily operations team:** Who will write/review questions, and who will approve manual payments daily?

### B. Product & Technical Clarifications (Resolving Launch Plan Ambiguities)
8. **Any-device single session + exam lock:** Please confirm you approve **ADR-004**: any device allowed with 1 active session at a time, second login refused during an active exam, automatic resume allowed after **90 seconds of inactivity** (or immediate Admin lock clear), and replacing "reset devices" with **"End Sessions & Clear Exam Lock"**.
9. **Roles at launch:** Should we launch with **Admin and Student only** (per Page 7), or do you also need separate **Finance** (receipt approval only) and **Teacher** (question authoring only) roles on day one?
10. **Multi-course & expiring plans:** Do you approve **ADR-002** (tracking payment approval per **Enrollment** as well as initial account gating) so an Active student can cleanly buy a second test series or renew later?
11. **Exam-day internet/power outage policy:** If a student loses electricity or internet mid-exam, should the timer keep running (allowing them to resume and keep all saved answers until deadline), and should admins have the ability to grant an individual **re-attempt** with an audited reason?
12. **Launch scope (All-in-One vs. Fast v1.0 + v1.1):** Would you like us to build **every single feature** across Phases 1–7 before launching, or ship a faster **v1.0** first and follow immediately with the `[v1.1 Candidate]` extras (daily practice streaks, full GeoIP location heuristics, psychometric item analysis, and full banner/news CMS)?
