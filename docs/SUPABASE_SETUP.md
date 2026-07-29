# Supabase Setup Guide (for Amanda — no coding needed)

> **⚠️ Superseded (2026-07-29).** Current setup steps live in **[SETUP.md](SETUP.md)** (Milestone
> M1 in [ROADMAP.md](ROADMAP.md)). This file is kept only as a record of the project-creation
> steps, which are done.

> **✅ DONE (2026-07-19).** Project `masteryarcade` (`jwvgcsnucivrfofolegn`, ca-central-1) is created,
> linked via the Supabase CLI, the schema is applied (migration `0001_initial_schema.sql`), and demo
> content is seeded (`node scripts/seed-demo.mjs`). Connection values live in `.env.local` (git-ignored).
> The old June project (`tvatavahvqhrgdqmxikz`) still exists but is INACTIVE/paused — ignore it.
> Housekeeping: the `claude-cli` access token can be deleted at
> supabase.com/dashboard/account/tokens whenever migrations aren't actively being run; recreate it
> in a minute if needed again.
>
> The steps below are kept for reference in case the project ever needs to be recreated.

The old Supabase project from June (`tvatavahvqhrgdqmxikz`) is paused and unused — we started fresh.
This takes about 10 minutes.

## Step 1 — Create a new project

1. Go to <https://supabase.com/dashboard> and sign in
2. Click **New project**
3. Name: `mastery-arcade` — pick any strong database password (save it somewhere safe, e.g. a
   password manager — **not Slack**)
4. Region: **East US** (closest to you)
5. Click **Create new project** and wait ~2 minutes

## Step 2 — Create the database tables

1. In the left sidebar, click **SQL Editor**
2. Click **New query**
3. Open the file `supabase/migrations/0001_initial_schema.sql` from this repo, copy ALL of it,
   and paste it into the editor
4. Click **Run** (bottom right). You should see "Success. No rows returned"

## Step 3 — Get the two connection values

1. In the left sidebar, click **Project Settings** (gear icon) → **API**
2. Copy two things:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **Publishable key** (starts with `sb_publishable_`)
3. Paste them here in chat (these two are safe to share — the publishable key is designed to be
   public). Do **not** share the `service_role` / secret key or your database password.

That's it. Once I have those two values I'll connect the app and verify games save for real.

## What NOT to paste in Slack/chat ever

- OpenRouter API keys (they can spend money) — enter those only into provider dashboards or the
  Vercel environment-variables page when we get there
- The Supabase `service_role` secret key
- Your database password
