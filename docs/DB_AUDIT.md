# DB Audit — make sure nothing in the app lies

Amanda's laundry-list idea 1: *"Look at the DB (Supabase) and make sure everything is wired up
correctly and being used in the product."* Audit performed 2026-07-29 by tracing every table and
column in `supabase/migrations/*.sql` against every `.from()` / `.rpc()` call in `src/`.
Fixes land in Milestone **M3** ([ROADMAP.md](ROADMAP.md)).

**Goal in Amanda's terms:** nothing in the app lies. Every button works, every number is real,
and the database only holds things the product actually uses (or has a named plan for).

## Verdict summary

The schema is healthy — no code references a table that doesn't exist, and the migrations are
well-commented. The problems run the other way: things stored but never used, and UI that
promises what the data layer doesn't deliver.

## Findings and fixes

### F1. Four tables have zero application code — keep, claimed elsewhere

`classes`, `class_students`, `study_plans`, `study_activities` exist (with RLS already written)
but nothing touches them. **Do not drop.** They are the foundation for
[CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md) (M4) and
[STUDY_PLANS_AND_PRACTICE.md](STUDY_PLANS_AND_PRACTICE.md) (M6).

### F2. `questions.points` is editable but ignored — honor it

The editor exposes points per question, but `submit_answer` hardcodes `base := 1000`. A teacher
weighting questions sees zero effect. **Fix (recommended over dropping the column):** migration
`0006_audit_fixes.sql` changes `submit_answer` to use `q.points` as the base, keeping the same
speed (≤30%) and streak (≤50%) bonus proportions.

> **Corrected while implementing (2026-07-29, `51fb807`).** This paragraph originally said
> "default stays 1000 so existing games behave identically." That was wrong: `questions.points`
> defaulted to **100** (`0001_initial_schema.sql:46`) while scoring used 1000, and the app wrote
> `points: 100` explicitly in two places. Reading `q.points` as-is would have divided every
> existing game's scores by ten. 0006 therefore also moves the default to 1000, backfills rows
> still holding exactly 100 (the old default, which carried no intent because nothing ever read
> it), leaves any other value alone as deliberate, and adds a `points > 0` sanity constraint.
> `src/lib/db.ts` and the editor now create questions at 1000.

### F3. `sessions.auto_advance` written, never read — wire it

The flag Amanda specifically requested (so she can circulate the room) is inserted as `true` and
then ignored; `advance_if_expired` advances unconditionally. Today the *behavior* is right but
the *toggle* is fiction. **Fix:** `advance_if_expired` respects the flag; host view gets a small
auto-advance toggle. (Pedagogy default stays ON.)

> **Done 2026-07-29, `51fb807`** — `advance_if_expired` now returns
> `auto_advance_off` instead of advancing, and `getAutoAdvance`/`setAutoAdvance` are in
> `src/lib/live.ts`. The host-view Auto/Manual button is in
> `src/app/dashboard/games/[id]/live/page.tsx` (committed in `eeb31bd`).

### F4. Time-on-task data recorded, never queried — surface it

`answers.time_ms`, `points_earned`, `speed_bonus`, `streak_bonus` are written by `submit_answer`
and never selected again. This is exactly the raw material the gradebook (M7) needs for "time
spent." **Fix in M3:** include time data in the rebuilt analytics page; the gradebook rollup
reuses it in M7.


> **Done 2026-07-29, `145979c`.** Average seconds per answer and total student minutes
> now appear on the Analytics page, computed from `answers.time_ms`.

### F5. `conceptsToReteach` hardcoded to `[]` — compute it

`src/lib/db.ts:457` returns an empty array with a "lands with Phase 3" comment, so the dashboard
card permanently says "No data yet" — while `getGameAnalytics`, one function below, already
computes per-concept accuracy. **Fix:** aggregate the same computation across the teacher's
recent sessions; list concepts under ~70% accuracy.


> **Done 2026-07-29, `145979c`.** `getDashboardStats` aggregates concept accuracy across the
> teacher's questions; anything under `RETEACH_THRESHOLD` (70%) is surfaced.

### F6. `/dashboard/analytics` is 100% demo data — rebuild on real queries

It imports `DEMO_ANALYTICS` directly even with a live database. **Fix:** rebuild on `answers` /
`players` / `sessions`: per-game and per-concept accuracy, most-missed questions, plays over
time, and the first real time-on-task view (F4). Distinct-player counting fixes the inflated
"total students" stat (currently counts player rows, so one class playing 3 games reads as 3×
the students).


> **Done 2026-07-29, `145979c`.** Rebuilt on `getTeacherAnalytics()`, with honest loading,
> error and never-played states. The inflated student count is fixed: people are counted by
> `players.user_id`, not by player rows. The documented grep now returns nothing.

### F7. `games.status` can never change — wire transitions and add delete

`updateGame` is exported dead code; nothing ever sets `live`/`completed`/`archived`, so the games
list filter chips have permanently empty buckets, and there is **no way to delete a game at
all**. **Fix:** set `status` transitions from session lifecycle (`live` while hosting,
`completed` after `finish_session`); add a delete action implemented as **soft-delete**
(`status='archived'`, hidden by default) — safer for a teacher one misclick from losing a unit's
questions.


