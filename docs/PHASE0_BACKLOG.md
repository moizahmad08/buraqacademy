# Buraq Academy — Phased Engineering Backlog

All features from `Buraq Academy Launch Plan.pdf` are mapped across Phases 1–7 below.  
Items marked **`[v1.1 Candidate]`** are included in the plan and fully architected here, but flagged as optional deferrals if the owner wants a faster initial launch.

> **Demo-Data Rule:** Until the owner provides real fees, bank details, demo exam specs, and merit formulas, every placeholder must be visibly labelled `[DEMO]` and never presented as official ETEA or academy data.

---

## Phase 1 — Foundation
**Goal:** Runnable project, database migrations, authentication, RBAC, audit logging, public hero page, and student signup.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P1-01 | Project scaffolding & tooling | Next.js App Router, strict TypeScript, Tailwind CSS, shadcn/ui design tokens, ESLint, Vitest, Playwright, `.env.example` (no secrets in git). |
| P1-02 | PostgreSQL + Prisma schema & seed | Core tables migrated; idempotent seed script creates initial Admin account and `[DEMO]` sample courses/notices. |
| P1-03 | Better Auth + Phone/Email login | Login with normalized phone (`+92...`) or email + password; database-backed sessions; rate-limiting on auth endpoints; password reset via email & admin temporary password. |
| P1-04 | Server-side RBAC & Account State guards | Shared server helpers (`requireAdmin`, `requireActiveStudent`, `requireStudentAnyState`); unauthenticated/wrong-role/unapproved access strictly rejected server-side. |
| P1-05 | Audit log service | Reusable `writeAuditLog({ actorId, action, entityType, entityId, reason, metadata, ip })` storing immutable audit entries. |
| P1-06 | Public Hero Page | Deep navy/blue/gold mobile-first landing page: sticky top bar (logo, nav, Login, Sign up), hero CTA (*Sign up* + *Try free demo test*), featured courses (`[DEMO]`), 3-step How It Works, free resources, faculty, consented success stories, announcements, contact + WhatsApp link, footer (privacy, terms, refund policy), and explicit **no ETEA/Government affiliation disclaimer**. |
| P1-07 | Student Signup | Form: full name, unique phone number (duplicates blocked after normalization), email, password. Creates `User` + `Student` in `PENDING_PAYMENT` state with zero portal access; triggers admin in-app notice + email. |

---

## Phase 2 — Payments & Admin Approval
**Goal:** Manual bank/wallet payment instructions, private receipt uploads, admin approval queue, receipt generation, and portal unlocking.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P2-01 | Course selection & Charges screen | After signup (or while `PENDING_PAYMENT`), student sees course charges (`[DEMO]` until supplied), bank/wallet account title, account number, and clear payment instructions. |
| P2-02 | Private receipt upload (Cloudflare R2) | Student uploads receipt image (JPEG/PNG/WebP) or PDF (max 10 MB, magic-byte validated) + optional transaction reference. Stored in private R2 bucket; status moves to `PENDING_APPROVAL`; admin gets in-app notice + email. |
| P2-03 | Admin Payment Approval Queue | Admin sees pending queue, opens private short-lived signed URL receipt side-by-side with student details. Can **Approve**, **Reject** (mandatory reason), or **Grant Waiver** (mandatory reason). |
| P2-04 | Receipt number generation & notifications | Approval generates sequential receipt number (e.g., `BA-2026-0001`), opens portal access (`ACTIVE`), sends in-app notice + email. Rejection shows reason to student and allows re-uploading a corrected receipt. |
| P2-05 | Strict access & privacy enforcement | Unapproved students cannot access paid portal routes/APIs; receipts are accessible *only* to authorized admin/finance roles (never public URLs); every approve/reject/waiver written to `audit_logs`. |

---

## Phase 3 — Single-Account Protection ("One Account, One Person")
**Goal:** Enforce single active session across any device, prevent simultaneous exams, and surface suspicious sharing patterns to admins.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P3-01 | Single active session enforcement | New login revokes previous server-side DB session token immediately. Any device allowed; no device registration or device limit. |
| P3-02 | Active-exam login lock & recovery | While an exam attempt is `IN_PROGRESS` and heartbeat is fresh (`< 90s`), a second login is refused and logged. After inactivity timeout (`>= 90s`) or admin session reset, student can resume while timer keeps running. |
| P3-03 | Login monitoring (`login_logs`) | Log timestamp, user agent / device type, IP, and approximate location (GeoIP lookup `[v1.1 Candidate]` for city/country, basic IP/UA at minimum) on every login & refused attempt. |
| P3-04 | Suspicious Accounts admin view | Flag accounts with repeated session switches in a short window, conflicting exam logins, or impossible travel/far-apart IPs. Admin can view details, end sessions, reset password, or suspend account (all audited). |

---

