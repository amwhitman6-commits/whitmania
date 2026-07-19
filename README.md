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
- **Styling:** TailwindCSS + DaisyUI
- **Backend:** Supabase (coming soon)
- **AI:** OpenRouter (coming soon)
- **Hosting:** Vercel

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

- [docs/SALVAGE_REPORT.md](docs/SALVAGE_REPORT.md) — what was recovered, what was lost, **security notice (rotate keys)**
- [docs/PROJECT_HISTORY.md](docs/PROJECT_HISTORY.md) — full timeline and decisions
- [docs/PRD.md](docs/PRD.md) — the original product requirements document
- [docs/ROADMAP.md](docs/ROADMAP.md) — phased plan going forward
- [docs/CONVEX_API_SURFACE.md](docs/CONVEX_API_SURFACE.md) — backend contract recovered from the live app
- `salvage/live-frontend-bundle.pretty.js` — beautified source of the live app's frontend (reference)

**Important:** this repo is the older of two codebases. The newer, feature-complete build runs at
<https://preview-mastery-arcade-1c3d6dab.viktor.space> but its backend source was never pushed here.
See the salvage report for details.

## 🎯 Current Status: Phase 1 (Demo Mode)

All features work with demo data (narrative writing vocabulary). AI integration is stubbed — ready to wire in OpenRouter when needed.

### What's Working
- ✅ Landing page & branding (muted neon aesthetic)
- ✅ Teacher login (demo mode)
- ✅ Teacher dashboard with stats
- ✅ Game list with search/filter
- ✅ Create game flow (upload → AI processing → review/edit)
- ✅ Question editor with full CRUD
- ✅ Live game hosting (lobby → gameplay → leaderboard → finish)
- ✅ Student join page (game code entry)
- ✅ Student gameplay (timer, scoring, streaks, powerups)
- ✅ Post-game study plan with 6 study modes
- ✅ Analytics dashboard (concept mastery, score distribution, most missed)

### Coming Next
- 🔜 Supabase integration (auth, database, realtime)
- 🔜 OpenRouter AI content generation
- 🔜 Real file upload processing
- 🔜 Live multiplayer via Supabase Realtime
- 🔜 Study mode implementations (flashcards, matching, etc.)