> **Done 2026-07-29, `eeb31bd`.** Status transitions live in migration **0007**
> (`start_session` → `live`, `finish_session` → `completed`, archived always stays archived).
> Delete is `archiveGame()`, a soft delete; `restoreGame()` undoes it. The ⋯ menu and an
> Archived filter are on the games list.

### F8. Write-only tables: `concepts` and `source_documents`

Inserted on every save, never read. `concepts` should back analytics grouping (currently done via
`questions.concept_tag` strings) — unify in M3 or explicitly document the string-tag choice.
`source_documents`' whole purpose (regenerate questions later) is unimplemented — that feature is
specced in [CONTENT_PIPELINE_V2.md](CONTENT_PIPELINE_V2.md); keep the table.

### F9. Dead code and stale scripts

- `scripts/seed-demo.mjs` breaks post-0003 (no `teacher_id`, anon key). Fix or retire with a
  README note.
- Unused `db.ts` exports (`createGame`, `removeGame`, `bulkCreateQuestions`, `updateQuestion`,
  `removeQuestion`, `bulkCreateConcepts`, `listConceptsByGame`): delete or put to work via F7 and
  the M3 editor polish (manual add / duplicate / reorder — the `GripVertical` drag handles are
  currently decorative).
- Sidebar **Settings** button has no route: point at a stub `/dashboard/settings` page ("coming
  soon") until M7 builds the real one.
- The games-list `MoreHorizontal` (⋯) button is a no-op: give it a menu (edit / share / archive)
  as part of F7.


> **Mostly done 2026-07-29, `eeb31bd`.** Dead `db.ts` exports deleted, Settings button now
> routes to a stub page, ⋯ menu wired. `calculateScore` in `src/lib/utils.ts` is also dead
> (the server scores now) and still present. **Still open:** `scripts/seed-demo.mjs`, and the
> decorative `GripVertical` drag handles.

### F10. Honesty pass on marketing and UI copy

The landing page advertises **7 study modes** (5 were ever built, none exist in this rebuild yet)
and **powerups** (never functional in any build). The student results screen already honestly
says study plans are "coming next" — good. **Fix:** landing copy describes only what's real
today; feature claims return as features land (M6 study modes, M9 sound).


> **Done 2026-07-29, `eeb31bd`.** Landing page no longer claims 7 study modes (3 exist),
> powerups (never built), or async gameplay (M6).

### F11. Minor schema truths to record (no action)

- `sessions.mode` is always `'live'`; `'async'` becomes real in M6 (assignments).
- `sessions.settings` jsonb is unused until game-defaults arrive with Settings (M7).
- `questions.type` allows `true_false`/`fill_blank`, but the editor and AI prompt only emit
  `multiple_choice`/`short_answer`. Leave the constraint; M6 study modes will use `fill_blank`.
- `players.avatar_color` is granted student-UPDATE but has no UI — fine; cosmetic.

## Applied to the live database — 2026-07-30

Migrations 0005, 0006 and 0007 were applied through the Supabase Management API (not the SQL
editor) and each was verified afterwards by querying `pg_proc` and the affected rows directly.

- **F2 confirmed live:** `submit_answer` reads `q.points`; `questions.points` default is 1000;
  all 57 existing questions moved from the old default of 100 to 1000, so no score changed;
  the `questions_points_sane` constraint exists.
- **F3 confirmed live:** `advance_if_expired` honours `auto_advance`.
- **F7 confirmed live:** `start_session` sets a game live, `finish_session` sets it completed,
  and 0007 did not clobber 0005's study-plan building inside `finish_session`.
- Row-level security is still enabled on every public table; row counts unchanged
  (7 games, 57 questions, 9 sessions, 21 answers, 5 players).

**Not yet verified end to end:** a real live game has not been played since. The remaining
check from the Verification section below — a 2000-point question scoring roughly double —
needs an actual session with a student device.

## Deliverables for the M3 session

1. `supabase/migrations/0005_audit_fixes.sql` — F2 (points-aware scoring) + F3
   (auto-advance-aware `advance_if_expired`) + any grants needed. Amanda applies it via the
   [SETUP.md](SETUP.md) SQL-editor routine ("Success. No rows returned").
2. Code fixes F5–F10 (analytics rebuild, status/delete, dead-code cleanup, honesty pass, editor
   polish, Combine Games from [CONTENT_PIPELINE_V2.md](CONTENT_PIPELINE_V2.md)).
3. Update this doc: mark each finding fixed with the commit hash.

## Verification

- Play a full live game after 0005; confirm a 2000-point question scores ~2000 base.
- Dashboard shows real concepts-to-reteach after a game with misses.
- Analytics page renders with the network tab showing real Supabase queries, no `demo-data`
  import.
- Archive a game → disappears from default list, appears under an "Archived" filter, and its
  sessions/answers survive.
- `grep -r "DEMO_ANALYTICS\|demo-data" src/app/dashboard/analytics` returns nothing.
