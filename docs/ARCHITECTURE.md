# Architecture — how the rebuilt app actually works

Written 2026-07-29 against the working tree (post design-system, live-multiplayer, auth, and
sharing work). Audience: any agent or developer starting a work session. For what's *planned*,
see [ROADMAP.md](ROADMAP.md); this doc describes what *exists*.

## Stack

Next.js 16 (App Router, TypeScript, React 19) · Supabase (Postgres + Realtime + Auth via
`@supabase/ssr` and `supabase-js`) · Tailwind v4 (config-in-CSS, no `tailwind.config.js`) ·
shadcn/ui (partially adopted) · OpenRouter (`google/gemini-2.5-flash`) for question generation ·
Vercel (planned, M2). No test suite exists.

Supabase project: `jwvgcsnucivrfofolegn` ("masteryarcade"). Only the publishable key is on this
machine — no service-role key, no DB password — so **migrations are applied by Amanda pasting SQL
into the dashboard editor** ([SETUP.md](SETUP.md)), and "file exists in `supabase/migrations/`"
never implies "applied."

## Route map (`src/app/`)

| Route | Status |
|---|---|
| `/` | Landing (static; copy overstates features — honesty pass scheduled in [DB_AUDIT.md](DB_AUDIT.md)) |
| `/login` | Teacher Google OAuth; demo-mode button appears only when Supabase env is absent |
| `/auth/callback` | OAuth code→session exchange (`route.ts`), safe-redirect guarded |
| `/join` | Student 6-char code entry, validated via `find_session_by_code` RPC |
| `/play/[code]` | Full student loop: anonymous identity, rejoin-on-refresh, lobby/question/reveal/finished |
| `/dashboard` | Real stats; "Assign Homework" tile and concepts-to-reteach are stubs (see audit) |
| `/dashboard/games` | Real list + search + status filter |
| `/dashboard/games/new` | Upload → settings → AI generate → review → save (fully real) |
| `/dashboard/games/[id]` | Real detail + per-game concept analytics |
| `/dashboard/games/[id]/edit` | Question CRUD with diff-save |
| `/dashboard/games/[id]/live` | Projector host view, server-driven |
| `/dashboard/analytics` | **Demo data only** — replacement scheduled M3 |
| `/shared/[code]` | Shared-game preview + import-a-copy |
| `POST /api/generate` | OpenRouter generation, teacher-gated server-side, always falls back to local parser |

