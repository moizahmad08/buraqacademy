# Buraq Academy — Phase 0 Wireframes

Low-fidelity structural wireframes covering all **5 required screens** from Section 9 of `Buraq Academy Launch Plan.pdf`, designed mobile-first (`360px` Android) and desktop-ready (`1280px`).

> All fees, exam counts, bank numbers, and merit formulas shown below are labelled `[DEMO]` placeholders until provided by the owner.

---

## Wireframe 1: Hero Page (Public Landing)

### Desktop (`1280px`)
```text
+---------------------------------------------------------------------------------+
| [Logo] BURAQ ACADEMY    Courses | How It Works | Free Demo | Contact  [Login] [Sign Up] |
+---------------------------------------------------------------------------------+
| (Deep Navy #0B1F3A Background, Warm Gold Accents)                               |
|                                                                                 |
|  Structured CBT Preparation for                +-----------------------------+  |
|  ETEA Teaching-Job Aspirants                   |  [Live Preview Card]        |  |
|                                                |  Real Timed CBT Experience  |  |
|  Timed mock exams, Urdu & Arabic support,      |  Timer: 14:52  [Saved ✓]    |  |
|  subject feedback, and merit tracking.         |  Q4/10 • Palette Preview    |  |
|                                                +-----------------------------+  |
|  [ Sign Up Now (Gold CTA) ]  [ Try Free Demo Test (Outline) ]                   |
|  *Independent academy — not affiliated with ETEA or any Government body.*       |
+---------------------------------------------------------------------------------+
| FEATURED COURSES & TEST SERIES ([DEMO] placeholders until owner confirms fees)  |
| +--------------------+  +--------------------+  +--------------------+          |
| | [DEMO] PST Series  |  | [DEMO] CT Series   |  | [DEMO] SST General |          |
| | PKR [TBD]          |  | PKR [TBD]          |  | PKR [TBD]          |          |
| | [Enroll / Details] |  | [Enroll / Details] |  | [Enroll / Details] |          |
| +--------------------+  +--------------------+  +--------------------+          |
+---------------------------------------------------------------------------------+
| HOW IT WORKS IN 3 SIMPLE STEPS                                                  |
|  (1) Sign Up  -------->  (2) Pay & Upload Receipt  -------->  (3) Start CBTs    |
+---------------------------------------------------------------------------------+
| FREE RESOURCES  |  FACULTY PROFILES  |  SUCCESS STORIES (with student consent)  |
+---------------------------------------------------------------------------------+
| ANNOUNCEMENTS BAR  |  CONTACT & WHATSAPP BUTTON (Floating/Inline)               |
+---------------------------------------------------------------------------------+
| FOOTER (Navy #071529): Disclaimer | Privacy Policy | Terms | Refund Policy      |
+---------------------------------------------------------------------------------+
```

### Mobile (`360px` Android)
```text
+------------------------------+
| [Logo] Buraq  [Login] [Menu] |
+------------------------------+
|  ETEA Teaching-Job CBT Prep  |
|  Timed mocks, RTL support,   |
|  and clear progress tracking.|
|                              |
|  [     Sign Up Now      ]    |  <- Full-width 48px tap target
|  [  Try Free Demo Test  ]    |  <- Full-width 48px tap target
|  *Not affiliated with ETEA*  |
+------------------------------+
|  Featured Courses (1-col)    |
|  How It Works (3 stacked)    |
|  Free Resources / Faculty    |
|  WhatsApp Support Card       |
|  Footer & Policy Links       |
+------------------------------+
```

---

## Wireframe 2: Signup, Manual Payment & Receipt Upload Flow

### Step 1: Create Account (`PENDING_PAYMENT`)
```text
+------------------------------------------+
|  [Logo] Buraq Academy      Step 1 of 3   |
|------------------------------------------|
|  Create Your Student Account             |
|                                          |
|  Full Name                               |
|  [ e.g., Ahmad Khan                   ]  |
|                                          |
|  Mobile Number (Unique Login ID)         |
|  [ +92 | 300 1234567                  ]  |
|  *Used to log in. Duplicates blocked.*   |
|                                          |
|  Email Address                           |
|  [ ahmad@example.com                  ]  |
|                                          |
|  Password (min 8 chars)                  |
|  [ ••••••••••••              (Show)   ]  |
|                                          |
|  Select Course / Plan                    |
|  [ [DEMO] ETEA Teaching Test Series v ]  |
|                                          |
|  [     Continue to Payment Info     ]    |
|  Already registered? Log in              |
+------------------------------------------+
```

