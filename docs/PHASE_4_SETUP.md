# Setup: teacher accounts and database lockdown

> **⚠️ Superseded (2026-07-29).** "Phase 4" is legacy numbering — this work is **Milestone M1**
> in [ROADMAP.md](ROADMAP.md), and these steps now live in **[SETUP.md](SETUP.md)**, which adds
> two steps this file predates: **migration 0004** and the Vercel deploy. Use SETUP.md.

Five things only you can do, Amanda. Everything else for this phase is already
written and waiting on these.

Do them in order — each one depends on the one before it. Steps 1–3 take about
fifteen minutes. Step 5 takes thirty seconds.

**A note on secrets:** step 3 gives you a "client secret". Copy it from Google
straight into the Supabase box and nowhere else. Don't paste it into Slack, into
email, or into a chat with me — I never need to see it, and anything pasted into
a chat window is very hard to take back afterwards.

---

## Step 1 — Install the live-game functions (this is what's blocking Phase 3)

The live multiplayer code has been written for a while, but the database half of
it has never been installed, so auto-advance, pause and scoring have never
actually run. This installs it.

1. Open the SQL editor:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. In your project folder, open `supabase/migrations/0002_live_multiplayer.sql`.
3. Select all of it (`⌘A`), copy (`⌘C`).
4. Click into the big empty box in the SQL editor and paste (`⌘V`).
5. Click the green **Run** button (bottom right), or press `⌘↵`.

**What you should see:** "Success. No rows returned." in the panel underneath.

**If you see red:** copy the whole error message and send it to me. Don't try to
fix it — nothing is broken, the script either ran or it didn't.

---

## Step 2 — Let students sign in without accounts

Students get a real identity, but no account, no password, and no school Google
login. This is the switch that allows it. It's off by default.

1. Open:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/auth/providers>**
2. Find **Anonymous Sign-Ins** in the list (it's near the top, above the list of
   logos — it may be on the **Sign In / Providers** tab).
3. Click it to expand, turn the toggle **on**, click **Save**.

**What you should see:** the toggle stays on after the page reloads.

---

## Step 3 — Let yourself sign in with Google

This is the longest step. Google's console gets rearranged every few months, so
if a button isn't quite where I've said, look for the wording rather than the
location.

### 3a. Create the credentials in Google

1. Open: **<https://console.cloud.google.com/apis/credentials>**
2. At the top, make sure a project is selected.

   **You already have one from the old build** — project number
   **706566925915**. Click the project dropdown and look for it (search that
   number if the name isn't obvious). Reusing it saves you step 3 below,
   because its consent screen is already set up.

   If you can't find it, click the project dropdown → **New Project** → name it
   `Mastery Arcade` → **Create**, then wait a few seconds and select it.

   ⚠️ **Reuse the project, not the old credentials.** The old Google API key was
   published inside the previous app's public JavaScript, so it's compromised —
   delete it from the credentials list while you're in there. And the old OAuth
   client points at `viktor.space`, which is gone. You're making a fresh client
   below either way.
3. If Google asks you to configure a **consent screen** / **branding** first:
   - App name: `Mastery Arcade`
   - User support email: your own email
   - Audience / User type: **External**
   - Developer contact email: your own email
   - Save. You do **not** need to submit it for verification — an unverified app
     works fine for you and anyone you add as a test user.
4. Back on the Credentials page, click **+ Create Credentials** at the top →
   **OAuth client ID**.
5. Application type: **Web application**.
6. Name: `Mastery Arcade Web`.
7. Under **Authorized redirect URIs**, click **+ Add URI** and paste exactly
   this, with no spaces and no trailing slash:

   ```
   https://jwvgcsnucivrfofolegn.supabase.co/auth/v1/callback
   ```

8. Click **Create**.
9. A box appears with a **Client ID** and a **Client secret**. Leave this box
   open — you need both in the next step. (If you close it, you can get the ID
   back from the credentials list, and reset the secret from there too.)

### 3b. Paste them into Supabase

1. Open:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/auth/providers>**
2. Find **Google** in the provider list and click it.
3. Turn **Enable Sign in with Google** on.
4. Paste the **Client ID** into "Client IDs".
5. Paste the **Client secret** into "Client Secret".
6. Click **Save**.

> If you click "Continue with Google" in the app *before* finishing this step,
> you land on a white page showing
> `{"code":400,...,"msg":"Unsupported provider: provider is not enabled"}`.
> That is Supabase saying "nobody has switched Google on yet" — it's this step,
> not a bug. Click back and try again once you've saved.

### 3c. Tell Supabase where it's allowed to send you back to

Without this, sign-in works but the trip back to the app is refused.

1. Open:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/auth/url-configuration>**
2. Under **Redirect URLs**, click **Add URL** and add:

   ```
   http://localhost:3000/**
   ```

3. When the app goes live on a real web address, come back and add that too, in
   the same shape — for example `https://masteryarcade.vercel.app/**`.
4. **Save**.

---

## Step 4 — Sign in once

Start the app, go to **<http://localhost:3000/login>**, and click **Continue
with Google**. Pick your account.

You should land on the dashboard with your own name and photo in the bottom-left
corner instead of "Demo Teacher".

**Your six games will still be there** — the lockdown hasn't happened yet. That's
the next step, and it's deliberately in this order: step 5 needs your account to
exist so it knows who to give the games to.

If Google says the app isn't verified, click **Advanced** → **Go to Mastery
Arcade (unsafe)**. That warning is Google telling you the app hasn't been through
their review — which is expected, because it's yours and it isn't public.

---

## Step 5 — Lock the database down

Same as step 1, different file.

1. Open:
   **<https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new>**
2. Open `supabase/migrations/0003_auth_and_rls.sql`, select all, copy.
3. Paste into the SQL editor and click **Run**.

**What you should see:** a small table listing your games, with your email
address in the "owner" column next to each one. That table is the whole point —
it's the script showing you it handed your games to the right account.

**If instead you see** `No teacher account exists yet, so nothing was changed` —
you skipped step 4. Go and sign in once, then run this again. Nothing was
changed, so there's nothing to undo.

**If your games are missing from that list, or the owner is someone else's
email:** stop and tell me before playing a live game. Don't run anything else.

---

## What changes after all five

Before, teachers and students reached the database with the same key, and that
key could do anything. A student who knew where to look could read every correct
answer straight out of the database, or push the whole class to the next
question.

After, the answers simply aren't reachable from a student's device, and the
buttons that drive the game only work for the teacher who owns it.

Two things worth knowing:

- **Old test players stop working.** Any student rows created while testing
  before today can't answer questions anymore — they were created before players
  had identities. Just join again as a new player; it takes a second.
- **Demo mode is now only for when there's no database.** The "Enter Demo Mode"
  button on the login page only appears when the app has no Supabase connection.
  With your database connected, signing in with Google is the way in.
