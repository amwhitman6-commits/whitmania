# Mastery Arcade — Roadmap (Milestones M0–M10)

**This file is the single source of truth for sequencing.** Rewritten 2026-07-29 from Amanda's
notebook "laundry list" (8 ideas), a full audit of code + database + salvaged Version B bundle +
Slack history, and decisions locked with Amanda the same day.

Target: **first classroom use late August 2026** (HMH Into Reading Grade 6, middle-school ELA,
school Chromebooks).

## Why the numbering changed

Three conflicting "Phase" numberings were in circulation (this file's old phases, the master plan
file's phases, and the PHASE_4 docs which meant a third thing). The word "Phase" is retired.
Work is now sequenced in **Milestones M0–M10**. Legend for old references:

| Old reference | Now |
|---|---|
| Roadmap Phase 0 (recovery) / Phase 1 (fix broken) | Done |
| Roadmap Phase 2 (backend & auth) / plan-file Phase 2 (identity) / `PHASE_4_*.md` docs | **M1** (Amanda's setup steps) — code already written |
| Roadmap/plan-file Phase 3 (live multiplayer) | Code done; verified at **M1–M2** |
| Plan-file Phase 4 (question editing full version) | Folded into **M3** |
| Roadmap Phase 5 / plan-file Phase 5 (study & remediation) | **M6** and **M8** |
| Roadmap 5b/5c (bucketing, rosters) / plan-file Phase 6 | **M4**, **M6**, **M7** |
| Roadmap Phase 6 (analytics & teacher tools) | **M3** (real analytics) + **M7** (gradebook/reports) |
| Roadmap Phase 7 / plan-file Phase 7 (production, polish, rehearsal) | **M2**, **M9**, **M10** |
| Roadmap Phase 4 (HMH curriculum pipeline) | Still deferred (Amanda lacks materials) — post-MVP |

The old master plan at `~/.claude/plans/fine-by-me-go-distributed-turing.md` is deprecated to a
pointer at this file.

## Decisions locked with Amanda (2026-07-29)

- **Student identity:** school **Google accounts first**; if IT declines or doesn't answer by
  **~Aug 12**, build the fallback: **teacher-generated username + PIN** (retrievable/printable
  from the gradebook). See [STUDENT_IDENTITY.md](STUDENT_IDENTITY.md).
- **Admin access** means all three of: an in-app admin role (**Amanda only** for now), finishing
  her own account/Settings, and admin-facing reports/exports. See
  [GRADEBOOK_AND_ADMIN.md](GRADEBOOK_AND_ADMIN.md).
- **Design:** Amanda builds a **Pinterest board first**, then we distill a brand guide, keeping
  whatever parts of the current [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) still fit. See
  [BRAND_BRIEF.md](BRAND_BRIEF.md).
- **Practice written answers:** self-check (reveal answer → "did you get it?") — $0 to run.
- **Game sound:** teacher/projector screen only; student devices stay silent.

## The milestones

Type key: **[C]** = code session · **[A]** = Amanda-manual (click-by-click doc provided) ·
**[W]** = external wait.

| M | Name | Type | What lands | Spec | Depends on |
|---|---|---|---|---|---|
| **M0** | Stop the bleeding | [C]+[A] | Commit ALL uncommitted work (design system, live wiring, auth, sharing, migrations 0002–0004) and **push every commit to GitHub**. This project already lost one codebase forever; unpushed work is the top risk. Plus: this documentation update. | — | — |
| **M1** | Unblock Supabase + send IT email | [A] | Follow [SETUP.md](SETUP.md): paste migrations 0002/0003/**0004**, enable anonymous sign-ins, create Google OAuth client, sign in once. **Send [IT_EMAIL_DRAFT.md](IT_EMAIL_DRAFT.md)** — starts the student-identity clock (deadline ~Aug 12). | [SETUP.md](SETUP.md) | M0 |
| **M2** | Vercel deploy | [C]+[A] | Free-tier Vercel project, env vars, production URL added to OAuth redirect lists; verify live multiplayer over the real internet from a phone. **From here on, a working classroom game exists.** | [SETUP.md](SETUP.md) §Vercel | M1 |
| **M3** | DB-audit fixes + quick wins | [C] | Every fix in [DB_AUDIT.md](DB_AUDIT.md): real analytics page, concepts-to-reteach, honor question points, wire auto-advance toggle, game status/delete, honesty pass on marketing copy. Plus **Combine Games** (idea 8, ~1 day) per [CONTENT_PIPELINE_V2.md](CONTENT_PIPELINE_V2.md), and the full question-editor polish (manual add, reorder, duplicate). | [DB_AUDIT.md](DB_AUDIT.md) | M1 |
| **M4** | Classes + roster | [C] | Wire the dormant `classes`/`class_students` tables; `/dashboard/roster` with CSV import (ported from Version B); `students` records (names only — works before the identity decision). Google Drive picker port (Amanda's long-standing #1 upload priority). | [CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md) | M2 |
| **M5** | Student identity | [W]→[C] | IT's answer resolves Google vs username+PIN; student login flow; `players.student_id` linking so results accumulate per student. | [STUDENT_IDENTITY.md](STUDENT_IDENTITY.md) | M1 (email sent), M4 |
| **M6** | Study plans + assignments + student portal | [C] | Version B port: 5 study modes, "Study What You Missed," `/student` portal with calendar + to-dos, `/dashboard/assign` (class/group/student targeting), `/dashboard/skill-groups` (auto-groups the teacher can edit), `/dashboard/study-progress`. New tables: `assignments`, `student_tasks`, `skill_groups`. | [STUDY_PLANS_AND_PRACTICE.md](STUDY_PLANS_AND_PRACTICE.md) §Stage 1, [CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md) | M5 |
| **M7** | Gradebook + admin | [C] | `/dashboard/gradebook` (time spent, attempts, scores, activities completed, login info per student), admin role, full Settings page, `/dashboard/reports` with CSV + print-to-PDF export. | [GRADEBOOK_AND_ADMIN.md](GRADEBOOK_AND_ADMIN.md) | M5, M6 |
| **M8** | Practice button | [C] | Student clicks **Practice** and gets an adaptive mix of mini-games and questions targeting their weakest skill, computed from all their past data. | [STUDY_PLANS_AND_PRACTICE.md](STUDY_PLANS_AND_PRACTICE.md) §Stage 2 | M6, M7 |
| **M9** | Brand + sound | [A]∥[C] | **Parallel track.** ✅ Board built (57 pins, 2026-07-29). ✅ [BRAND_GUIDE.md](BRAND_GUIDE.md) distilled — palette, type, radius, illustration, mascot candidates, all contrast-checked. ⬜ **Amanda still to pick the mascot** (open `docs/brand/mascot-candidates.html`). ⬜ Code session: apply tokens/logo/favicon, fix hardcoded avatar colors — checklist at BRAND_GUIDE.md §13. ⬜ Music picks; game audio (teacher screen only) with license credits. | [BRAND_GUIDE.md](BRAND_GUIDE.md), [BRAND_BRIEF.md](BRAND_BRIEF.md), [SOUND_AND_MUSIC.md](SOUND_AND_MUSIC.md) | guide done; code session needs M2 |
| **M10** | Classroom hardening | [A]+[C] | Write `TEACHER_GUIDE.md` against the real product; Chromebook testing on a school-like network; WiFi-drop and laptop-sleep drills; dress rehearsal with family as students; final honesty pass. | (guide written here) | M2 minimum; ideally M5–M8 |

## Dependency picture

```
M0 ─→ M1 ─→ M2 ─→ M4 ─┐
       │               ├─→ M5 ─→ M6 ─→ M7 ─→ M8
       └─ IT email ────┘
       └─ (parallel) Amanda: Pinterest board + music picks ─→ M9
M3 needs only M1.   M10 needs M2 at minimum.
```

**Critical path:** M0 → M1 → M5 → M6 → M7 → M8. The longest lead time is the IT email —
currently **unsent** — which is why it's an M1 action, not a later one.

## The slip rule

Late August is tight. If time runs out, **M8 (Practice) and M9 (brand/sound) slip — never M2
(deploy) or M10 (rehearsal).** A deployed live game plus rosters (M2+M4) is a real school-year
start; identity, gradebook, and Practice can land mid-semester without disrupting class.

## Post-MVP backlog (unchanged, deliberately deferred)

- HMH Into Reading curriculum pipeline (module/week/selection skeletons, standards tags) — blocked
  on Amanda getting materials; keep questions **original**, never copied from HMH content
- Jeopardy + Crossword study modes (the old app advertised 7 modes but only ever built 5)
- Powerups (steal/shield/multiplier — advertised, never functional in any build), team mode
- Per-student answer shuffling to prevent copying (small change, big classroom value — first
  candidate to pull forward)
- Spaced repetition; misconception clusters and the concept × student heatmap (roadmap-era 5b —
  the simple <70% skill grouping in M6 comes first)
- AI grading of written practice answers (costs per use; self-check is the MVP answer)
- Custom domain; rate limiting and monitoring

## Spec doc index

| Doc | Covers |
|---|---|
| [SETUP.md](SETUP.md) | Every Amanda-manual step in one checklist (migrations incl. 0004, auth, Vercel, IT email) |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the app actually works: routes, data layer, realtime design, migration history |
| [DB_AUDIT.md](DB_AUDIT.md) | Idea 1 — findings + fix list so "nothing in the app lies" |
| [STUDENT_IDENTITY.md](STUDENT_IDENTITY.md) | The keystone decision: Google-first, PIN fallback; gates gradebook/practice/portal |
| [CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md) | Idea 5 — rosters, CSV import, auto-groups with teacher editing, targeted assignments |
| [STUDY_PLANS_AND_PRACTICE.md](STUDY_PLANS_AND_PRACTICE.md) | Ideas 3+7 — study-plan port, then the adaptive Practice button |
| [GRADEBOOK_AND_ADMIN.md](GRADEBOOK_AND_ADMIN.md) | Ideas 3+4 — gradebook, admin role, Settings, reports/exports |
| [CONTENT_PIPELINE_V2.md](CONTENT_PIPELINE_V2.md) | Idea 8 — combine games; Google Drive picker; regenerate from stored sources |
| [BRAND_BRIEF.md](BRAND_BRIEF.md) | Idea 2 — Amanda's Pinterest step and the brand-guide distillation that follows |
| [SOUND_AND_MUSIC.md](SOUND_AND_MUSIC.md) | Idea 6 — free/licensed music sourcing, sound map, controls |
