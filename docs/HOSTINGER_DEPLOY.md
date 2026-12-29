# Deploying Buraq Academy to Hostinger Web Hosting (via GitHub)

This repository is pre-configured for **Hostinger Node.js Web Apps** deployed directly from GitHub (`https://github.com/moizahmad08/buraqacademy`).

---

## 1. Hostinger MySQL Database
Buraq Academy is configured for **MySQL** (`prisma/schema.prisma`), which works natively on Hostinger Unlimited Web Hosting (`localhost:3306`) with zero outbound firewall blocks.
1. Open **Hostinger hPanel → Databases → Management** and create a MySQL database + user.
2. Note the **Database Name**, **Username**, and **Password** (use letters/numbers only in the password to avoid URL-encoding issues).
3. Either import `prisma/migrations/20261229000000_init/migration.sql` via **phpMyAdmin**, or run `npm run db:deploy && npm run db:seed` via Hostinger SSH.

---

## 2. Connect GitHub in Hostinger hPanel
1. Log in to **Hostinger hPanel** → **Websites** → **Add Website** → **Node.js Web App** → **Import from GitHub**.
2. Select repository **`moizahmad08/buraqacademy`** and branch **`main`**.
3. Use these exact build & runtime settings:
   - **Framework Preset:** `Next.js`
   - **Node.js Version:** `22.x` (or `20.x` / `24.x` — `package.json` declares `node >= 20`)
   - **Root Directory:** `./`
   - **Install Command:** `npm ci` *(runs `prisma generate` automatically via `postinstall`)*
   - **Build Command:** `npm run build` *(runs `prisma generate && next build`)*
   - **Start Command:** `npm run start`

---

## 3. Environment Variables in Hostinger hPanel
Add the following variables in Hostinger's **Environment Variables** panel:

| Variable | Example / Description |
| :--- | :--- |
| `DATABASE_URL` | `mysql://DB_USER:DB_PASSWORD@localhost:3306/DB_NAME` |
| `BETTER_AUTH_SECRET` | Random 64-character hex secret |
| `BETTER_AUTH_URL` | `https://yourdomain.com` |
| `NEXT_PUBLIC_APP_URL` | `https://yourdomain.com` |
| `SEED_ADMIN_EMAIL` | `admin@buraqacademy.pk` |
| `SEED_ADMIN_PHONE` | `+923119428100` |
| `SEED_ADMIN_PASSWORD` | Strong production password |
| `XAI_API_KEY` | Your xAI Grok API key (for PDF / Word MCQ extraction) |
| `XAI_MODEL` | `grok-3-mini` |
| `CRON_SECRET` | Random secret string for `/api/cron/auto-submit` |
| `RESEND_API_KEY` | *(Optional)* Resend API key for approval & signup emails |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` | *(Recommended)* Private Cloudflare R2 bucket for receipts & PDF notes |

---

## 4. One-Time Database Migration & Seed
Once `DATABASE_URL` is ready, run these two commands once from Hostinger SSH/Terminal (or import `prisma/migrations/20261229000000_init/migration.sql` in phpMyAdmin):

```bash
npm run db:deploy
npm run db:seed
```

---

## 5. Enable Expired-Exam Auto-Submit via Hostinger Cron Jobs
Shared Node.js hosting does not run a separate `systemd` worker. Instead, add a **Hostinger Cron Job** (hPanel → **Advanced → Cron Jobs**, every **5 minutes** or **1 minute**):

```bash
curl -fsS "https://yourdomain.com/api/cron/auto-submit?secret=YOUR_CRON_SECRET" >/dev/null
```

This safely and idempotently auto-submits any timed-out exams so no student ever loses saved answers.
