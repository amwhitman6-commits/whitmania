# Mastery Arcade — Roadmap

Reconstructed from Viktor's Jul 16 functionality roadmap + Amanda's later requests, then extended
with a recovery plan. Status reflects the **live Version B app** (see [SALVAGE_REPORT.md](SALVAGE_REPORT.md));
this repo (Version A) is behind and needs the port described in Phase 0.

## Phase 0 — Recovery (new, blocking)

1. **Try to export Version B's source from Viktor Spaces** (Amanda logs into viktor.space; look for a
   code export / GitHub connect option). If it works, most of the rebuild below collapses into a port.
2. **Decide the stack** — PRD says Next.js + Supabase + Vercel (accounts already exist; xander preferred
   Supabase). Convex was Viktor's platform choice and its dashboard/deployment may not even be accessible
   to us. Default recommendation: **rebuild on Next.js + Supabase in this repo**, using
   [CONVEX_API_SURFACE.md](CONVEX_API_SURFACE.md) as the backend contract and the salvaged bundle as the
   frontend reference.
3. **Rotate exposed credentials** (see SALVAGE_REPORT security section).
4. Merge or port PR #2 (Google Drive picker) as part of the rebuild.
5. Set up a dev environment (this machine currently has no Node/git tooling beyond git itself).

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