### Step 2: Charges & Receipt Upload (`PENDING_PAYMENT` → `PENDING_APPROVAL`)
```text
+------------------------------------------+
|  Account Status: [PENDING PAYMENT]       |
|  Step 2 of 3 — Pay & Upload Receipt      |
|------------------------------------------|
|  Course: [DEMO] ETEA Teaching Series     |
|  Fee:    [DEMO] PKR [TBD]                |
|                                          |
|  +------------------------------------+  |
|  | PAYMENT INSTRUCTIONS ([DEMO])      |  |
|  | Bank / Wallet: [Owner to provide]  |  |
|  | Account Title: [Owner to provide]  |  |
|  | Account No.:   [0000-000000] [Copy]|  |
|  +------------------------------------+  |
|                                          |
|  Transaction Reference (Optional)        |
|  [ e.g., TID-9482710                  ]  |
|                                          |
|  Upload Receipt (Photo or PDF, <=10MB)   |
|  +------------------------------------+  |
|  |  [Camera / Choose File]            |  |
|  |  Stored privately for admin review |  |
|  +------------------------------------+  |
|                                          |
|  [      Submit Receipt for Review     ]  |
+------------------------------------------+
```

### Step 3: Gate States (Shown when logging in before approval)
- **Pending Approval:** Status badge `PENDING APPROVAL`, uploaded timestamp, message *"Our team is verifying your receipt. You will receive an email & in-app notice as soon as your portal unlocks."* + WhatsApp support link.
- **Rejected:** Red alert card showing exact **Admin Rejection Reason** + direct **"Upload Corrected Receipt"** form.

---

## Wireframe 3: Student Dashboard & Portal (Active Only)

### Desktop (`1280px`) — Collapses to Bottom Nav + Drawer on Mobile
```text
+-------------------+-------------------------------------------------------------+
| [Logo] Buraq      | Welcome back, Ahmad (BQ-2026-0042)   [Bell (2)] [Profile]  |
|                   |-------------------------------------------------------------|
| > Dashboard       | [!] Reminder: Weekly Mock #4 opens Tomorrow at 8:00 PM      |
|   Tests & CBTs    |                                                             |
|   My Results      | +--------------------+ +--------------------+ +-----------+ |
|   Notes & Videos  | | Enrolled Course    | | Practice Streak    | | Avg Score | |
|   Merit Calc      | | [DEMO] PST Series  | | 5 Days Active      | | 74.5%     | |
|   Payments        | | Status: ACTIVE     | | Take Daily Quiz -> | | +6% trend | |
|   Notices         | +--------------------+ +--------------------+ +-----------+ |
|                   |                                                             |
| [Logout]          | UPCOMING & AVAILABLE TESTS          LATEST RESULTS          |
|                   | +-------------------------------+  +----------------------+ |
|                   | | Full-Length Mock #3           |  | Weekly Test #2       | |
|                   | | 100 Qs • 90 min • Opens Now   |  | 78.00 / 100 (78%)    | |
|                   | | [ Start CBT Exam ]            |  | Weak: Pedagogy (55%) | |
|                   | +-------------------------------+  | [ Review Answers ]   | |
|                   | | Daily Practice Quiz #12       |  +----------------------+ |
|                   | | 20 Qs • 15 min • [ Start ]    |                           |
|                   | +-------------------------------+  SCORE TREND (Recharts)   |
|                   |                                    [ Line Chart: 62->78% ]  |
|                   | RECENT NOTICES                     SUBJECT FEEDBACK         |
|                   | • Schedule updated for Friday...   • Focus on: Pedagogy,    |
|                   |                                      Urdu Grammar           |
+-------------------+-------------------------------------------------------------+
```

**Student Portal Sub-Pages Included:**
- **Tests & CBTs:** Filtered tabs (`Daily Quizzes`, `Weekly Tests`, `Mock Exams`, `Full-Length CBTs`).
- **Merit Calculator:** Input fields driven by `merit_formula_versions`, prominently displaying **Formula Version, Source, Effective Date, and Disclaimer** (`[DEMO]` until official formula supplied).
- **Notes, Recordings & Live Links:** Course-gated list; PDFs open via private short-lived signed links.
- **Payments & Receipts:** Payment history table with printable/downloadable official receipt number (`BA-2026-0001`).

---

## Wireframe 4: CBT Exam Screen (Real & Free Demo Test)

> **Distraction-Free Mode:** No sidebar, no marketing nav, no copy/select/right-click/print. Subtle diagonal watermark (`Ahmad Khan • +92300... • BQ-2026-0042`) overlays the question canvas at low opacity (`~5–7%`).

