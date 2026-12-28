# Buraq Academy — Launch & Exam-Day Operations Runbook

## 1. VPS Deployment Checklist (Minimum 4 vCPU / 8 GB RAM / NVMe)
1. **Firewall (UFW):** Allow only `22/tcp` (SSH), `80/tcp`, and `443/tcp`. Keep PostgreSQL (`5432`) bound to `127.0.0.1` only.
2. **Environment:** Copy `.env.example` to `.env` on the server (never commit `.env`), set strong `BETTER_AUTH_SECRET`, `DATABASE_URL` (via PgBouncer transaction pooling), `RESEND_API_KEY`, and private Cloudflare `R2_*` credentials.
3. **Database Migration & Seed:**
   ```bash
   npm ci
   npx prisma generate
   npm run db:deploy
   npm run db:seed
   npm run build
   ```
4. **Services & Auto-Restart:** Install `deploy/buraq-web.service` and `deploy/buraq-worker.service` into `/etc/systemd/system/`, enable and start both (`systemctl enable --now buraq-web buraq-worker`).
5. **HTTPS & Nginx:** Copy `deploy/nginx-buraq-academy.conf` to `/etc/nginx/sites-available/buraq-academy`, update `YOUR_DOMAIN_HERE`, enable site, and provision TLS via `certbot --nginx`.
6. **Daily Encrypted Off-Server Backups:** Configure `deploy/backup-postgres.sh` in cron (`0 3 * * *`) and run a **restore drill** onto a staging DB using `deploy/restore-postgres.sh` before opening to paying students.

---

## 2. Section 12 Acceptance Tests Matrix

| # | Acceptance Criterion | Enforcement / Verification |
| :--- | :--- | :--- |
| 1 | Unapproved student cannot open any paid content | Server-side `requireActiveStudentPage()` & API checks (`tests/phase1-foundation.test.ts`) |
| 2 | A second login on the same account ends the first session | Transactional revocation in `createSingleDatabaseSession()` + DB partial unique index `sessions_one_active_per_user_idx` |
| 3 | Logging in on a new device ends the session on the old device | Any device allowed; old DB session token revoked immediately |
| 4 | Student cannot run an exam in two sessions at once | `activeSessionId` + 90s heartbeat lock in `/api/auth/login`, `/start`, `/question`, `/answer` + DB partial unique index `exam_attempts_one_in_progress_idx` |
| 5 | Internet loss during an exam returns all saved answers | Server-backed `attempt_answers` + client retry queue + reload fetches saved palette/selections |
| 6 | Double submission creates one result | Atomic conditional transition + unique `exam_results(attemptId)` + verified in `load-tests/cbt-300-users.k6.js` |
| 7 | Teacher or student opening the admin panel is refused | Server-side `canAccessAdminPanel()` (`tests/phase1-foundation.test.ts`) |
| 8 | Receipts are visible only to authorized staff | Private R2 bucket + `/api/admin/payments/receipts/[id]` restricted to Admin/Finance (`Cache-Control: private, no-store`) |
| 9 | 300 students can take a test at the same time (`p95 < 1s`) | Run `k6 run load-tests/cbt-300-users.k6.js` against staging VPS before launch |

---

## 3. Exam-Day Plan & SOP
- **Pilot First:** Run a pilot mock test with 10–20 real students on Android phones before any large scheduled mock exam.
- **Rollback Plan:**
  - If a published exam has a critical issue, Admin clicks **Revert to Draft (Rollback)** in `/admin/exams` immediately.
  - Database rollback uses the latest verified encrypted backup via `deploy/restore-postgres.sh`.
- **Live Monitoring Duty:** Keep an admin signed into `/admin/monitoring` and reachable on WhatsApp throughout every scheduled mock test to watch live attempt counts, heartbeats, and flagged events.
- **Internet or Power Outage SOP:**
  - All answers already saved remain safely on the server; the server timer continues running.
  - If the student's phone restarts or switches networks, they can log back in automatically after **90 seconds of inactivity**—or immediately if an admin clicks **Clear Exam Lock** in `/admin/students`.
  - If the student never returns before deadline, `worker/auto-submit-worker.ts` automatically submits and scores all saved answers 15 seconds after expiry.
