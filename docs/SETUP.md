# Setup — every step only you can do, Amanda, in one list

This replaces the setup halves of [SUPABASE_SETUP.md](SUPABASE_SETUP.md) (done, kept for
reference) and [PHASE_4_SETUP.md](PHASE_4_SETUP.md), and adds two new steps that didn't exist
when those were written: **migration 0004** and **Vercel**. This is Milestone **M1–M2** on the
[ROADMAP.md](ROADMAP.md).

Do the steps in order. Steps 1–6 take about twenty minutes total. Step 0 takes two minutes and
matters most.

**A note on secrets:** step 3 gives you a "client secret." Copy it from Google straight into the
Supabase box and nowhere else. Never paste it into Slack, email, or a chat with me — I never need
to see it, and anything pasted into a chat window is very hard to take back.

---

## Step 0 — Send the IT email (do this first, today if possible)

Open [IT_EMAIL_DRAFT.md](IT_EMAIL_DRAFT.md), copy the email, fill in the bracketed bits, and send
it to your school's tech department.

**Why first:** it's the only step with a waiting period we don't control, and its answer decides
how students will log in (school Google accounts vs teacher-made username + PIN). Our deadline to
hear back is **around August 12** — after that we build the username + PIN version so late August
isn't at risk. You are not blocked either way; this email is about getting the better version.

**What you should see:** just a sent email. Forward me whatever they reply.

---

## Step 1 — Install the live-game functions (migration 0002)

The live multiplayer code has been written for a while, but the database half has never been
installed, so auto-advance, pause, and scoring have never actually run.

1. Open the SQL editor:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. In your project folder, open `supabase/migrations/0002_live_multiplayer.sql`.
3. Select all of it (`⌘A`), copy (`⌘C`).
4. Click into the big empty box in the SQL editor and paste (`⌘V`).
5. Click the green **Run** button (bottom right), or press `⌘↵`.

**What you should see:** "Success. No rows returned." in the panel underneath.

**If you see red:** copy the whole error message and send it to me. Don't try to fix it —
nothing is broken, the script either ran or it didn't.

---

## Step 2 — Let students sign in without accounts

Students get a real identity but no account, no password, and no Google login. This is the switch
that allows it (off by default). Even after real student logins arrive, this stays on so a
walk-in guest can still join a game.

1. Open:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/auth/providers>**
2. Find **Anonymous Sign-Ins** (near the top, above the provider logos — possibly on the
   **Sign In / Providers** tab).
3. Click it, turn the toggle **on**, click **Save**.

**What you should see:** the toggle stays on after the page reloads.

---

## Step 3 — Let yourself sign in with Google

The longest step. Google rearranges its console every few months, so trust the wording over the
exact location.

### 3a. Create the credentials in Google

1. Open: **<https://console.cloud.google.com/apis/credentials>**
2. At the top, make sure a project is selected. **You already have one from the old build** —
   project number **706566925915**. Click the project dropdown and search that number. Reusing it
   means the consent screen is already set up.

   ⚠️ **Reuse the project, not the old credentials.** The old API key was published inside the
   previous app's public code, so it's compromised — delete it from the credentials list while
   you're there. The old OAuth client points at `viktor.space`, which is gone.

   If you can't find the project: project dropdown → **New Project** → name it `Mastery Arcade`
   → **Create** → select it. If Google asks you to configure a **consent screen** first: app name
   `Mastery Arcade`, your email for both contact fields, audience **External**, save. No need to
   submit for verification.
3. **+ Create Credentials** → **OAuth client ID**.
4. Application type: **Web application**. Name: `Mastery Arcade Web`.
5. Under **Authorized redirect URIs** → **+ Add URI**, paste exactly (no spaces, no trailing
   slash):

   ```
   https://jwvgcsnucivrfofolegn.supabase.co/auth/v1/callback
   ```

6. Click **Create**. A box shows a **Client ID** and **Client secret** — leave it open for 3b.

### 3b. Paste them into Supabase

1. Open: **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/auth/providers>**
2. Click **Google** → turn **Enable Sign in with Google** on.
3. Paste the **Client ID** into "Client IDs" and the **Client secret** into "Client Secret."
4. **Save**.

> If you click "Continue with Google" in the app *before* this step, you'll see a white page with
> `"Unsupported provider: provider is not enabled"`. That's Supabase saying "nobody switched
> Google on yet" — not a bug.

### 3c. Tell Supabase where it may send you back to

1. Open:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/auth/url-configuration>**
2. Under **Redirect URLs** → **Add URL**:

   ```
   http://localhost:3000/**
   ```

