# Setup — every step only you can do, Amanda, in one list

> **Status as of 2026-07-30 — Steps 1 through 6b are DONE. Do not redo them.**
>
> **Step 0 (the IT email) is NOT confirmed** — it can't be verified from here, only Amanda knows.
> It was still unsent as of 2026-07-29 and is the one item with an external deadline (~Aug 12).
>
> Verified directly against the live project, not from notes: migrations 0001–0007 are all
> applied (all 26 expected database functions respond), Anonymous Sign-Ins is on, and Google
> sign-in is enabled and working. Row-level security is on for every table.
>
> **What is actually left: Step 7 (Vercel) and Step 8 (Drive import, optional).**
>
> The completed steps are kept below, greyed out, because they document *what was done and why* —
> useful if a database ever has to be rebuilt from scratch. Skip to Step 7.
>
> Lesson recorded from the day this was written: an earlier version of this file had Amanda
> redoing four finished steps, because it was written from stale notes instead of checking the
> live project. Probe first, instruct second.

This replaces the setup halves of [SUPABASE_SETUP.md](SUPABASE_SETUP.md) (done, kept for
reference) and [PHASE_4_SETUP.md](PHASE_4_SETUP.md), and adds two new steps that didn't exist
when those were written: **migration 0004** and **Vercel**. This is Milestone **M1–M2** on the
[ROADMAP.md](ROADMAP.md).

Original note, kept for context: do the steps in order. Steps 1–6 take about twenty minutes
total. Step 0 takes two minutes and matters most.

**A note on secrets:** step 3 gives you a "client secret." Copy it from Google straight into the
Supabase box and nowhere else. Never paste it into Slack, email, or a chat with me — I never need
to see it, and anything pasted into a chat window is very hard to take back.

---

## ⚠️ Step 0 — Send the IT email — *STATUS UNKNOWN, please confirm*

Open [IT_EMAIL_DRAFT.md](IT_EMAIL_DRAFT.md), copy the email, fill in the bracketed bits, and send
it to your school's tech department.

**Why first:** it's the only step with a waiting period we don't control, and its answer decides
how students will log in (school Google accounts vs teacher-made username + PIN). Our deadline to
hear back is **around August 12** — after that we build the username + PIN version so late August
isn't at risk. You are not blocked either way; this email is about getting the better version.

**What you should see:** just a sent email. Forward me whatever they reply.

---

## ✅ Step 1 — Live-game functions (migration 0002) — *DONE, verified 2026-07-30*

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

## ✅ Step 2 — Anonymous sign-ins — *DONE, verified on 2026-07-30*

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

## ✅ Step 3 — Google sign-in — *DONE, verified on 2026-07-30*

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

## ✅ Step 4 — Sign in once — *DONE*

Start the app, go to **<http://localhost:3000/login>**, click **Continue with Google**, pick your
account.

**What you should see:** the dashboard with your own name and photo in the bottom-left corner
instead of "Demo Teacher." Your games are all still there — the lockdown is the *next* step, and
the order is deliberate: step 5 needs your account to exist so it knows who to give the games to.

If Google warns the app isn't verified: **Advanced** → **Go to Mastery Arcade (unsafe)**. That's
expected — the app is yours and isn't public.

---

## ✅ Step 5 — Database lockdown (migration 0003) — *DONE, verified 2026-07-30*

Same as step 1, different file.

1. Open: **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. Open `supabase/migrations/0003_auth_and_rls.sql`, select all, copy, paste, **Run**.

**What you should see:** a small table listing your games with your email in the "owner" column.
That table is the point — the script showing you it handed your games to the right account.

**If you see** `No teacher account exists yet, so nothing was changed` — you skipped step 4. Sign
in once, run this again. **If your games are missing or owned by someone else's email:** stop and
tell me before playing a live game.

---

## ✅ Step 6 — Ownership safety net (migration 0004) — *DONE, verified 2026-07-30*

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

## ✅ Step 6b — Migrations 0005, 0006, 0007 — *DONE 2026-07-30, applied by Claude*

Applied through the Supabase Management API rather than the SQL editor, using a personal access
token Amanda generated and stored locally. No pasting required.

- `0005_study_plans.sql` — study plans, gradebook and practice activities.
- `0006_audit_fixes.sql` — points now drive scoring; auto-advance switch is real.
- `0007_game_status_lifecycle.sql` — games mark themselves live/completed.

