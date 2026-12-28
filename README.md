# Buraq Academy — ETEA Teaching-Job CBT Preparation Platform

Independent computer-based test (CBT) preparation platform built for KP ETEA teaching-job aspirants (PST, CT, and SST cadres).

> **Disclaimer:** Buraq Academy is an independent educational preparation platform and is not officially affiliated with ETEA or any Government department.

---

## Key Features
- **Public Hero Page & 5-Theme System:** Royal Navy, Emerald Scholar, Oxford Crimson, Obsidian Dark, and Aurora Violet themes with ReactBits animations, 3D interactive CBT preview, Magic Bento grid, and self-hosted **Noto Nastaliq Urdu** RTL typography.
- **Free 10-MCQ Sample CBT (`/demo-test`):** No login required, running on the exact same distraction-free CBT interface with English, Urdu RTL, and Arabic RTL questions.
- **Manual Payment & Admin Approval Queue:** Student signup (`PENDING_PAYMENT`) → private receipt upload (`JPG/PNG/WebP/PDF`, magic-byte verified, stored privately in Cloudflare R2 or non-public local storage) → Admin split-view Approve / Reject (with reason) / Admin Waiver → sequential official receipt numbering (`BA-YYYY-00001`) + audit logs.
- **One Account, One Person Protection:** Single active PostgreSQL-backed session across any device (new login revokes older session; second login blocked during an active exam with 90-second inactivity unlock or Admin Clear Exam Lock) + Suspicious Accounts monitor.
- **Question Bank & Grok AI Document Import:** Full MCQ editor with live Urdu/Arabic RTL preview, `DRAFT → IN_REVIEW → APPROVED` workflow, and xAI Grok AI extraction from **PDF, Word (`.docx`), and CSV** files.
- **CBT Engine & Content Protection:** Server-controlled timer (`min(start + duration, close)`), per-attempt question/option randomization, one question at a time, sequence-guarded autosave with offline retry queue, idempotent double-submit protection, faint traceable watermark, copy/print blocking, non-penalizing event logs, audited post-publication answer-key corrections, and an expired-exam auto-submit worker.
- **Student Portal & Admin Tools:** Progress charts, subject-wise weak-area feedback, versioned Merit Calculator, course-gated PDF Notes / Recorded Lectures / Live Class Links, Live Exam Monitoring, and Immutable Audit Logs.

## Tech Stack
- **App:** Next.js 15 (App Router), TypeScript (strict), Tailwind CSS v4
- **Database & Auth:** PostgreSQL 16+, Prisma ORM, Better Auth (database sessions), Zod
- **Storage & AI:** Cloudflare R2 (private signed URLs), xAI Grok API (`unpdf` + DOCX XML extractor)
- **Testing & Ops:** Vitest (48 unit tests), k6 (300-concurrent-user CBT load test), Nginx + `systemd` + AES-256 encrypted off-server PostgreSQL backups

## Local Quick Start
```bash
cp .env.example .env
# Fill DATABASE_URL, BETTER_AUTH_SECRET, and optional XAI_API_KEY / R2_* in .env
npm ci
npx prisma generate
npm run db:deploy
npm run db:seed
npm run dev
```

- **Hostinger Web Hosting (GitHub Deploy):** See `docs/HOSTINGER_DEPLOY.md`
- **VPS Deployment & Exam-Day Runbook:** See `docs/LAUNCH_RUNBOOK.md`
