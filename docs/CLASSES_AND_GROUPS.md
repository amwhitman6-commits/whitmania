# Classes, Groups & Differentiation

Amanda's laundry-list idea 5: *"Classes — grouping + differentiation; automatic + editing
control; assign tasks to certain groups."* Milestones **M4** (classes + roster) and **M6**
(groups + assignments) on the [ROADMAP.md](ROADMAP.md).

**Goal in Amanda's terms:** my real class periods live in the app; the app suggests groups of
kids who need help on the same skill; I can fix its suggestions by hand; and I can assign work to
a whole class, one group, or a single student.

Version B (the lost Viktor build) **had most of this working** — roster, CSV import, skill
groups, assignments, student portal — and the salvaged bundle preserves the exact behaviors, so
this is largely a **port with improvements**, not a fresh design. The key improvement is Amanda's
"editing control": Version B's auto-groups couldn't be adjusted by hand.

## Schema

**Reuse the dormant tables** from migration 0001 exactly as intended:

- `classes (id, teacher_id, name, period)` — already exists, RLS already written
- `class_students` — superseded: M4 introduces the richer `students` table from
  [STUDENT_IDENTITY.md](STUDENT_IDENTITY.md) (names + eventual credentials). Migrate/retire
  `class_students` in the same migration to avoid two student lists.

**New tables** (these are also the known gaps in
[CONVEX_API_SURFACE.md](CONVEX_API_SURFACE.md) — Version B had `skillGroups`, `assignments`, and
`studentPortal` modules that doc missed):

```sql
create table skill_groups (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references classes(id) on delete cascade,
  name        text not null,             -- "Needs practice: figurative language"
  concept_tag text,                      -- the skill this group is about
  is_auto     boolean not null default true,   -- generated vs hand-made
  created_at  timestamptz not null default now()
);

create table skill_group_members (
  group_id        uuid not null references skill_groups(id) on delete cascade,
  student_id      uuid not null references students(id) on delete cascade,
  added_manually  boolean not null default false,  -- Amanda's "editing control":
  primary key (group_id, student_id)               -- regeneration never removes manual adds
);

create table assignments (
  id           uuid primary key default gen_random_uuid(),
  game_id      uuid not null references games(id) on delete cascade,
  session_id   uuid references sessions(id),      -- the async session students join
  class_id     uuid references classes(id),       -- exactly one of these three targets
  group_id     uuid references skill_groups(id),  --   is set (checked constraint)
  student_ids  uuid[],                            --   for hand-picked students
  title        text not null,
  due_at       timestamptz,
  max_attempts int,                               -- null = unlimited; V-B offered 1/2/3/5/∞
  created_at   timestamptz not null default now()
);

create table student_tasks (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_id    uuid not null references students(id) on delete cascade,
  status        text not null default 'todo',   -- todo | in_progress | completed
  score         numeric,
  completed_at  timestamptz,
  unique (assignment_id, student_id)
);
```

RLS mirrors the existing ownership pattern (`is_class_owner`); students read only their own
tasks.

## UI surfaces

### `/dashboard/roster` (M4 — port from Version B)

- Class cards ("ELA Period 2"), create/rename/delete, expand to see students.
- Add student manually (first, last, optional email) or **CSV bulk import**. Port Version B's
  parser behavior: auto-detect a header row; match columns by substring (`first`, `last`,
  `email`, `id`/`sid`/`student id`); fall back to positional (col 0 = first, col 1 = last); drop
  nameless rows; show a **preview step** ("Preview: 28 students to import") before committing.
  Accepts `.csv`/`.txt` — matches what PowerSchool/Infinite Campus exports look like.
- Once identity lands (M5): a credentials column/action per student (Google status, or
  username+PIN with "print login cards").

### `/dashboard/skill-groups` (M6 — port + Amanda's editing control)

- Pick a class → **Generate Groups**. Rule ported from Version B: *students scoring below 70%
  accuracy on a concept are grouped together*, one group per weak concept, color-banded by
  severity (<40% / <60% / else). Computed from `answers` joined through `players.student_id` —
  no new data entry.
- **New — editing control:** drag students between groups, remove, add (`added_manually=true`),
  rename groups, create empty manual groups. **Regenerate updates auto-placed members but never
  removes a manual add** — that's the contract that makes auto + manual coexist. Groups are
  refreshing snapshots, not permanent labels.
- Each group: one-click **Assign Practice** → prefilled `/dashboard/assign`.

### `/dashboard/assign` (M6 — port, extended to groups)

Pick a game → target: **Whole class / a skill group (new) / selected students** (with
select-all) → title, due date + time, max attempts → creates an async `sessions` row
(`mode='async'` — finally real, see [DB_AUDIT.md](DB_AUDIT.md) F11) + `assignments` +
`student_tasks` fan-out. Confirmation: "Assignment created." The dashboard's dead "Assign
Homework" tile and game detail's dead "Assign Async" button finally point here.

### `/student` portal (M6 — port; requires [STUDENT_IDENTITY.md](STUDENT_IDENTITY.md))

To Do / Completed / Avg Score tiles, assignment list, month calendar with due-date dots, personal
to-do list with assignment auto-sync. Subject icons ported (ELA 📚, Math 🔢, Science 🔬, Social
Studies 🌎).

## Dependencies & sequencing

- **M4 (roster) needs no identity decision** — it stores names. Do it early; it also unblocks
  gradebook plumbing.
- **M6 (groups/assignments/portal) needs M5 identity** — grouping reads per-student history, and
  the portal needs login.
- Differentiation-by-difficulty (escalating MC → fill-blank → short answer for mastery students)
  stays in the post-MVP backlog; group-targeted assignment IS the MVP differentiation.

## Effort ballpark

Roster + CSV: 2 days. Skill groups with editing: 2 days. Assign + tasks + portal: 2–3 days
(portal is the biggest single piece).

## Verification

- Import a real (or realistic) PowerSchool-style CSV → preview shows the right names → import →
  roster matches.
- Play a game where two students tank one concept → Generate Groups puts exactly them in that
  concept's group → hand-add a third → Regenerate → the third survives.
- Assign a game to one group with max 2 attempts → only members see it in their portal → a
  non-member's portal doesn't show it → completing it flips the task and shows the score.