**Verified after applying:** all 26 expected functions respond; `questions.points` default is now
1000 with all 57 questions at 1000 (they were at the old default of 100 — scores are unchanged,
because 1000 is what the game always actually awarded); the `questions_points_sane` constraint
exists; `submit_answer` reads `q.points`; `advance_if_expired` honours `auto_advance`;
`finish_session` still builds study plans after 0007 rewrote it.

A backup of every question's previous points value was taken before 0006 ran.

> ⚠️ **Two of those checks stopped being true afterwards.** Later the same day,
> `0006_settle_at_reveal.sql` and `0008_settle_on_finish.sql` were applied, and they rewrote
> `submit_answer` and `advance_if_expired` from an older copy that predated the fixes above. That
> quietly undid both. Step 6c puts them back — nothing here was wrong when it was written, it was
> overwritten later.

---

## ✅ Step 6c — Put back two fixes that got overwritten (migration 0009) — *DONE, applied and verified 2026-07-31*

**Why this exists.** Two different migration files were both numbered `0006`. Each fixed something
real, and neither knew about the other:

- `0006_audit_fixes.sql` made the **points box** in the question editor actually change scoring, and
  made the **auto-advance switch** in the host view actually work.
- `0006_settle_at_reveal.sql` stopped a student's screen showing whether they were right before the
  rest of the class got to the reveal.

They both rewrote the same two database functions. Whichever is applied last wins, and
`settle_at_reveal` went last — so the points box and the auto-advance switch went back to being
decorative. Checked on the live database 2026-07-31: both were indeed broken.

`0009_function_order_guard.sql` combines all three fixes into one final version, so the ordering
can't matter again.

**What it does not do:** it doesn't touch any of your games, questions, or student results. It only
replaces two function definitions.

### Applying it

**Already done for you** on 2026-07-31, through the Management API the same way as Step 6b — you
don't need to do anything here. Verified afterwards: `submit_answer` reads `q.points` again,
`advance_if_expired` honours `auto_advance` again, both still hold answers back until the reveal,
`finish_session` still settles and still builds study plans, and all 107 questions are untouched
at 1000 points.

The steps below are only if it ever has to be re-run:

1. Go to **https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new**
2. Open `supabase/migrations/0009_function_order_guard.sql` from the project folder and copy
   **all** of it.
3. Paste it into the big empty box and click **Run** (bottom right).

**What you should see:** a green **Success. No rows returned.** If you see red, copy the message
and send it over — nothing will have changed, because the whole file runs as one all-or-nothing
block.

### Checking it worked

Paste this into the same SQL box and click Run:

```sql
select proname,
       prosrc like '%q.points%'     as points_box_works,
       prosrc like '%auto_advance%' as advance_switch_works,
       prosrc like '%settle%'       as reveal_stays_hidden
  from pg_proc
 where proname in ('submit_answer', 'advance_if_expired')
 order by proname;
```

**What you should see:** two rows. `advance_if_expired` should show **true** under
`advance_switch_works` and `reveal_stays_hidden`. `submit_answer` should show **true** under
`points_box_works` and `reveal_stays_hidden`. (Each function only cares about its own switch, so
one `false` per row is expected and fine.)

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

## Step 8 — Import from Google Drive (optional) — *new*

This turns on a **Google Drive** button next to "Browse files" when you create a game, so you can
search your Drive and pick a file instead of downloading it to the laptop first.

**It is genuinely optional.** Skip it and nothing breaks — the drag-and-drop, Browse files and
paste boxes work exactly as they do today, and the Drive button simply doesn't appear. Come back
whenever. About 10 minutes, all in one browser tab.

Everything below happens in the same Google project you used in Step 3 (number **706566925915**).
Check the project selector at the top of each page says so before clicking anything.

### 8a. The two Google services — ✅ already on

Checked 2026-07-30: **Google Picker API** and **Google Drive API** both already say **Manage** on
project 706566925915. Viktor's build switched them on and that sticks. Nothing to do.

(If a future project ever needs them: <https://console.cloud.google.com/apis/library>, search each
name, click **Enable**.)

### 8b. Make a new key for the file browser

1. Open: **<https://console.cloud.google.com/apis/credentials>**
2. **Delete the old key first.** In the **API Keys** list, if a key is left over from the old
   build, click the trash can next to it → **Delete**. That key was published inside the old app's
   public code, so anyone on the internet can use it. (Step 3 asked you to do this too — if it's
   already gone, good.)
