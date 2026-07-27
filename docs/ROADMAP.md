# Mastery Arcade — Roadmap

Reconstructed from Viktor's Jul 16 functionality roadmap + Amanda's later requests, then extended
with a recovery plan. Status reflects the **live Version B app** (see [SALVAGE_REPORT.md](SALVAGE_REPORT.md));
this repo (Version A) is behind and needs the port described in Phase 0.

## Phase 0 — Recovery (new, blocking)

*Decisions made 2026-07-19 with Amanda:*

1. ~~Try to export Version B's source from Viktor Spaces~~ — **Amanda has no access; Version B's
   backend is considered lost.** Rebuild from [CONVEX_API_SURFACE.md](CONVEX_API_SURFACE.md) (backend
   contract) + the salvaged frontend bundle (reference).
2. **Stack decided: Next.js + Supabase + Vercel** in this repo, per the PRD.
3. **Rotate exposed credentials** (see SALVAGE_REPORT security section). The old Supabase project is
   already gone (deleted/expired); a fresh one is needed — Amanda's steps in
   [SUPABASE_SETUP.md](SUPABASE_SETUP.md).
4. Merge or port PR #2 (Google Drive picker) as part of the rebuild.
5. ~~Set up a dev environment~~ — **done**: Node v24 LTS installed at `~/.local/node`, deps installed,
   dev server verified.

### Phase 0 progress so far

- ✅ Supabase schema written: `supabase/migrations/0001_initial_schema.sql` (all tables from the
  recovered contract, realtime publication for live games, demo-phase RLS to be tightened with auth,
  `sessions.auto_advance` flag for Amanda's auto-advance request)
- ✅ Data access layer `src/lib/db.ts` mirroring the recovered API surface (Supabase when configured,
  demo data otherwise) + `src/lib/supabase.ts` client
- ✅ First page ported off mock data: My Games list
- ✅ Supabase project `masteryarcade` (jwvgcsnucivrfofolegn) created, linked, schema applied via
  `supabase db push`, demo content seeded (`scripts/seed-demo.mjs`)
- ✅ Dashboard + My Games verified reading live database rows end to end
- ✅ **Content pipeline complete and verified**: real file parsing (.pptx/.docx/.pdf/.txt/.csv),
  AI generation via `POST /api/generate` (OpenRouter, key server-side only), question count +
  format settings, and full save of game/concepts/questions/source to Supabase. Game detail page
  loads the real game by id.
- ⏳ Next to port: `games/[id]/edit`, then `games/[id]/live` + `play/[code]` for real-time
  multiplayer (these two still run on demo data and hold the only outstanding lint errors)

### Known gotchas worth remembering

- **OpenRouter needs an explicit `max_tokens`.** Without it the request reserves the model's full
  65k output window and a low-balance account gets a 402 before any tokens are spent. The route
  budgets `questionCount * 220 + 1500`.
- Gemini 2.5 Flash bills thinking tokens as output; the route sends `reasoning: { enabled: false }`
  since question-writing doesn't need it.
- The generation route never hard-fails: any AI error falls back to the local parser and returns a
  `notice` explaining what happened, so a teacher mid-lesson always gets a usable game.

## Phase 1 — Fix what's broken *(was: done on Version B, needs porting)*

- Real backend (DB schema per API surface doc: games, questions, concepts, sessions, players, answers,
  study plans, classes, source documents)
- File parsing: .txt, .csv, .pptx, .docx, .pdf (client-side parsers recoverable from salvaged bundle)
- AI question generation via OpenRouter (`google/gemini-2.5-flash`), with text-parsing fallback and
  the "AI-Powered Generation Active" badge
- Question Settings step: count (5–30/custom), format (MC / short answer / mix)
- Correct join URL in lobby; no filler distractors

## Phase 2 — Core backend & auth

- Real Google OAuth for teachers; students join as guests via code; games scoped per teacher
- Google Drive import (Picker) with new restricted API key
- Supabase Row Level Security

## Phase 3 — Real-time multiplayer

- Live sessions: host → join code → lobby → synced questions → live answer counts → leaderboard
- **Auto-advance timer** (Amanda's last request, never built): when the per-question timer expires,
  advance automatically so the teacher can circulate the classroom
- Supabase Realtime replaces Convex subscriptions

## Phase 4 — Curriculum pipeline *(deferred — Amanda lacks HMH materials for now)*

- HMH Into Reading Grade 6: module/week/lesson structure, auto-generated games per unit, standards tags

## Phase 5 — Study & remediation system

- Complete all 7 study modes (5 built on Version B: flashcards, matching, fill-in-blank, retry quiz,
  connections; still missing: **Jeopardy**, **Crossword**)
- Adaptive study plans, spaced repetition, per-concept mastery tracking, student progress dashboard

### 5b — Student performance analysis & automated bucketing (from the lost analysis doc)

Signals (no new teacher data entry): concept mastery (recency-weighted), response confidence
(speed × correctness), difficulty curve, distractor analysis (misconception detection), growth
trajectory, study engagement.

Bucketing: skill-need groups (Critical Gap / Needs Practice / Almost There), readiness tiers
(Mastered / Developing / Foundational), misconception clusters (grouped by which wrong answer),
engagement groups (no-shows, speed-runners, quiz avoiders, completionists). Groups are refreshing
snapshots, not permanent labels.

Teacher features: class insights dashboard (concept × student heatmap), smart assignment flow,
post-game report, student progress cards.

**Adaptive difficulty for mastery students**: escalate format MC → fill-in-blank → short answer as
mastery is proven; stretch challenges instead of flashcards for high performers.

### 5c — Rosters & targeted assignment (Amanda's request, unbuilt)

- Upload class roster; assign homework/study plans per class, per group, or per targeted student
- Auto-created skill-need small groups the teacher can assign to in one click

## Phase 6 — Analytics & teacher tools

Real session-backed analytics, class heatmaps, most-missed questions, per-student breakdowns,
classroom management, CSV/PDF export, game sharing.

## Phase 7 — Production & polish

Powerups functional, team mode, answer shuffling, sounds; mobile/Chromebook optimization for spotty
school WiFi; custom domain; FERPA/COPPA review; rate limiting, error handling, monitoring.

## Priorities (per Amanda, Jul 16)

1. Ease of teacher uploads (Google Drive) + parsing quality
2. Real-time multiplayer (incl. auto-advance)
3. Study plans
4. Everything else; HMH pipeline last (blocked on materials)
