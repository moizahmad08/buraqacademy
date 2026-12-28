# Buraq Academy — Architecture & Product Decisions (ADRs)

This document records all technical and product decisions made for the Buraq Academy platform, including transparent proposals for ambiguities identified in `Buraq Academy Launch Plan.pdf`. Decisions marked **Proposed — Needs Owner Confirmation** will be finalized upon Phase 0 sign-off.

---

## ADR-001: Core Technology Stack & Single-VPS Architecture
- **Status:** Adopted (per Launch Plan)
- **Decision:**
  - **Web App:** Next.js (App Router), TypeScript (strict), Tailwind CSS, shadcn/ui, Recharts.
  - **Database & ORM:** PostgreSQL 16+ with Prisma migrations.
  - **Auth:** Better Auth with PostgreSQL-backed database sessions (no stateless JWT-only sessions, so revocation is instant).
  - **Validation:** Zod on every Server Action and Route Handler input.
  - **Object Storage:** Cloudflare R2 (private bucket) with short-lived signed URLs (e.g., 60–120s TTL) generated only after server-side role/ownership verification.
  - **Background Jobs:** `pg-boss` running in a dedicated Node worker process against PostgreSQL (exam auto-submission, transactional emails, cleanup jobs).
  - **Transactional Email:** Resend (or equivalent SMTP/API provider configured via environment variables).
  - **Testing:** Vitest (unit/integration), Playwright (E2E), k6 (300-concurrent-user CBT load testing).
  - **Deployment:** Owner's VPS with Nginx reverse proxy, Let's Encrypt HTTPS, UFW firewall, systemd/Docker auto-restart, and automated daily encrypted off-server PostgreSQL backups.
- **VPS Sizing & Concurrency Guardrails (for 300 concurrent CBT users):**
  - Recommended minimum VPS spec: **4 vCPU / 8 GB RAM / NVMe SSD** (with PgBouncer transaction pooling in front of PostgreSQL and Cloudflare proxying static assets).
  - Keep CBT autosave and heartbeat endpoints lightweight (direct single-row upserts, zero heavy SSR overhead).

---

## ADR-002: Decoupling Account Status from Enrollment Payment Status
- **Status:** Proposed — Needs Owner Confirmation
- **Context:** The Launch Plan defines user account states (`Pending Payment`, `Pending Approval`, `Active`, `Rejected`, `Suspended`) and also supports multiple courses, test series, and plans. Tying payment approval *only* to the user row breaks when an Active student enrolls in a second course or renews a batch.
- **Decision:**
  - Maintain `users.account_status` (`PENDING_PAYMENT`, `PENDING_APPROVAL`, `ACTIVE`, `REJECTED`, `SUSPENDED`) to match the Launch Plan's exact top-level portal gating on initial signup.
  - Simultaneously track per-course/plan access via `enrollments.status` (`PENDING_PAYMENT`, `PENDING_APPROVAL`, `ACTIVE`, `REJECTED`, `EXPIRED`, `WAIVED`) and `payments.status` (`PENDING_UPLOAD`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `WAIVED`).
  - When a student's first enrollment is approved (or waived by an admin with a recorded reason), both the enrollment and the user's `account_status` transition to `ACTIVE`. Subsequent course purchases gate only the new course without locking the student out of already-approved courses.

---

## ADR-003: Roles & Permissions at Launch
- **Status:** Proposed — Needs Owner Confirmation
- **Context:** Page 7 states *"Roles at launch: Admin and Student"*, while Section 4 mentions *finance* viewing receipts and Section 12 mentions *teacher* being refused admin access.
- **Decision:**
  - Support an extensible `role` enum in the database (`ADMIN`, `STUDENT`, plus reserved `FINANCE`, `TEACHER` values or a permission map) so RBAC tests (including denying non-admin roles from admin routes and receipts) work cleanly from day one.
  - Expose only `ADMIN` and `STUDENT` creation flows in the Phase 1 launch UI unless the owner confirms staff roles (`TEACHER` / `FINANCE`) are needed on day one.
  - Every protected Server Component, Server Action, and API route enforces `requireSession()` + role + `account_status` check on the server.

---

