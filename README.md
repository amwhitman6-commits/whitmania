# 🎮 Mastery Arcade

**Accuracy-first classroom games that actually teach.**

Mastery Arcade is an AI-powered classroom learning platform that combines competitive gameplay, formative assessment, and adaptive remediation. Upload your lesson materials → get a playable game in minutes → students play and learn → personalized study plans generated automatically.

## 🚀 Quick Start

```bash
# Install dependencies
bun install

# Run development server
bun dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## 🛠 Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind v4 + shadcn/ui (see [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md))
- **Backend:** Supabase (Postgres + Realtime + Auth)
- **AI:** OpenRouter (`google/gemini-2.5-flash`) for question generation
- **Hosting:** Vercel (Milestone M2)

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Landing page
│   ├── login/             # Teacher login
│   ├── join/              # Student join via game code
│   ├── play/[code]/       # Student gameplay
│   └── dashboard/         # Teacher dashboard
│       ├── games/         # Game management
│       │   ├── new/       # Create game (upload + review)
│       │   └── [id]/      # Game detail, edit, live host
│       └── analytics/     # Class performance insights
├── lib/                   # Utilities & demo data
├── types/                 # TypeScript type definitions
└── components/            # Shared UI components
```

## 📚 Project Documentation (read this first)

The original AI agent that built this project stopped mid-development in July 2026. The project
state was reconstructed and documented — start here:

- [docs/ROADMAP.md](docs/ROADMAP.md) — **start here**: milestones M0–M10 to classroom-ready MVP, with links to every spec doc
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how the rebuilt app actually works today
- [docs/SETUP.md](docs/SETUP.md) — every manual setup step (Supabase, Google, Vercel) in one checklist
- [docs/SALVAGE_REPORT.md](docs/SALVAGE_REPORT.md) — what was recovered, what was lost, **security notice (rotate keys)**
- [docs/PROJECT_HISTORY.md](docs/PROJECT_HISTORY.md) — full timeline and decisions
- [docs/PRD.md](docs/PRD.md) — the original product requirements document
- [docs/CONVEX_API_SURFACE.md](docs/CONVEX_API_SURFACE.md) — backend contract recovered from the live app
- `salvage/live-frontend-bundle.pretty.js` — beautified source of the live app's frontend (reference)

**Important:** this repo is the older of two codebases. The newer, feature-complete build runs at
<https://preview-mastery-arcade-1c3d6dab.viktor.space> but its backend source was never pushed here.
See the salvage report for details.

## 🎯 Current Status (2026-07-29)

Sequencing lives in [docs/ROADMAP.md](docs/ROADMAP.md) (Milestones M0–M10); the honest
implementation state lives in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Real and working
- ✅ Content pipeline: upload `.pptx/.docx/.pdf/.txt/.csv` → AI question generation (OpenRouter) → saved to Supabase
- ✅ Teacher dashboard, game list, create/edit flows on live database rows
- ✅ Live multiplayer code (server-timed, realtime + poll fallback) and game sharing by code
- ✅ Teacher Google OAuth + anonymous student identity (code written)
- ✅ Design system ([docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md))

### Gated on manual setup ([docs/SETUP.md](docs/SETUP.md))
- ⏳ Database migrations 0002–0004, Google sign-in configuration, Vercel deploy

### Not built yet (planned, see roadmap)
- 🔜 Classes/rosters, student identity, study plans, gradebook, Practice, brand pass, sound

### ⚠️ Repo discipline
This project already lost one complete codebase when its original agent died with work unpushed.
**Commit early, push always** — no session ends with unpushed work (Milestone M0 standard).