## Phase 4 — Question Bank & Multilingual Support
**Goal:** Structured, reviewed question bank with full Urdu/Arabic RTL rendering and bulk import.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P4-01 | Subjects & Topics taxonomy | Admin CRUD for subjects and topics aligned with ETEA prep structure. |
| P4-02 | Question editor with Urdu/Arabic RTL | Create/edit MCQs with stem, 4+ options, single correct key, explanation, source reference, difficulty, and explicit text direction (`LTR` / `RTL` / `AUTO`). Urdu & Arabic render cleanly right-to-left with proper font shaping. |
| P4-03 | Review & Approval workflow | Questions follow `DRAFT` → `IN_REVIEW` → `APPROVED` (or `ARCHIVED`). Only `APPROVED` questions can be added to exams. |
| P4-04 | Bulk import (CSV / XLSX) | Validated bulk importer with preview, row-level Zod error reporting, UTF-8 RTL preservation, and import into `DRAFT` or `IN_REVIEW` state. |

---

## Phase 5 — CBT Engine & Free Demo Test
**Goal:** Production-grade timed CBT engine supporting 300 concurrent students, plus public no-login demo test.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P5-01 | Admin Exam Builder | Create exams from approved question bank; configure sections, duration, open/close schedule, marks per question, negative marking (default `0`), unanswered score (`0`), floor (`0`), rounding (2 decimals), attempt limit (default `1`), eligibility (course/enrollment), and publish/draft status (ability to revert to draft). |
| P5-02 | CBT Exam Screen & Server Timer | Distraction-free mobile-first & desktop UI; large tap targets; server-controlled timer (`min(start + duration, close)`); question palette (answered, unanswered, marked for review); one question fetched at a time; randomized question & option order persisted per attempt; correct answers never sent to browser before review release. |
| P5-03 | Autosave, Offline Queue & Idempotent Submit | Every selection/review toggle autosaves to server with visible status badge (`Saved` / `Saving` / `Offline — retrying`). Survives page refresh and lost internet. Submit confirmation modal + `pg-boss` auto-submit on expiry. Double-submit produces exactly one result. |
| P5-04 | Exam Content Protection & Proctoring Logs | Block right-click, text selection, copy, print; render faint student watermark (`Name • Phone • StudentID`) over every question; log tab switches and fullscreen exits into `exam_events` for human admin review (no automatic penalties). |
| P5-05 | Grading, Item Analysis & Result Publication | Admin reviews scores & item analysis (`[v1.1 Candidate]` for full psychometric stats), corrects wrong answer keys with mandatory audit trail & score recalculation, and locks/publishes results. Students view results & answer review only after publication. |
| P5-06 | Free Demo CBT | Public, no-login short sample test using the exact same CBT exam UI and clearly labelled `[DEMO]` questions/duration/marking until owner supplies final specs. Displays sample result + Sign Up prompt at the end. |

---

## Phase 6 — Student Portal Extras, Retention & Admin CMS
**Goal:** Complete student learning hub, retention analytics, and admin website content controls.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P6-01 | Student Dashboard & Portal Navigation | Enrolled course card, upcoming tests, latest results, notices, profile, payment history, and downloadable receipts. Strict tenant isolation (no student ever sees another student's data). |
| P6-02 | Study Materials (Notes, Recordings, Live Links) | Course/enrollment-gated access to PDF notes (private R2 signed links), recorded lecture links/embeds, and scheduled live-class links. |
| P6-03 | Merit Calculator | Interactive calculator backed by `merit_formula_versions` displaying formula version, source, effective date, and disclaimer. Uses clearly labelled `[DEMO]` formula until owner provides official ETEA formula. |
| P6-04 | Student Progress & Retention | Score-over-time charts (Recharts), subject-wise weak-area feedback after every test, next-test reminder banner, and daily practice streak (`[v1.1 Candidate]`). |
| P6-05 | Admin Live Monitoring & Website CMS | Live exam monitoring view (active attempts, heartbeat health, flagged events, system health); Website CMS (`[v1.1 Candidate]` for full banner/news editor; core courses, fees, announcements, and policies in v1.0); Admin Audit Log viewer. |

---

## Phase 7 — Launch Readiness, Security & Load Testing
**Goal:** Verify reliability under peak exam load and prepare safe launch operations.

| ID | Story / Deliverable | Key Acceptance Criteria |
| :--- | :--- | :--- |
| P7-01 | Security & Authorization Audit | Verify all 9 core acceptance tests from Section 12 of Launch Plan; verify CSRF, XSS, SQLi, IDOR, rate limiting, private R2 links, and secret hygiene. |
| P7-02 | k6 Load Testing | Simulate **300 concurrent students** taking a CBT simultaneously: 0 lost answers, 0 duplicate results, **95% of autosaves < 1 second**, stable DB connections and VPS CPU/RAM. |
| P7-03 | Backup, Restore & Rollback Drill | Automated daily encrypted off-server PostgreSQL backups; documented and tested restore drill; verified exam rollback-to-draft procedure. |
| P7-04 | Exam-Day Runbook, Staff Training & Pilot | Written exam-day runbook (including internet/power outage SOP), admin monitoring walkthrough, and a live pilot test with a small group of real students before public launch. |
