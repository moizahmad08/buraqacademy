# Buraq Academy — Database Diagram & Schema Specification

**Database:** PostgreSQL 16+ (managed via Prisma migrations)  
**Auth Integration:** Better Auth (database-backed sessions; `accounts` and `verifications` tables included alongside `users` and `sessions`)  
**Job Queue:** `pg-boss` (isolated in its own `pgboss` PostgreSQL schema)

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o| students : "has profile"
    users ||--o{ sessions : "holds"
    users ||--o{ login_logs : "generates"
    users ||--o{ audit_logs : "performs"
    users ||--o{ notifications : "receives"

    students ||--o{ enrollments : "enrolls in"
    courses ||--o{ enrollments : "has"
    enrollments ||--o{ payments : "requires"
    payments ||--o{ payment_receipts : "has uploads"
    payments ||--o| receipts : "generates official"

    subjects ||--o{ topics : "contains"
    subjects ||--o{ questions : "categorizes"
    topics ||--o{ questions : "refines"
    questions ||--|{ question_options : "has choices"

    courses ||--o{ exams : "offers"
    exams ||--o{ exam_sections : "organizes"
    exams ||--|{ exam_questions : "includes"
    questions ||--o{ exam_questions : "used in"

    exams ||--o{ exam_attempts : "taken via"
    students ||--o{ exam_attempts : "takes"
    sessions ||--o| exam_attempts : "locks active"
    exam_attempts ||--o{ attempt_answers : "records"
    exam_attempts ||--o{ exam_events : "logs"
    exam_attempts ||--o| exam_results : "scored into"
    exam_results ||--o{ exam_result_revisions : "tracks corrections"

    courses ||--o{ resources : "provides"
    courses ||--o{ announcements : "targets"
```

---

## 2. Core Tables Specification

### A. Identity, Sessions & Security

#### `users`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `full_name` | `text` | Not null |
| `phone_e164` | `varchar(20)` | **UNIQUE**, Not null (normalized `+92...`; primary login identifier) |
| `email` | `varchar(255)` | **UNIQUE**, Not null (lowercased) |
| `email_verified` | `boolean` | Default `false` |
| `role` | `enum` | `ADMIN`, `STUDENT` (extensible for `FINANCE`, `TEACHER`) |
| `account_status` | `enum` | `PENDING_PAYMENT`, `PENDING_APPROVAL`, `ACTIVE`, `REJECTED`, `SUSPENDED` |
| `must_change_password` | `boolean` | Default `false` (set `true` on admin temp password reset) |
| `is_suspicious` | `boolean` | Default `false` (indexed for Admin Suspicious Accounts queue) |
| `suspicious_reason` | `text` | Nullable summary of latest flag |
| `created_at` / `updated_at` | `timestamptz` | Not null |

*(Better Auth also manages `accounts` for password hashes and `verifications` for reset tokens.)*

#### `sessions`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `user_id` | `uuid` | FK -> `users.id` (Indexed) |
| `token_hash` | `text` | **UNIQUE**, Not null (server-side secure token) |
| `device_type` | `varchar(32)` | `MOBILE`, `TABLET`, `DESKTOP`, `UNKNOWN` |
| `user_agent` | `text` | Nullable |
| `ip_address` | `inet` | Nullable |
| `revoked_at` | `timestamptz` | Nullable; set immediately on newer login or admin termination |
| `revoked_reason` | `varchar(64)` | e.g., `NEW_LOGIN`, `ADMIN_END_SESSION`, `USER_LOGOUT` |
| `expires_at` | `timestamptz` | Not null |
| `created_at` | `timestamptz` | Not null |

- **Index:** Partial unique index `(user_id) WHERE revoked_at IS NULL` enforces **strictly one active session per user** at the database level!

#### `login_logs`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `user_id` | `uuid` | FK -> `users.id` (Nullable for unknown identifier attempts) |
| `identifier_used` | `varchar(255)` | Phone or email submitted |
| `outcome` | `enum` | `SUCCESS`, `INVALID_CREDENTIALS`, `BLOCKED_ACTIVE_EXAM`, `BLOCKED_SUSPENDED`, `RATE_LIMITED` |
| `device_type` | `varchar(32)` | Parsed from User-Agent |
| `user_agent` | `text` | Raw User-Agent |
| `ip_address` | `inet` | Client IP (via trusted Nginx `X-Forwarded-For`) |
| `approx_location` | `varchar(128)` | Optional city/region from GeoIP |
| `flagged_anomaly` | `boolean` | Default `false` |
| `created_at` | `timestamptz` | Indexed `(user_id, created_at DESC)` |

#### `audit_logs` (Append-only)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `actor_user_id` | `uuid` | FK -> `users.id` (Nullable for system/worker jobs) |
| `action` | `varchar(100)` | e.g., `PAYMENT_APPROVED`, `PAYMENT_REJECTED`, `WAIVER_GRANTED`, `USER_SUSPENDED`, `EXAM_KEY_CORRECTED`, `EXAM_LOCK_CLEARED` |
| `entity_type` | `varchar(64)` | e.g., `payment`, `user`, `exam`, `question` |
| `entity_id` | `uuid` | Target record ID |
| `reason` | `text` | Mandatory for rejections, waivers, suspensions, key edits |
| `metadata_json` | `jsonb` | Before/after snapshot (never store passwords/secrets) |
| `ip_address` | `inet` | Nullable |
| `created_at` | `timestamptz` | Indexed `(entity_type, entity_id)` and `(created_at DESC)` |

---

### B. Students, Courses, Enrollments & Manual Payments

#### `students`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `user_id` | `uuid` | **UNIQUE** FK -> `users.id` |
| `student_code` | `varchar(24)` | **UNIQUE** human-readable ID (e.g., `BQ-2026-0001`, used in exam watermark) |
| `district` | `varchar(100)` | Nullable (optional profile info) |
| `target_cadre` | `varchar(100)` | Nullable (e.g., PST, CT, SST — optional) |
| `current_streak_days` | `int` | Default `0` |
| `last_practice_date` | `date` | Nullable |
| `created_at` / `updated_at` | `timestamptz` | Not null |

#### `courses`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `slug` | `varchar(120)` | **UNIQUE** |
| `title` | `text` | Not null |
| `description` | `text` | Not null |
| `fee_pkr` | `int` | Whole PKR amount (`0` or clearly marked demo until owner confirms) |
| `is_demo_placeholder` | `boolean` | Default `false` |
| `duration_label` | `varchar(64)` | e.g., `"3 Months"` / `"[DEMO] Duration TBD"` |
| `is_featured` | `boolean` | Default `false` |
| `is_published` | `boolean` | Default `false` |
| `sort_order` | `int` | Default `0` |
| `created_at` / `updated_at` | `timestamptz` | Not null |

#### `enrollments`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `student_id` | `uuid` | FK -> `students.id` |
| `course_id` | `uuid` | FK -> `courses.id` |
| `status` | `enum` | `PENDING_PAYMENT`, `PENDING_APPROVAL`, `ACTIVE`, `REJECTED`, `WAIVED`, `EXPIRED` |
| `activated_at` | `timestamptz` | Nullable |
| `expires_at` | `timestamptz` | Nullable (null = batch/indefinite access) |
| `waiver_reason` | `text` | Nullable (mandatory if `status = WAIVED`) |
| `created_at` / `updated_at` | `timestamptz` | Unique `(student_id, course_id)` |

#### `payments`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `enrollment_id` | `uuid` | FK -> `enrollments.id` |
| `student_id` | `uuid` | FK -> `students.id` (Indexed) |
| `amount_pkr` | `int` | Expected fee at time of submission |
| `transaction_ref` | `varchar(120)` | Optional student-entered bank/wallet ref |
| `status` | `enum` | `PENDING_UPLOAD`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `WAIVED` |
| `reviewed_by_user_id` | `uuid` | FK -> `users.id` (Nullable) |
| `reviewed_at` | `timestamptz` | Nullable |
| `decision_reason` | `text` | Mandatory on rejection or waiver |
| `created_at` / `updated_at` | `timestamptz` | Indexed `(status, created_at ASC)` for FIFO Admin queue |

#### `payment_receipts` (Uploaded proof files — strictly private)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `payment_id` | `uuid` | FK -> `payments.id` |
| `r2_object_key` | `text` | Private Cloudflare R2 key (never publicly accessible) |
| `original_filename` | `text` | Sanitized original filename |
| `mime_type` | `varchar(64)` | Validated via magic bytes (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`) |
| `file_size_bytes` | `int` | Max 10 MB |
| `uploaded_at` | `timestamptz` | Not null (supports multiple uploads after rejection) |

#### `receipts` (Official academy-issued receipts upon approval)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `payment_id` | `uuid` | **UNIQUE** FK -> `payments.id` |
| `receipt_number` | `varchar(40)` | **UNIQUE** sequential number (e.g., `BA-2026-00001`) |
| `student_name_snapshot` | `text` | Immutable snapshot at issuance |
| `course_title_snapshot` | `text` | Immutable snapshot at issuance |
| `amount_pkr` | `int` | Paid/approved amount |
| `issued_by_user_id` | `uuid` | FK -> `users.id` |
| `issued_at` | `timestamptz` | Not null |

---

### C. Question Bank (with Urdu & Arabic RTL Support)

#### `subjects` & `topics`
- `subjects`: `id`, `name`, `code` (unique), `default_direction` (`LTR` | `RTL`), `sort_order`, `created_at`
- `topics`: `id`, `subject_id` (FK -> `subjects.id`), `name`, `sort_order`, `created_at`

#### `questions`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `subject_id` | `uuid` | FK -> `subjects.id` |
| `topic_id` | `uuid` | FK -> `topics.id` (Nullable) |
| `stem_text` | `text` | Not null (UTF-8 supporting English, Urdu, Arabic) |
| `text_direction` | `enum` | `LTR`, `RTL`, `AUTO` |
| `language_code` | `varchar(8)` | `en`, `ur`, `ar`, `mixed` |
| `explanation` | `text` | Nullable; shown only after exam review release |
| `source_reference` | `text` | Nullable (e.g., book/edition/past paper citation) |
| `difficulty` | `enum` | `EASY`, `MEDIUM`, `HARD` |
| `review_status` | `enum` | `DRAFT`, `IN_REVIEW`, `APPROVED`, `ARCHIVED` |
| `created_by_user_id` | `uuid` | FK -> `users.id` |
| `approved_by_user_id` | `uuid` | FK -> `users.id` (Nullable) |
| `approved_at` | `timestamptz` | Nullable |
| `created_at` / `updated_at` | `timestamptz` | Indexed `(subject_id, review_status)` |

#### `question_options`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `question_id` | `uuid` | FK -> `questions.id` (ON DELETE CASCADE) |
| `option_label` | `varchar(4)` | `A`, `B`, `C`, `D` (re-labelled dynamically when shuffled per attempt) |
| `option_text` | `text` | Not null |
| `is_correct` | `boolean` | **NEVER returned to browser during active attempt** |
| `sort_order` | `int` | Not null |

---

### D. CBT Engine, Attempts, Autosave, Events & Results

#### `exams`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `course_id` | `uuid` | FK -> `courses.id` (Nullable for public Demo CBT) |
| `title` | `text` | Not null |
| `exam_type` | `enum` | `DEMO`, `DAILY_QUIZ`, `WEEKLY_TEST`, `MOCK_EXAM`, `FULL_CBT` |
| `status` | `enum` | `DRAFT`, `PUBLISHED`, `CLOSED`, `ARCHIVED` (Admin can revert to `DRAFT` per rollback plan) |
| `duration_seconds` | `int` | Not null |
| `opens_at` | `timestamptz` | Nullable (null = open immediately when published) |
| `closes_at` | `timestamptz` | Nullable (deadline = `min(start + duration, closes_at)`) |
| `max_attempts` | `int` | Default `1` |
| `default_marks_per_question` | `numeric(6,2)` | Default `1.00` |
| `negative_marks_per_wrong` | `numeric(6,2)` | Default `0.00` |
| `floor_at_zero` | `boolean` | Default `true` |
| `shuffle_questions` | `boolean` | Default `true` |
| `shuffle_options` | `boolean` | Default `true` |
| `results_published_at` | `timestamptz` | Nullable; answers & review stay hidden until set |
| `review_released` | `boolean` | Default `false` |
| `key_version` | `int` | Default `1` (incremented on audited answer-key correction) |
| `created_by_user_id` | `uuid` | FK -> `users.id` |
| `created_at` / `updated_at` | `timestamptz` | Not null |

#### `exam_sections` & `exam_questions`
- `exam_sections`: `id`, `exam_id` (FK), `title`, `subject_id` (nullable), `sort_order`
- `exam_questions`: `id`, `exam_id` (FK), `section_id` (nullable FK), `question_id` (FK -> must be `APPROVED`), `marks_override` (`numeric(6,2)` nullable), `negative_marks_override` (`numeric(6,2)` nullable), `sort_order`. Unique `(exam_id, question_id)`.

#### `exam_attempts`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `exam_id` | `uuid` | FK -> `exams.id` |
| `student_id` | `uuid` | FK -> `students.id` (Indexed) |
| `attempt_number` | `int` | Unique `(exam_id, student_id, attempt_number)` |
| `status` | `enum` | `IN_PROGRESS`, `SUBMITTED`, `AUTO_SUBMITTED`, `INVALIDATED` |
| `active_session_id` | `uuid` | FK -> `sessions.id` (Nullable; prevents simultaneous attempts) |
| `last_heartbeat_at` | `timestamptz` | Updated every 15s during exam for lock/recovery |
| `started_at` | `timestamptz` | Server timestamp |
| `deadline_at` | `timestamptz` | Server-computed `min(started_at + duration, exam.closes_at)` |
| `submitted_at` | `timestamptz` | Nullable |
| `question_order_json` | `jsonb` | Ordered array of `exam_question_id` + per-question shuffled `option_id` order (deterministic per attempt) |
| `auto_submit_job_id` | `text` | `pg-boss` job ID (cancelled on manual submit) |

- **Critical Index:** Partial unique index `(exam_id, student_id) WHERE status = 'IN_PROGRESS'` prevents concurrent duplicate attempts.

#### `attempt_answers` (Hot write table — tuned for 300 concurrent students)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `attempt_id` | `uuid` | FK -> `exam_attempts.id` |
| `exam_question_id` | `uuid` | FK -> `exam_questions.id` |
| `selected_option_id` | `uuid` | FK -> `question_options.id` (Nullable if cleared or only marked for review) |
| `is_marked_for_review` | `boolean` | Default `false` |
| `client_seq` | `int` | Monotonic client sequence to ignore stale out-of-order retries |
| `answered_at` | `timestamptz` | Server timestamp |

- **Unique Index:** `(attempt_id, exam_question_id)` enables single-statement atomic `INSERT ... ON CONFLICT DO UPDATE` (fast `< 5ms` DB write).

#### `exam_events`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `uuid` | Primary Key |
| `attempt_id` | `uuid` | FK -> `exam_attempts.id` (Indexed) |
| `event_type` | `enum` | `TAB_SWITCH`, `WINDOW_BLUR`, `FULLSCREEN_EXIT`, `COPY_ATTEMPT`, `SESSION_CONFLICT`, `RECONNECTED`, `ADMIN_LOCK_CLEARED` |
| `metadata_json` | `jsonb` | Timestamp, visibility state, etc. |
| `reviewed_by_user_id` | `uuid` | Nullable (human review only — never auto-penalized) |
| `created_at` | `timestamptz` | Not null |

#### `exam_results` & `exam_result_revisions`
- `exam_results`:
  - `id`, `attempt_id` (**UNIQUE** FK -> guarantees double-submit produces exactly 1 result), `exam_id`, `student_id`, `key_version`, `total_questions`, `attempted_count`, `correct_count`, `wrong_count`, `unanswered_count`, `raw_score` (`numeric(8,2)`), `final_score` (`numeric(8,2)` — floored at 0 when configured, 2 decimals), `max_score` (`numeric(8,2)`), `percentage` (`numeric(5,2)`), `subject_breakdown_json` (`jsonb` — powers weak-subject feedback & progress charts), `is_locked` (`boolean`), `published_at`, `created_at`, `updated_at`.
- `exam_result_revisions`:
  - `id`, `result_id` (FK), `previous_key_version`, `new_key_version`, `previous_score`, `new_score`, `reason`, `approved_by_user_id`, `created_at`.

---

### E. Portal Extras, Merit Calculator & Site Content

#### `notifications`
- `id`, `user_id` (FK), `type` (`PAYMENT_APPROVED`, `PAYMENT_REJECTED`, `NEW_SIGNUP`, `RECEIPT_UPLOADED`, `RESULT_PUBLISHED`, `ANNOUNCEMENT`), `title`, `body`, `action_url`, `read_at`, `email_sent_at`, `created_at`.

#### `resources`
- `id`, `course_id` (FK, nullable for public free resources on hero page), `title`, `description`, `resource_type` (`NOTE_PDF`, `RECORDED_LECTURE`, `LIVE_CLASS_LINK`), `r2_object_key` (private for paid PDFs), `external_url` (for recordings/live links), `scheduled_at` (for live classes), `is_public_free` (`boolean`), `is_published` (`boolean`), `created_at`.

#### `merit_formula_versions`
- `id`, `version_label` (e.g., `[DEMO] v0.1 Placeholder`), `title`, `source_name`, `effective_date`, `disclaimer_text`, `formula_config_json` (declarative weights/inputs so formulas are never hardcoded), `is_active`, `is_demo_placeholder`, `created_by_user_id`, `created_at`.

#### `announcements` & `site_settings`
- `announcements`: `id`, `course_id` (nullable = site-wide/hero), `title`, `body`, `is_pinned`, `published_at`, `expires_at`, `created_by_user_id`.
- `site_settings`: `key` (PK, e.g., `payment_instructions`, `contact_whatsapp`, `policy_refund`, `policy_privacy`, `policy_terms`, `hero_demo_exam_id`), `value_json`, `updated_by_user_id`, `updated_at`.

---

## 3. Data Isolation & Performance Invariants
1. **Student Isolation:** Every query under `/api/student/*` or student Server Components scopes strictly by `session.user.studentId`—never trusting a `studentId` parameter from the client.
2. **No Answer Leakage:** Active CBT endpoints select *only* `question_options(id, option_text)` and explicitly exclude `is_correct` and `questions.explanation` via Prisma `select` projections.
3. **300-User Load Readiness:** `attempt_answers` uses a single indexed upsert with `PgBouncer` transaction pooling; `question_order_json` is computed once at attempt start and cached in `exam_attempts` so fetching question `N` requires only 2 indexed primary-key lookups.