### Desktop (`1280px`)
```text
+---------------------------------------------------------------------------------+
| [Mock Exam #3]  Sec: Urdu/Islamiat   [Saved ✓ 2s ago]   Timer: 01:12:45  [Submit]|
+---------------------------------------------------+-----------------------------+
|  Question 14 of 100   [Mark for Review ★]         |  QUESTION PALETTE           |
|---------------------------------------------------|  [■] Answered (11)          |
|  (Faint diagonal watermark: Name • Phone • ID)    |  [■] Marked (2)             |
|                                                   |  [□] Unanswered (87)        |
|  [Example RTL Question Container — dir="rtl"]     |                             |
|                        اردو قواعد کے مطابق اسم    |  [ 1][ 2][ 3][ 4][ 5]       |
|                        معرفہ کی کون سی قسم ہے؟    |  [ 6][ 7][ 8][ 9][10]       |
|                                                   |  [11][12][13][*14][15]      |
|  +---------------------------------------------+  |  [16][17][18][19][20] ...   |
|  | (A)  (RTL option text aligned right)        |  |                             |
|  +---------------------------------------------+  |  Legend:                    |
|  +---------------------------------------------+  |  Green=Answered             |
|  | (B)  (Selected — Blue #DBEAFE highlight)  ✓ |  |  Amber=Marked for Review    |
|  +---------------------------------------------+  |  Blue=Current               |
|  +---------------------------------------------+  |                             |
|  | (C)  (RTL option text aligned right)        |  |  Connection: Online ●       |
|  +---------------------------------------------+  |  (One question loaded at    |
|  +---------------------------------------------+  |   a time from server)       |
|  | (D)  (RTL option text aligned right)        |  |                             |
|  +---------------------------------------------+  +-----------------------------+
|                                                                                 |
|  [ <- Previous ]   [ Clear Selection ]   [ Mark & Next ]       [ Next -> ]      |
+---------------------------------------------------------------------------------+
```

### Mobile (`360px` Android)
```text
+------------------------------+
| Mock #3  [Saved ✓]  01:12:45 |  <- Sticky top bar (timer always visible)
+------------------------------+
| Q 14 / 100  [★ Review] [Grid]|  <- [Grid] opens bottom-sheet Question Palette
|------------------------------|
| (Faint student watermark)    |
|                              |
| Question stem text (17-20px  |
| LTR or RTL auto-formatted)   |
|                              |
| +--------------------------+ |  <- Large 52px+ tap targets
| | (A) Option A             | |
| +--------------------------+ |
| | (B) Option B          ✓  | |
| +--------------------------+ |
| | (C) Option C             | |
| +--------------------------+ |
| | (D) Option D             | |
| +--------------------------+ |
+------------------------------+
| [ Prev ]  [ Next ]  [Submit] |  <- Sticky bottom action bar
+------------------------------+
```

**Submit Confirmation Modal:** Shows counts of *Answered*, *Marked for Review*, and *Unanswered* questions before final confirm. Auto-submits safely when server timer reaches `00:00`.

---

## Wireframe 5: Admin Dashboard & Key Queues

### Desktop (`1280px`)
```text
+-------------------+-------------------------------------------------------------+
| [Logo] Admin      | Admin Overview                         [System: Healthy ●]  |
|                   |-------------------------------------------------------------|
| > Dashboard       | +--------------+ +--------------+ +--------------+ +------+ |
|   Payments (12)   | | Pending      | | Live Exam    | | Suspicious   | |Active| |
|   Students        | | Approvals:12 | | Attempts: 48 | | Accounts: 3  | | 412  | |
|   Question Bank   | +--------------+ +--------------+ +--------------+ +------+ |
|   Exams & Grading |                                                             |
|   Live Monitor    | PAYMENT APPROVAL QUEUE (Split-View Detail)                  |
|   Suspicious (3)  | +--------------------------+ +----------------------------+ |
|   Resources/CMS   | | Pending List             | | Selected: Ahmad Khan       | |
|   Audit Logs      | | > Ahmad Khan  2m ago     | | Phone: +923001234567       | |
|                   | |   Sana Bibi   9m ago     | | Course: [DEMO] PST Series  | |
|                   | |   Bilal Shah  18m ago    | | Ref: TID-9482710           | |
|                   | |                          | |                            | |
|                   | |                          | | [ Private Receipt Viewer ] | |
|                   | |                          | | (Zoom / Open PDF signed    | |
|                   | |                          | |  short-lived R2 link)      | |
|                   | |                          | |                            | |
|                   | |                          | | Reason (if reject/waive):  | |
|                   | |                          | | [ ______________________ ] | |
|                   | |                          | | [Approve] [Reject] [Waive] | |
|                   | +--------------------------+ +----------------------------+ |
+-------------------+-------------------------------------------------------------+
```

**Key Secondary Admin Screens:**
- **Live Monitor:** Real-time list of active CBT attempts (`student`, `exam`, `answered count`, `last heartbeat`, `tab switches / fullscreen exits`), plus **"Clear Exam Lock"** and **"Revert Exam to Draft"** emergency controls.
- **Suspicious Accounts:** Lists accounts flagged for rapid session switches, conflicting exam logins, or anomalous locations, with 1-click **View Login Logs**, **End Sessions**, **Reset Temp Password**, or **Suspend Account** (all written to `audit_logs`).
- **Question Bank & Exam Builder:** Urdu/Arabic RTL live preview toggle, `DRAFT → IN_REVIEW → APPROVED` filter, CSV/XLSX bulk import validator, and audited post-publication Answer Key Correction modal.
