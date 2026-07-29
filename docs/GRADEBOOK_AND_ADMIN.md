# Gradebook & Admin

Covers two laundry-list items that share a milestone (**M7**, [ROADMAP.md](ROADMAP.md)):

- Idea 4: **Gradebook** — per student: time spent, attempts, scores, activities completed,
  username/password info.
- Idea 3 (first half): **Admin access** — per Amanda (2026-07-29), all three meanings: an in-app
  admin role, finishing her own account/Settings, and admin-facing reports/exports.

## Gradebook

**Goal in Amanda's terms:** for any student, one screen shows how long they worked, how many
tries they took, their scores, what they finished, and their login info — sortable by class, and
exportable for parent conferences.

**Hard dependency:** persistent student identity
([STUDENT_IDENTITY.md](STUDENT_IDENTITY.md), M5). Version B never had a gradebook — this is new
design, but nearly all the raw data already exists:

| Amanda's column | Where it comes from |
|---|---|
| Time spent | `answers.time_ms` — recorded on every answer since day one, never yet queried ([DB_AUDIT.md](DB_AUDIT.md) F4). Sum per student, plus per-game breakdown. Study-activity time from `started_at`→`completed_at`. |
| Attempts | Sessions played per game (live `unique(player_id, question_id)` allows one answer per question per session — an "attempt" = a session/assignment try, bounded by `assignments.max_attempts`). |
| Scores | `players.score`, `correct_count/total_answered` per session; average + best per game. |
| Activities completed | `study_activities.status='completed'` counts + scores (M6). |
| Username/password info | `students.google_email` or `students.username` + retrievable PIN (the deliberate low-stakes choice documented in STUDENT_IDENTITY.md). Includes **Print login cards** for the PIN path. |

### Schema

No new tables — one rollup, one role column (below). Rollup as a SECURITY DEFINER RPC
`gradebook_rollup(class_id)` (or a view) aggregating per student: total time, sessions played,
avg/best accuracy and score, assignments completed vs due, study activities completed. Teacher
must own the class; students can never call it.

### UI — `/dashboard/gradebook`

- Class picker → sortable table (one row per student, Amanda's five columns).
- Row click → student drill-down: per-game history, per-concept accuracy (shares the
  skill-groups query), study-plan record, credentials panel.
- **Export CSV** of the table (shared implementation with Reports, below).
- Empty-state honesty: before M5 identity, the page explains why history starts "when student
  sign-in turns on" rather than showing zeros.

Effort: 3–5 days once M5 + M6 data exists.

## Admin

### (a) Admin role — Amanda only, room to grow

- New `profiles` table (`user_id pk references auth.users, role text check (role in
  ('teacher','admin')) default 'teacher'`, auto-created on first sign-in via trigger). Amanda's
  row seeded `admin` by email in the migration — the same trusted pattern 0003 used for game
  backfill.
- RLS: admin read access across teachers' data (games, classes, gradebook) via an `is_admin()`
  helper; **write access stays owner-only** — admin is a viewing/stewardship role, not an editing
  backdoor. (Keeps the blast radius small; revisit if other teachers join.)
- `/dashboard/admin`: thin on purpose for a one-teacher app — all-teachers game/class counts,
  recent sessions, share-code overview. Grows only when a second teacher actually exists.

### (b) Finishing Amanda's own account — Settings

Blocked only on the [SETUP.md](SETUP.md) OAuth steps (M1). Then build `/dashboard/settings`
(the sidebar button currently routes nowhere — stubbed in M3 per [DB_AUDIT.md](DB_AUDIT.md) F9),
**ported from Version B's four-tab design**:

- **Profile:** display name, email (read-only from Google), school, subject area, grade level.
- **Game Defaults:** default question count, auto-advance on/off (real once F3 lands), show live
  leaderboard, safe auto-names — "apply when creating new games, override per-game." Stored in
  `profiles.settings jsonb`; feeds `sessions.settings` (unused today — F11).
- **Notifications:** deferred post-MVP (there's no email infrastructure; don't build toggles that
  lie — F10 spirit).
- **Data & Privacy:** games/questions/sessions counters, the FERPA/COPPA statement (Version B's
  wording was good: student data is minimal — display names, answers, scores), delete-all-data
  with confirmation.

### (c) Reports & exports

`/dashboard/reports` (or an Export section on gradebook/analytics — decide in-session; don't
build a near-empty page):

- **CSV**: gradebook table, per-game results, per-concept class summary. Client-side generation
  from the same rollup queries — no new backend.
- **PDF**: via **print stylesheet + browser print-to-PDF** — zero dependencies, zero cost, and
  perfectly adequate for parent conferences and principal reports. A `@media print` layout for
  the gradebook drill-down and the class summary is the deliverable; a "Print / Save as PDF"
  button triggers `window.print()`.

Effort: role + settings ~2 days; reports 2–3 days after the gradebook rollup exists.

## Verification

- Two students play two games each; gradebook shows correct summed time (cross-check one
  student's `answers.time_ms` by hand), session counts, averages; CSV opens clean in Google
  Sheets; print preview produces a one-page-per-student PDF.
- PIN path: credentials visible to Amanda, login cards print 8-per-page; a signed-in student
  cannot query another student's row or any PIN (test with the browser console).
- Admin: Amanda's account reaches `/dashboard/admin`; a second (test) teacher account gets 404
  there and sees only their own games; admin can *view* the test teacher's games but not edit.
- Settings: change default question count → new-game flow pre-fills it; auto-advance toggle off
  → live game waits for the host.
