# Salvage Report — Mastery Arcade

*Written 2026-07-19, after the AI agent ("Viktor") stopped mid-project on 2026-07-16 with an
"out of credits" message. Reconstructed from the Slack export (`Whitman Slack export Jun 2 2026 - Jul 16 2026`),
this GitHub repo, and the still-live deployment.*

## The core problem: two codebases

Viktor built **two different versions** of Mastery Arcade, and only the older one is in this repo:

| | Version A — this repo (`whitmania`) | Version B — the live app |
|---|---|---|
| Stack | Next.js 15 + TypeScript + Tailwind | Vite + React + **Convex** (database + realtime backend) |
| Data | All demo/mock data (`src/lib/demo-data.ts`) | Real persistent database, real multiplayer |
| Features | Phase 1 UI scaffold only | Everything: AI question generation, file parsers (PDF/PPTX/DOCX), 5 study modes, classes/rosters, live multiplayer |
| Design | Original "muted neon" look | July 16 "Fable" design overhaul |
| Where the source lives | ✅ GitHub (`main` + PR #2 branch) | ❌ **Only on Viktor's platform ("Viktor Spaces") — never pushed to GitHub** |

The live app is still up at <https://preview-mastery-arcade-1c3d6dab.viktor.space> (verified 2026-07-19),
served from Convex deployments `youthful-peccary-367.convex.cloud` and `happy-otter-123.convex.cloud`.

## What was salvaged

1. **This repo, intact**
   - `main`: Phase 1 scaffold (PR #1, merged) — full page set with mock data: landing, login, dashboard,
     games list, create-game wizard, game detail/edit, live host view, student join/play, analytics.
   - Branch `feat/google-drive-picker` (PR #2, **unmerged**): Google Drive Picker integration for uploads.
2. **The full PRD** — recovered from Slack, now at [docs/PRD.md](PRD.md).
3. **The live app's frontend source (beautified)** — `salvage/live-frontend-bundle.pretty.js` (66K lines).
   No source map was published, so variable names are minified, but all component structure, JSX, strings,
   client-side file parsers (PPTX/DOCX/CSV), Google Picker flow, and game/scoring logic are readable.
   Use it as a reference when porting features.
4. **The Convex backend API surface** — recovered from the bundle (see [CONVEX_API_SURFACE.md](CONVEX_API_SURFACE.md)).
   This tells us every table/function the backend had, even though the server code itself is lost.
5. **Project history and roadmap** — [PROJECT_HISTORY.md](PROJECT_HISTORY.md) and [ROADMAP.md](ROADMAP.md).

## What is NOT recoverable from outside

- **Convex backend source** (`convex/` directory of Version B): schema definitions, `convex/ai.ts`
  (the OpenRouter/Gemini question-generation prompt and fallback parser), session/scoring mutations,
  study-plan generation logic. Only its *shape* is known (function names + how the client calls them).
- **`docs/STUDENT_PERFORMANCE_ANALYSIS.md`** — Viktor wrote this to "the Mastery Arcade repo" on
  Viktor's platform, not to GitHub. Its full content summary survives in Slack and is folded into
  [ROADMAP.md](ROADMAP.md).
- **Data in the Convex database** (any games/questions Amanda created). The deployment is still live,
  so the data likely still exists — but it sits in a Convex project owned by the Viktor platform.

### Possible full-recovery path (needs Amanda)

If Amanda can still log into the Viktor Spaces dashboard (viktor.space), there may be an option to
view/export the workspace code or connect the project to GitHub. That would recover Version B's backend
source in one shot and make most of the rebuild unnecessary. **Worth trying before rebuilding.**

## ⚠️ Security: credentials were exposed — rotate them

Real credentials were pasted in plain text into Slack (and now live inside the Slack export on disk,
and partly inside the public JS bundle). Treat all of these as compromised and rotate:

| Credential | Where exposed | Action |
|---|---|---|
| OpenRouter API key (`sk-or-v1-e0e8…`) | Slack, twice | **Delete & recreate** at openrouter.ai/keys. This key can spend money. |
| Google Cloud API key (`AIzaSyDJlB…`) | Slack + embedded in the public JS bundle | Rotate at console.cloud.google.com/apis/credentials; restrict the new key to the Picker/Drive APIs and to the app's domains (HTTP referrer restriction). |
| Google OAuth Client ID (`706566925915-…`) | Slack | Client IDs are semi-public; low risk, but review authorized origins. |
| Supabase publishable key (project `tvatavahvqhrgdqmxikz`) | Slack | Moot — the project no longer exists (checked 2026-07-19: DNS NXDOMAIN; free projects are removed after long inactivity). A fresh project is needed; see [SUPABASE_SETUP.md](SUPABASE_SETUP.md). |

Never paste keys in Slack/chat again — put them in provider dashboards or environment-variable
settings directly. None of the actual key values are reproduced in full anywhere in this repo.

## Where the app broke

Viktor's final message (2026-07-16 19:03): *"You're out of credits."* The last user request — an
**auto-advance timer** so live games move to the next question without the teacher pressing a button —
was acknowledged but never built. Everything in the July 16 stress-test report before that point was
reported working on the live Version B app.