## ADR-004: Single Active Session & Active-Exam Session Lock
- **Status:** Proposed — Needs Owner Confirmation
- **Context:** Section 7 states *"no device registration and no device limit"* and *"a new login ends the older session"*. Page 7 refines this: *"While an exam attempt is running, the second login is refused. If the running session is lost, the student can resume after a short inactivity period or an admin reset."* Section 8 also lists *"reset devices"* in Admin student management.
- **Decision:**
  - **No device registration / no device cap:** Students may log in from any phone, tablet, or laptop. Replace the Admin "reset devices" button with **"End All Sessions & Clear Exam Lock"** (which clears any active session and allows immediate exam resumption).
  - **Outside an exam:** Logging in revokes all existing sessions for that user in the same DB transaction.
  - **During an active exam (`IN_PROGRESS`):**
    - The active exam client sends a lightweight heartbeat every **15 seconds**, updating `exam_attempts.last_heartbeat_at` and bound `active_session_id`.
    - If a second login is attempted while an exam is `IN_PROGRESS` and `now - last_heartbeat_at < 90 seconds` (configurable inactivity window), the second login is **refused** with a clear message (*"An exam is currently in progress on another device. Close it or wait 90 seconds / contact admin."*), and a conflicting-login event is logged for the Suspicious Accounts list.
    - If `now - last_heartbeat_at >= 90 seconds` (e.g., browser crashed or phone died) OR an admin clicks **Clear Exam Lock**, the new login succeeds, revokes the dead session, and binds the running attempt to the new session. The server exam timer continues uninterrupted.

---

## ADR-005: Phone Number Normalization & Login Identifier
- **Status:** Adopted
- **Decision:**
  - Phone number is unique across `users` and normalized server-side to E.164 format (defaulting Pakistani local numbers like `03001234567` → `+923001234567` using `libphonenumber-js`).
  - Students can log in using either normalized **phone number** or **email** + password.
  - Password reset supports email reset links AND admin-issued one-time temporary passwords (forcing a password change on next login) to accommodate students who struggle with email access.

---

## ADR-006: CBT Delivery, Offline Resilience & Server-Authoritative Timer
- **Status:** Adopted
- **Decision:**
  - **Timer:** `effective_deadline = min(attempt.started_at + exam.duration_seconds, exam.closes_at)`. Computed solely on the server; client renders countdown from server-synced remaining time.
  - **Submission Grace Window:** Accept in-flight answers/submit requests up to **10 seconds** after `effective_deadline` only to absorb network transit latency; `pg-boss` scheduled auto-submit fires at `effective_deadline + 15 seconds` if not yet submitted.
  - **Idempotency:** `exam_results` enforces a unique constraint on `attempt_id`, and submit uses a transactional state transition (`IN_PROGRESS` → `SUBMITTED`) so double-submission always yields exactly one result.
  - **One-Question-at-a-Time + Offline Queue:** Questions are fetched one at a time via authenticated API (never shipping the full paper or correct answers before review release). Answer selections are queued locally in memory/IndexedDB and flushed immediately with exponential retry so brief 3G/4G drops never lose a click, while showing a clear status badge (`Saved`, `Saving...`, `Offline — retrying`).
  - **Content Protection:** Disable context menu, text selection, copy, and print CSS (`@media print { display: none }`), render a faint diagonal SVG overlay watermark (`Name • Phone • StudentID`), and log `TAB_HIDDEN`, `WINDOW_BLUR`, and `FULLSCREEN_EXIT` into `exam_events` for human admin review—never auto-penalizing.

---

## ADR-007: Audited Post-Publication Answer Key Correction
- **Status:** Proposed — Needs Owner Confirmation
- **Decision:**
  - Published `exam_results` are locked (`is_locked = true`).
  - If an admin discovers a wrong answer key after publication, they submit a **Key Correction** with a mandatory reason. The system logs the change in `audit_logs`, increments `exam.key_version`, re-scores affected attempts in a background `pg-boss` job while archiving previous scores in `exam_result_revisions`, and optionally notifies affected students.

---

## ADR-008: Demo Data & Non-Invention Rule
- **Status:** Adopted (per Launch Plan)
- **Decision:**
  - Never invent official ETEA fees, real bank account numbers, real exam patterns, or official merit formulas.
  - Until the owner supplies real values, all seed/placeholder values must be prefixed or badged with `[DEMO PLACEHOLDER]` (e.g., `[DEMO] PKR 0 — Fee TBD`, `[DEMO] Placeholder Merit Formula v0.1 — Not Official`).
  - The Hero Page and Merit Calculator must include an explicit disclaimer: *"Buraq Academy is an independent preparation platform and is not affiliated with ETEA or any Government department."*