3. **Save**. (You'll come back in Step 7 to add the Vercel address the same way.)

---

## Step 4 — Sign in once

Start the app, go to **<http://localhost:3000/login>**, click **Continue with Google**, pick your
account.

**What you should see:** the dashboard with your own name and photo in the bottom-left corner
instead of "Demo Teacher." Your games are all still there — the lockdown is the *next* step, and
the order is deliberate: step 5 needs your account to exist so it knows who to give the games to.

If Google warns the app isn't verified: **Advanced** → **Go to Mastery Arcade (unsafe)**. That's
expected — the app is yours and isn't public.

---

## Step 5 — Lock the database down (migration 0003)

Same as step 1, different file.

1. Open: **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. Open `supabase/migrations/0003_auth_and_rls.sql`, select all, copy, paste, **Run**.

**What you should see:** a small table listing your games with your email in the "owner" column.
That table is the point — the script showing you it handed your games to the right account.

**If you see** `No teacher account exists yet, so nothing was changed` — you skipped step 4. Sign
in once, run this again. **If your games are missing or owned by someone else's email:** stop and
tell me before playing a live game.

---

## Step 6 — Ownership safety net + game sharing (migration 0004) — *new*

This one exists because of a subtle gap: if step 5 had ever stopped partway, the database's
demo-era "everyone can see everything" rules could have survived next to the new ownership rules
— and in Postgres, the open rule wins. This script closes that door no matter what happened in
step 5, and it also adds the ability to share a game with another teacher by code — deliberately,
never by accident. Safe to run twice.

1. Open: **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. Open `supabase/migrations/0004_game_ownership_and_sharing.sql`, select all, copy, paste,
   **Run**.

**What you should see:** two small result tables at the bottom.
- The first should have **zero rows**. (A row there means a blanket-access rule survived — send
  me a screenshot.)
- The second lists each teacher account with a count of their games — for now, one row: you,
  with all of them.

---

## Step 6b — The last three migrations (0005, 0006, 0007) — *new*

Three more SQL files exist that this list predates. Same routine as Steps 1, 5 and 6, three more
times, **in this order**. Do not skip one and come back to it: each assumes the one before it ran.

1. Open: **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. Paste and **Run** each of these, one at a time:
   - `supabase/migrations/0005_study_plans.sql` — builds each student a personal study plan
     (flashcards, matching, retry quiz) out of the questions they got wrong.
   - `supabase/migrations/0006_audit_fixes.sql` — makes the points box in the question editor
     actually change scoring, and makes the auto-advance switch real.
   - `supabase/migrations/0007_game_status_lifecycle.sql` — games mark themselves "live" while
     you host and "completed" afterwards, so the filters on My Games mean something.

**What you should see:** `Success. No rows returned` for each one.

**If 0006 shows red:** it is the only one that changes existing rows (it moves every question
from the old 100-point default to 1000). Send me the error rather than re-running it.

**A note on 0006 and your existing games:** any question still sitting at the old default of 100
points is moved to 1000, which is what the game has always actually awarded — so scores do not
change. If you deliberately typed a different number into the points box, that number is kept and
will now genuinely count.

---

## Step 7 — Put the app on the real internet (Vercel)

Do this after steps 1–6b, and after I've confirmed the code is pushed to GitHub (that's Milestone
M0 — the app deploys straight from the GitHub repo).

1. Go to **<https://vercel.com/signup>** and choose **Continue with GitHub** (the free "Hobby"
   plan is plenty).
2. Click **Add New… → Project**, and pick the **whitmania** repository from the list.
3. Before clicking Deploy, open **Environment Variables** and add these three, copying the values
   from the `.env.local` file in your project folder (I can read you the two `NEXT_PUBLIC` values
   any time — they're designed to be public; the OpenRouter key is the one that must go **only**
   into this Vercel page, never chat):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `OPENROUTER_API_KEY`
4. Click **Deploy** and wait ~2 minutes.

**What you should see:** confetti and a link like `https://whitmania.vercel.app` (the exact name
may differ — whatever it is, that's your app's public address).

5. Add that address in two places, same shape both times (replace with your real address):
   - Supabase redirect URLs (same page as step 3c): `https://whitmania.vercel.app/**`
   - The Google consent/credentials page from 3a, under Authorized redirect URIs, **only if**
     Google ever complains — the Supabase callback URI from 3a normally covers it.

**Final check:** open the Vercel address on your **phone** (not the school laptop), sign in,
start a live game, and join it from another device. If a phone on cell service can play, a
Chromebook on school WiFi can too.

---

## After all seven

- Students' devices can no longer reach correct answers or drive the game; only you can.
- Old test players from before the lockdown can't answer anymore — just join again fresh.
- "Enter Demo Mode" now only appears when the app has no database connected.
- Tell me when you're done and I'll verify everything end-to-end and start Milestone M3.