3. **+ Create Credentials** → **API key**. A box shows a long string starting with `AIza…`. Click
   **Copy** and paste it somewhere safe for 8e. Then click **Edit API key**.
4. Name it `Mastery Arcade Picker`.
5. Under **Application restrictions**, choose **Websites**. Click **Add** and add exactly:

   ```
   http://localhost:3000/*
   ```

   Add your Vercel address the same way (`https://your-app.vercel.app/*`) **once Step 7 is done** —
   not before; there's nothing to point at yet.
6. Under **API restrictions**, choose **Restrict key**, open the dropdown, and tick **only**
   **Google Picker API**. Click **OK**.
7. Click **Save**.

**What you should see:** the list shows `Mastery Arcade Picker` with "Websites" under
Restrictions. ⏳ Google takes **up to 5 minutes** to apply this. If the file browser misbehaves
right after saving, wait it out before assuming something is wrong.

### 8c. Tell your existing sign-in credential about the app's address

1. Same page: **<https://console.cloud.google.com/apis/credentials>**
2. Under **OAuth 2.0 Client IDs**, click **Mastery Arcade Web** — the one you made in Step 3a.
3. Find the box called **Authorized JavaScript origins**. ⚠️ This is a *different* box from the
   **Authorized redirect URIs** you filled in during Step 3a. Don't touch that one.
4. Click **+ Add URI** and add exactly this. **No trailing slash, no `/*`** — this box is fussier
   than the one in 8b:

   ```
   http://localhost:3000
   ```

   Your Vercel address goes here too, once Step 7 is done.
5. Click **Save**, then copy the **Client ID** shown at the top right — it ends in
   `.apps.googleusercontent.com`. You need it for 8e.

### 8d. Say what the app is allowed to see

1. Open: **<https://console.cloud.google.com/auth/scopes>** (on older consoles: **OAuth consent
   screen** → **Edit App** → **Scopes**)
2. Click **Add or Remove Scopes**. In the filter box type `drive.file`.
3. Tick the row whose scope is exactly `.../auth/drive.file` — described as "See, edit, create and
   delete **only the specific Google Drive files you use with this app**."
4. **Untick `drive.readonly` or plain `drive` if either is already there.** Viktor's build used
   `drive.readonly`, so it may be left over. It is not needed and it is the expensive one.
5. **Update** → **Save**.

⚠️ **Do not tick anything that says `drive.readonly` or just `drive`.** Those hand the app your
entire Drive and force Google to put you through a paid annual security review. `drive.file` gives
access to one file at a time — the one you picked — and needs no review at all. That is also the
honest sentence for your IT department: *"the app can only ever see the individual file the
teacher chooses in Google's own file browser."*

If Google offers to submit your app for verification: you don't need it for this.

### 8e. Put the two values into the app

The two lines are **already in `.env.local`**, waiting with nothing after the `=`. Open it:

```
open -a TextEdit /Users/amandawhitman/mastery-arcade/whitmania/.env.local
```

Paste each value straight after its `=` — no spaces, no quotes:

```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=       ← the Client ID from 8c
NEXT_PUBLIC_GOOGLE_PICKER_API_KEY=  ← the AIza… key from 8b
```

Save, close, then stop the app (**Ctrl-C** in the terminal) and start it again with `npm run dev`.
This kind of setting is only read at startup.

**What you should see:** go to **Create Game**. Next to **Browse files** there's now a **Google
Drive** button with the coloured Drive triangle. Click it → a Google window asks permission once →
your Drive appears with a search box at the top.

### 8f. Do the same on the live site

1. Vercel → your project → **Settings** → **Environment Variables**.
2. Add both names and values, ticking **Production** and **Preview**.
3. **Deployments** → newest one → **⋯** → **Redeploy**. These values are baked in when the site is
   built, so a redeploy is required — just saving them isn't enough.

> **Known limitation:** the Drive button only works on `localhost:3000` and on your real Vercel
> address. Vercel's temporary "preview" links get a random web address each time, which can't be
> listed in 8b/8c in advance. That's expected, not a bug.

---

## After all seven

- Students' devices can no longer reach correct answers or drive the game; only you can.
- Old test players from before the lockdown can't answer anymore — just join again fresh.
- "Enter Demo Mode" now only appears when the app has no database connected.
- Tell me when you're done and I'll verify everything end-to-end and start Milestone M3.
