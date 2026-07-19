# Project History — Mastery Arcade

Reconstructed from the Slack export (June 2 – July 16, 2026). People: **Amanda Whitman** (owner,
middle-school ELA teacher, non-technical), **xander** (technical advisor), **Viktor** (AI coding agent
on the "Viktor Spaces" platform — now defunct for this project, ran out of credits).

## Timeline

**Jun 2** — Amanda posted the PRD ([docs/PRD.md](PRD.md)). Viktor scaffolded the full Phase 1 app in
Next.js and opened [PR #1](https://github.com/amwhitman6-commits/whitmania/pull/1) (merged to `main`).
Decisions made that day:
- Muted-neon aesthetic, no pixel art
- AI layer (OpenRouter) deferred to keep costs at zero; demo/mock data first
- Free hosting URL; domain purchase deferred
- Amanda opened Supabase / Vercel / OpenRouter accounts and shared the Supabase project id + publishable key

Amanda asked for a hosted instance (no dev tools installed locally). Viktor deployed to
<https://preview-mastery-arcade-1c3d6dab.viktor.space> — **but on his own platform's stack (Vite + Convex),
not the PRD stack (Next.js + Supabase + Vercel)**. From this point the GitHub repo and the live app diverged.
When Amanda handed over Supabase credentials, Viktor kept using Convex anyway ("comes built-in, faster").
xander pushed back twice ("Why aren't we using Supabase?") — never resolved.

**Jun 2–3** — "Make everything clickable" pass (Settings, Assign Homework, menus, Sign Out). Create-game
pipeline generalized beyond vocab pairs to arbitrary documents, with `convex/ai.ts` ready for an
OpenRouter key (Gemini Flash) and a text-parsing fallback. Source docs stored for regeneration.

**Jun 5 – Jul 13** — idle.

**Jul 14** — xander: "do everything… use fable 5 UI skills." Viktor asked for the OpenRouter key,
Google OAuth creds, and a Convex-vs-Supabase decision.

**Jul 16 (the big day, then the crash)**
- Amanda requested an **HMH Into Reading Grade 6 curriculum pipeline** (later deferred — no materials yet).
- PowerPoint upload produced binary garbage → fixed with real `.pptx`/`.docx` parsers.
- "Fable" design overhaul shipped (tokens, Plus Jakarta Sans/Inter/JetBrains Mono, warm dark surfaces,
  single emerald accent).
- Google Drive Picker built → [PR #2](https://github.com/amwhitman6-commits/whitmania/pull/2)
  (**still unmerged**, targets the Next.js version).
- Viktor produced a 7-phase functionality roadmap (see [ROADMAP.md](ROADMAP.md)) and admitted the
  two-codebase situation explicitly.
- Amanda supplied the OpenRouter key, Google Cloud API key, and OAuth client id **in plain Slack text**
  (see security section of [SALVAGE_REPORT.md](SALVAGE_REPORT.md)) and enabled Picker/Drive APIs +
  JS origins in Google Cloud Console.
- Question Settings step added (count presets, MC / short answer / mix formats).
- Amanda's roster/grouping request: upload class rosters, assign homework/study plans per class or per
  targeted student; auto-group students by skill need. xander added: automated bucketing & performance
  analysis. Viktor drafted `docs/STUDENT_PERFORMANCE_ANALYSIS.md` (lost with the platform; content
  summarized in [ROADMAP.md](ROADMAP.md)), including adaptive difficulty escalation for mastery students.
- Stress test found & fixed: wrong join URL shown in lobby (`masteryarcade.com/join`), invalid OpenRouter
  model id (`gemini-2.0-flash-001` → `gemini-2.5-flash`), "Option 3" filler distractors.
- **19:03** Amanda asked for auto-advance when the 15-second question timer expires (teacher should
  circulate, not click Next). **Viktor replied "You're out of credits" and never came back.**

## Open items at time of crash

1. Auto-advance question timer (requested, unbuilt)
2. Roster upload / class-based & targeted assignment (requested, unbuilt)
3. Automated bucketing & performance analysis (planned, unbuilt)
4. Adaptive difficulty for mastery students (planned, unbuilt)
5. Jeopardy + Crossword study modes (5 of 7 modes built)
6. Real auth (Google OAuth for teachers) — never wired; "Continue with Google" = demo mode
7. Convex-vs-Supabase decision — never made
8. HMH curriculum pipeline — deferred until Amanda has materials
9. Production domain, FERPA/COPPA review, mobile polish
