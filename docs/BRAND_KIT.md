# Buraq Academy — Brand Kit & Design System (Phase 0)

> **Status:** Concept Brand Kit for Owner Approval. Final official logo, exact custom hex overrides (if any), and contact details will be swapped in once provided by the owner.

---

## 1. Visual Identity & Tone
- **Personality:** Academic, authoritative, calm, trustworthy, and high-focus.
- **No Government Impersonation:** Clean academic branding that **never** mimics official ETEA or KP Government emblems, seals, or green government crests.
- **Exam-First Philosophy:** Rich navy/gold authority on the marketing Hero Page and dashboards; ultra-calm, low-glare neutral surfaces on the CBT Exam Screen to prevent eye fatigue during 90–120 minute tests.

---

## 2. Logo Concept
A vector concept mark has been created at `docs/assets/buraq-logo-concept.svg`:
- **Symbol:** A minimal geometric academic crest combining an open book base with an upward stylized wing/chevron (evoking *Buraq* — speed, clarity, upward progression) in Deep Navy (`#0B1F3A`) and Warm Gold (`#D4A017`).
- **Lockups to use:**
  1. **Primary Horizontal Lockup:** Emblem + `BURAQ ACADEMY` (wordmark) + subtle sublabel `ETEA Preparation`.
  2. **Compact Mobile Mark:** Emblem + `Buraq` (for 360px Android header bar).
  3. **Favicon / App Icon:** Square Deep Navy tile with Gold emblem.
- **Clear Space:** Minimum `8px` padding around the emblem; never stretch or place gold text directly on white backgrounds (fails contrast).

---

## 3. Color Palette & Design Tokens (WCAG AA/AAA Verified)

### Brand Colors
| Token | Hex | Usage | Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--brand-navy-950` | `#071529` | Footer, high-contrast dark surfaces | AAA on white (`17.9:1`) |
| `--brand-navy-900` | `#0B1F3A` | Primary brand color, hero background, primary buttons, top bar | AAA on white (`15.6:1`) |
| `--brand-navy-800` | `#132E52` | Hover states on navy buttons, active sidebar items | AAA on white (`13.2:1`) |
| `--brand-blue-600` | `#1D4ED8` | Restrained blue accent, links, active tabs, focus rings | AA on white (`6.7:1`) |
| `--brand-blue-100` | `#DBEAFE` | Soft info badges, selected answer option tint | Paired with `#1E3A8A` text |
| `--brand-gold-500` | `#D4A017` | Warm gold highlight, CTA accents on dark navy, badges, icons | AA on `#0B1F3A` (`7.3:1`) |
| `--brand-gold-600` | `#A16207` | Gold text/borders on light backgrounds (darkened for readability) | AA on white (`4.9:1`) |
| `--brand-gold-50` | `#FEFCE8` | Subtle highlight banners, "Marked for Review" soft background | Paired with `#854D0E` text |

### Neutral Surfaces (Calm & Distraction-Free)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-page` | `#F8FAFC` | App background (soft cool slate, avoids harsh pure-white glare) |
| `--bg-surface` | `#FFFFFF` | Cards, exam question container, modals |
| `--bg-subtle` | `#F1F5F9` | Secondary panels, table headers, input backgrounds |
| `--border-default` | `#E2E8F0` | Card & input borders |
| `--text-primary` | `#0F172A` | Primary body text & exam questions (`17.4:1` on white) |
| `--text-secondary` | `#475569` | Metadata, helper text, subtitles (`7.5:1` on white) |

### Semantic & CBT Question Palette States
| State | Surface | Border / Accent | Text | Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Success / Answered** | `#ECFDF5` | `#059669` | `#065F46` | Approved payment, saved answer, answered palette pill |
| **Warning / Marked for Review** | `#FFFBEB` | `#D97706` | `#92400E` | Pending approval, timer `< 5 min`, marked-for-review pill |
| **Danger / Critical** | `#FEF2F2` | `#DC2626` | `#991B1B` | Rejected payment, timer `< 1 min`, offline error, suspend |
| **Neutral / Unanswered** | `#F1F5F9` | `#CBD5E1` | `#475569` | Unanswered question pill |
| **Current Question** | `#1D4ED8` | `#0B1F3A` | `#FFFFFF` | Currently active question in CBT palette |

---

## 4. Typography (English LTR + Urdu & Arabic RTL)

| Role | Font Family | Weights | Sizing & Line Height |
| :--- | :--- | :--- | :--- |
| **Display / Headings (EN)** | `Plus Jakarta Sans` (fallback: `Inter`, system-ui) | 600, 700 | H1: `28–40px` (`1.2`), H2: `22–28px` (`1.25`), H3: `18–20px` (`1.3`) |
| **UI & Exam Body (EN)** | `Inter` (fallback: system-ui) | 400, 500, 600 | Body: `16px` (`1.6`), Exam Stem: `17–18px` (`1.65`), Small: `14px` |
| **Timer & Numeric Data** | `JetBrains Mono` / `tabular-nums` | 600, 700 | Always use `font-variant-numeric: tabular-nums` so countdown timers never jitter |
| **Urdu Content (`dir="rtl"`, `lang="ur"`)** | `Noto Nastaliq Urdu` (or `Jameel Noori Nastaleeq` / `Noto Naskh Arabic` fallback for crisp Android speed) | 400, 700 | Base `19–20px`, generous line-height `2.2` to prevent Nastaliq diacritic/ligature clipping |
| **Arabic Content (`dir="rtl"`, `lang="ar"`)** | `Noto Naskh Arabic` / `Amiri` | 400, 700 | Base `19–20px`, line-height `2.0` |

**RTL Rendering Rules:**
- App chrome (navbar, timer, question palette, buttons) remains **English LTR**.
- Any question stem, option, or explanation flagged `RTL` (or detected as Urdu/Arabic) renders inside an explicit `dir="rtl"` container with right-aligned text, RTL option badge placement, and increased line height so lines never collide on Android screens.

---

## 5. Layout, Spacing, Touch Targets & Accessibility
- **Mobile-First Breakpoints:** Designed cleanly at `360px` (standard Android phone) first, scaling up through `640px` (`sm`), `768px` (`md`), `1024px` (`lg`), and `1280px` (`xl`).
- **Tap Targets:** Minimum `48×48px` for all exam answer options, Previous/Next buttons, and mobile navigation actions.
- **Border Radius:** `8px` inputs/buttons, `12px` cards, `9999px` status badges.
- **Focus & Keyboard:** Visible `2px` `#1D4ED8` focus ring (`outline-offset: 2px`) on every interactive element. Full keyboard support on desktop CBT (`1`–`4` / `A`–`D` select option, `M` mark for review, `ArrowLeft`/`ArrowRight` navigate).

---

## 6. Standard UI States (Required Everywhere)
1. **Loading:** Skeleton shimmer matching the card/table layout (never a blank white flash); buttons show inline spinner + disabled state to prevent double-clicks.
2. **Empty:** Calm icon + 1-line explanation + clear primary CTA (e.g., *"No tests scheduled yet — try a daily practice quiz"*).
3. **Error:** Non-technical, actionable alert banner with a Retry button (e.g., *"Connection lost while saving. Your answer is queued and will retry automatically."*).
4. **Success:** Crisp confirmation toast or inline card with next step (e.g., *"Receipt uploaded! Admin approval usually takes X hours. You will receive an email once approved."*).
