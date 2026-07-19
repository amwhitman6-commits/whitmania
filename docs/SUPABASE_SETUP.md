# Supabase Setup Guide (for Amanda — no coding needed)

The old Supabase project from June (`tvatavahvqhrgdqmxikz`) no longer exists — free projects are
removed after long inactivity. That's fine; we're starting fresh. This takes about 10 minutes.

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
