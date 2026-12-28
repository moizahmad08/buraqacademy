# Buraq Academy — Build Progress

**Source Plan:** `Buraq Academy Launch Plan.pdf`  
**Current Status:** **Phases 0–7 Complete — Ready for VPS Deployment, Live DB/R2 Wiring & Pilot**

---

## Phase Overview

| Phase | Name | Status | Gate / Verification |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Discovery | **Done** | Backlog, DB diagram, brand kit, wireframes, risks & open questions |
| **Phase 1** | Foundation | **Done** | `tsc --noEmit` ✓, `eslint .` ✓, `vitest run` (12/12) ✓, `next build` ✓ |
| **Phase 2** | Payments & Approval | **Done** | `tsc --noEmit` ✓, `eslint .` ✓, `vitest run` (21/21) ✓, `next build` ✓ |
| **Phase 3** | Single-Account Protection | **Done** | `tsc --noEmit` ✓, `eslint .` ✓, `vitest run` (28/28) ✓, `next build` ✓ |
| **Phase 4** | Question Bank | **Done** | `tsc --noEmit` ✓, `eslint .` ✓, `vitest run` (35/35) ✓, `next build` ✓ |
| **Phase 5** | CBT Engine & Demo Test | **Done** | `tsc --noEmit` ✓, `eslint .` ✓, `vitest run` (42/42) ✓, `next build` ✓ |
| **Phase 6** | Portal Extras & Monitoring | **Done** | `tsc --noEmit` ✓, `eslint .` ✓, `vitest run` (45/45) ✓, `next build` ✓ |
| **Phase 7** | Launch Readiness | **Done** | `tsc --noEmit` ✓, `eslint .` (0 errors) ✓, `vitest run` (46/46) ✓, `next build` (37 routes) ✓ |

---

## Phase 7 Deliverables Completed
- **Production Security Headers:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS` in `next.config.ts`.
- **Expired-Exam Auto-Submit Worker:** `worker/auto-submit-worker.ts` (`npm run worker:start`) safely and idempotently auto-submits expired attempts 15 seconds after deadline.
- **300-Concurrent-Student Load Test:** `load-tests/cbt-300-users.k6.js` validating `p(95) < 1000ms` on autosave & question fetches plus idempotent double-submission.
- **VPS Deployment & Encrypted Off-Server Backups:** `deploy/nginx-buraq-academy.conf`, `deploy/buraq-web.service`, `deploy/buraq-worker.service`, `deploy/backup-postgres.sh`, and `deploy/restore-postgres.sh`.
- **Launch & Exam-Day Operations Runbook:** `docs/LAUNCH_RUNBOOK.md` covering VPS setup, Section 12 Acceptance Test matrix, rollback procedure, and internet/power outage SOP.

## Honest Pre-Production Checklist (External Infrastructure Needed)
1. Provision PostgreSQL 16+ VPS (`DATABASE_URL`), Cloudflare R2 private bucket (`R2_*`), and Resend email key (`RESEND_API_KEY`) in `.env`.
2. Run `npm run db:deploy` and `npm run db:seed`, then replace `[DEMO]` courses/fees, bank account details, demo exam specs, policies, and merit formula with the owner's final values.
3. Run the encrypted backup/restore drill (`deploy/backup-postgres.sh` & `deploy/restore-postgres.sh`), execute `k6 run load-tests/cbt-300-users.k6.js` against staging, and run a pilot test with a small group of real students before public launch.
