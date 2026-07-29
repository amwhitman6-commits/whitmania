# Study Plans & the Practice Button

Covers two laundry-list items in one work stream because they share one engine:

- Idea 3 (second half): the **study plans** build-out Amanda wants a dedicated chat for —
  Milestone **M6**.
- Idea 7: the **Practice button** — *"students click it if they don't know where to start; it
  uses all their past game data and serves practice on a skill they need — a mix of mini games
  and multiple choice/written questions; they don't know exactly what they'll get"* — Milestone
  **M8**.

Stage 1 builds the activity engine (from Version B's proven design); Stage 2 points that same
engine at a smarter selector. See [ROADMAP.md](ROADMAP.md) for sequencing.

## Stage 1 — Study plans (M6): port from Version B

**Goal in Amanda's terms:** when a game ends, every student who missed anything gets their own
practice list focused on exactly what they missed — and I can see who did their practice.

**What Version B actually had** (recovered from the salvaged bundle — trust this over old
marketing): auto-generated post-game plans from missed concepts; a "Study What You Missed" button
on the results screen for any score under 100% ("Perfect Score!" celebration otherwise); **five**
activity modes — `flashcards`, `matching`, `fill_blank`, `retry_quiz`, `connections`. Jeopardy
and crossword were advertised, never built, and stay in the post-MVP backlog. Do not promise 7
modes anywhere (see [DB_AUDIT.md](DB_AUDIT.md) F10).

### Schema

**Reuse the dormant tables** from 0001: `study_plans (session_id, player_id, weak_concepts,
mastery_score)` and `study_activities (plan_id, mode, status, payload jsonb)` — their check
constraint already lists the five modes (plus the two unbuilt ones; harmless).

Additions in the M6 migration:

- `study_plans.student_id uuid references students(id)` — plans must outlive the anonymous
  player row ([STUDENT_IDENTITY.md](STUDENT_IDENTITY.md)); keep `player_id` for guest plans.
- `study_plans.source text not null default 'post_game'` — `'post_game' | 'practice'` (Stage 2
  writes the second value).
- `study_activities.score numeric`, `started_at`, `completed_at` if not present.
- RPC **`generate_study_plan(session_id, player_id)`** — SECURITY DEFINER, per 0003's stated
  design ("study plans will be written by a server-side function"): reads the player's wrong
  answers, extracts weak concepts, builds one activity per mode from the game's own questions
  (flashcards from missed term/definition pairs, matching from the same, fill-blank from
  question text, retry quiz from the exact missed questions, connections from concept groupings).
  Students keep read-only table access; generation happens server-side. $0 — no AI call.

### UI

- Student: results screen's "coming next" placeholder becomes **Study What You Missed** →
  `/study/[planId]` — activity tiles, per-activity completion + score, progress bar, "Study Plan
  Complete!" end state. Also reachable later from the portal.
- Teacher: `/dashboard/study-progress` (port) — per-student grid of activity status/score, class
  completion bar, "concepts students struggle with most."
- Assignment integration: [CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md)'s assign flow can
  target a study plan at a skill group ("Assign Practice" deep link).

Effort: 4–5 days (the five mode UIs are the bulk; their interaction patterns are all recoverable
from the bundle).

## Stage 2 — Practice button (M8)

**Goal in Amanda's terms:** a kid with nothing assigned clicks **Practice** and gets exactly what
*they* need. They don't pick; the app decides from everything they've ever done. It feels like a
game, not a quiz.

### Selection algorithm v1 — deliberately cheap, no AI, no ML

RPC **`get_practice_set(student_id)`**:

1. Compute per-concept accuracy across **all** the student's history: `answers` joined through
   `players.student_id`, grouped by concept tag, recency-weighted lightly (last 3 sessions count
   double). This is the same query family the skill-groups generator uses — build once, share.
2. Pick the **lowest-mastery concept** that has at least ~5 available questions across that
   student's games (else widen to the two weakest).
3. Assemble a mixed set as a `study_plans` row (`source='practice'`) so all Stage-1 UI just
   works: a couple of flashcards → a matching round → retry of 2–3 actually-missed questions →
   1–2 fresh multiple-choice they haven't seen → one written/short-answer item.
4. The student sees only "Practice" and a surprise mix — the not-knowing is a feature (Amanda's
   spec) and it's also what lets us change the recipe freely later.

**Written answers are self-checked** (Amanda's decision, 2026-07-29): student types their answer
→ app reveals the correct one → "Did you get it?" Honest-ish, instant, and **$0 forever**;
AI grading is a post-MVP upgrade with per-use OpenRouter cost.

Mastery students (nothing under ~80%): serve their weakest-relative concept with a "keeping it
sharp" framing rather than an empty state — everyone always gets something.

### UI

**Practice** button on the `/student` portal (primary spot) and on the post-game results screen
→ `/student/practice` → the Stage-1 activity player. Completion updates `study_activities`
scores, which feed the gradebook's "activities completed" column
([GRADEBOOK_AND_ADMIN.md](GRADEBOOK_AND_ADMIN.md)) — and tomorrow's practice selection.

Effort: 3–4 days on top of Stage 1.

## Dependency chain (why this is last)

Identity (M5) → per-student history accrues → study-plan engine (M6) → gradebook data (M7) →
**Practice (M8)**. This is the longest chain in the project; per the roadmap slip rule, Practice
is allowed to land mid-semester — it only gets *better* as history accumulates.

## Verification

- Play a game missing exactly one concept → plan generates with that concept, retry quiz
  contains the exact missed questions.
- Score 100% → no plan, celebration state.
- A student with history weighted weak on concept X clicks Practice → served X; complete it →
  next Practice reflects the improvement.
- Guest (anonymous) player still gets a post-game plan (player-scoped); Practice button is
  hidden for guests (needs history).
- Teacher study-progress grid shows the completed activities with scores.