Route guard: `src/proxy.ts` (Next 16's rename of `middleware.ts`) protects `/dashboard/**` only,
requiring a signed-in **non-anonymous** user. Everything student-facing stays open by design.

## Identity model (today)

- **Teachers:** Google OAuth (`prompt: select_account` — classroom machines are shared). There is
  no role column; "teacher" = any non-anonymous user. Separation is by **row ownership**, not
  role, because Supabase anonymous users also carry the `authenticated` Postgres role.
- **Students:** Supabase anonymous sign-in (`ensureStudentIdentity()` in `src/lib/live.ts`) — a
  real `auth.uid()` with no account. Display names are auto-generated adjective+animal
  (`src/lib/utils.ts`), read-only in the UI, persisted in `localStorage["ma:name"]`. No student
  PII is collected. Persistent student identity is the M5 keystone —
  [STUDENT_IDENTITY.md](STUDENT_IDENTITY.md).

## Data layer

All queries go through `src/lib/db.ts` (games/questions/concepts/analytics) and
`src/lib/live.ts` (sessions/players/answers/RPCs). Components never call `supabase-js` directly.
When Supabase env vars are missing, `db.ts` serves `src/lib/demo-data.ts` instead, which is what
keeps demo mode alive.

### Live multiplayer design (`src/lib/live.ts` + `src/lib/use-live-session.ts`)

All game state transitions are **server-side SECURITY DEFINER functions** (migration 0002),
because clients can't be trusted with timing or scoring:

- `start/pause/resume/skip/end_session`, `advance_if_expired` — host-only (ownership-checked
  since 0003)
- `get_live_state` — answer options deterministically ordered by `md5(question_id || option)` so
  every device agrees; the correct answer is **withheld until reveal**
- `submit_answer` — server-computed scoring; students have no INSERT grant on `answers`

Transport is belt-and-suspenders for school WiFi: one Realtime channel (`live:{sessionId}`,
postgres_changes on sessions/players/answers) **plus** a 4-second poll and a 250 ms local tick,
with staggered auto-advance (host immediately, students +1.5 s).

Scoring (recovered exactly from Version B): base 1000 per correct answer, speed bonus up to 30%
(`1000 · 0.3 · (1 − elapsed/limit)`), streak bonus up to 50% (`1000 · min(streak · 0.1, 0.5)`).
Wrong = 0. Note `questions.points` is currently ignored by this formula — fix tracked in
[DB_AUDIT.md](DB_AUDIT.md).

## Migration history

| File | Purpose | Applied? |
|---|---|---|
| `0001_initial_schema.sql` | 11 tables, indexes, realtime publication, demo-era blanket RLS | ✅ 2026-07-19 |
| `0002_live_multiplayer.sql` | Session timing columns + the nine live-game RPCs | ⏳ Amanda, SETUP step 1 |
| `0003_auth_and_rls.sql` | Ownership, real per-table policies, drops demo policies, `find_session_by_code` | ⏳ SETUP step 5 |
| `0004_game_ownership_and_sharing.sql` | Idempotent RLS re-assertion (covers a partial-0003 gap), `teacher_id NOT NULL`, share codes + 4 sharing RPCs | ⏳ SETUP step 6 |

## Table usage matrix (the honest version)

| Table | Written by app | Read by app | Notes |
|---|---|---|---|
| `games` | ✅ | ✅ | `status` never leaves draft/ready; `shared_at` write-only — audit items |
| `questions` | ✅ | ✅ | `points` ignored by scoring; only 2 of 4 allowed types emitted |
| `concepts` | ✅ | ❌ | Write-only; analytics group by `questions.concept_tag` instead |
| `source_documents` | ✅ | ❌ | Write-only; regeneration purpose unimplemented ([CONTENT_PIPELINE_V2.md](CONTENT_PIPELINE_V2.md)) |
| `sessions` | ✅ | ✅ | `auto_advance` written never read; `settings`/`mode` effectively unused |
| `players` | ✅ | ✅ | Live stats (score, streaks) fully used |
| `answers` | ✅ (RPC only) | partial | `time_ms` + bonus columns recorded but never queried — the gradebook's raw material |
| `classes` | ❌ | ❌ | Dormant — claimed by [CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md) (M4) |
| `class_students` | ❌ | ❌ | Dormant — same |
| `study_plans` | ❌ | ❌ | Dormant — claimed by [STUDY_PLANS_AND_PRACTICE.md](STUDY_PLANS_AND_PRACTICE.md) (M6) |
| `study_activities` | ❌ | ❌ | Dormant — same |

RLS policies for the dormant tables were written in 0003 anyway ("not built yet, but not left
open").

## Content pipeline

Client-side parsers in `src/lib/file-parsers.ts` handle `.pptx`/`.docx` (unzip + XML text
extraction), `.pdf` (pdf.js with the worker served from `public/pdf.worker.min.mjs`), `.txt`,
`.csv`. Parsed text goes to `POST /api/generate`, which calls OpenRouter with an explicit
`max_tokens` budget (`questionCount * 220 + 1500` — without it, low-balance accounts 402) and
`reasoning: {enabled: false}` (Gemini bills thinking tokens as output). Any AI failure falls back
to `src/lib/question-fallback.ts` and returns a `notice` — a teacher mid-lesson always gets a
usable game. Saving writes game + concepts + questions + source document in `saveGeneratedGame`
(`src/lib/db.ts`).

## Design system

[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): two token "grounds" in `src/app/globals.css` — **Daylight**
(warm paper, teacher surfaces) and **Dusk** (deep green chalkboard, game/projector surfaces) —
with dark mode via `data-theme` + a pre-paint inline script. Known drift: 7 of 10 installed
shadcn components unused (pages hand-roll Tailwind), and `AVATAR_COLORS` hardcodes 12 hexes
against the system's own no-hex rule. Brand pass pending Amanda's Pinterest board
([BRAND_BRIEF.md](BRAND_BRIEF.md)).

## Development environment quirks

- Node v24 LTS lives at `~/.local/node` (not on PATH in the shell profile).
- Dev servers launch from `.claude/launch.json` in `/Users/amandawhitman/mastery-arcade/` (the
  parent of this repo), and Next 16 refuses a second `next dev` in the same directory — reuse the
  running server.
- `scripts/seed-demo.mjs` is broken post-0003 (inserts games without `teacher_id`) — audit item.
