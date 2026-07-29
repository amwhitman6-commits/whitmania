# Agent Prompt: Phase 4 — Teacher Accounts & Database Lockdown

Repo: `/Users/amandawhitman/mastery-arcade/whitmania`
Branch: `docs/salvage-and-recovery-plan`

## Status going in

Phase 3 (real live multiplayer) is **code-complete but not yet verified end to end**, because the
database functions it depends on have not been installed. Handle this first.

- ✅ `src/lib/live.ts`, `src/lib/use-live-session.ts`, `src/lib/use-client-value.ts` written
- ✅ `dashboard/games/[id]/live`, `play/[code]`, `join` all ported off mock data
- ✅ Production build passes; `npm run lint` is 0 errors / 4 warnings
- ✅ Verified against the real database: session creation, code lookup, student join
- ❌ **`supabase/migrations/0002_live_multiplayer.sql` has NOT been applied.** Probe with a
  `get_live_state` RPC call — a 404 `PGRST202` means it's still missing. Amanda must paste it into
  the [SQL editor](https://supabase.com/dashboard/project/jwvgcsnucivrfofolegn/sql/new); no
  credential on this machine can create functions.
- ❌ Auto-advance, pause, and server-side scoring are therefore **unverified**. Verify them before
  building anything new — do not assume they work.

## What you're building

Real teacher sign-in, real student identity, and Row Level Security that actually separates the two.

Right now teachers and students reach Supabase with the same anon key, and the demo RLS policies
(`demo_all_*`, `using (true) with check (true)`) let that key do anything. Two concrete holes:

1. A student with dev tools can `select * from questions` and read every correct answer.
2. A student can call `skip_phase(session_id)` and yank the class to the next question.

`get_live_state()` withholds the correct answer until the reveal, so nothing incriminating is ever
*sent* to a student's browser — but that's a curtain, not a lock. Both holes close the same way:
stop the two roles sharing one key.

## Architecture

**Teachers: Google OAuth.** Supabase Auth, Google provider.

**Students: Supabase anonymous sign-in.** This is the key decision. Every student gets a real
`auth.uid()` without an account, a password, or a school Google login — so RLS can tell a teacher
from a student, and a student from *another* student, while joining stays "type a code, pick a
name." It also means the pilot is not blocked on the district's answer about third-party Google
access (see `docs/IT_EMAIL_DRAFT.md`).

**Policy shape:**

| Table | Teacher | Student |
|---|---|---|
| `games`, `concepts`, `source_documents` | own rows only (`teacher_id = auth.uid()`, children via parent game) | no direct access |
| `questions` | own games only | **no direct access** — reaches them only through `get_live_state()` |
| `sessions` | own games only | no direct table access; code lookup moves to a `find_session_by_code()` RPC |
| `players` | read players in own sessions | insert/update **only their own row** (`user_id = auth.uid()`) |
| `answers` | read all for own games | read own only; inserts go **only** through `submit_answer()` |

The SECURITY DEFINER functions from 0002 keep working — that's the point. They're the narrow,
audited surface students are allowed to touch, and they bypass RLS by design.

**Harden the 0002 functions while you're here** (new migration, don't edit 0002 in place):

- `submit_answer` — verify `players.user_id = auth.uid()`; reject otherwise. Stops answering as a classmate.
- `start_session` / `pause_session` / `resume_session` / `skip_phase` / `end_session` — verify the
  caller owns the session's game. Closes hole #2.
- `advance_if_expired` — leave open to everyone. It's conditional on the server clock, so it can't
  be abused, and students calling it is the fallback that keeps a class moving when the teacher's
  tab is asleep.

## Files to change

1. **`src/lib/supabase.ts`** — currently one module-level browser singleton. Split for SSR cookie
   sessions: `supabase/client.ts` (browser), `supabase/server.ts` (server components + route
   handlers), plus root `middleware.ts` to refresh the session cookie. Needs `@supabase/ssr`
   (not currently a dependency; only `@supabase/supabase-js` is installed).
2. **`src/app/login/page.tsx`** — the Google button is a fake; `handleDemoLogin` just
   `router.push("/dashboard")`. Wire `signInWithOAuth({ provider: "google" })`.
3. **`src/app/auth/callback/route.ts`** — new. `exchangeCodeForSession`.
4. **`src/app/dashboard/layout.tsx`** — real teacher name/avatar, sign-out.
5. **`src/lib/db.ts`** — `mapGame` hardcodes `teacherId: row.teacher_id ?? "demo-teacher"`;
   `createGame`/`saveGeneratedGame` never set `teacher_id`. Set it from the session.
6. **`src/app/play/[code]/page.tsx`** and **`src/lib/live.ts`** — `signInAnonymously()` before
   joining; store `user_id` on the player row. Keep the existing `localStorage` player-id rejoin
   path working (a refreshed Chromebook must not create a second player).
7. **`supabase/migrations/0003_auth_and_rls.sql`** — new.

## Migration 0003 — order matters

1. `alter table players add column user_id uuid references auth.users(id)`
2. Backfill `games.teacher_id` — **all 6 existing games have `teacher_id = null`** and will vanish
   from Amanda's dashboard the moment the policies land. Get her user id after her first Google
   sign-in, then backfill before enabling policies.
3. `alter table games alter column teacher_id set default auth.uid()`, then `set not null` + FK
4. Drop the eleven `demo_all_*` policies
5. Create the real policies
6. `revoke insert on answers from anon, authenticated` (force everything through `submit_answer`)
7. Re-`grant execute` on the RPCs; `notify pgrst, 'reload schema'`

Amanda applies this the same way — paste into the SQL editor. Give her the click-by-click.

## Manual steps only Amanda can do

Flag these early; they gate your verification.

1. **Google Cloud Console** — create an OAuth 2.0 Client ID (Web application), authorized redirect
   URI `https://jwvgcsnucivrfofolegn.supabase.co/auth/v1/callback`.
2. **Supabase Dashboard → Authentication → Providers → Google** — paste client ID + secret, enable.
3. **Supabase Dashboard → Authentication → Providers → Anonymous** — enable anonymous sign-ins
   (off by default).
4. Run migrations 0002 (if still pending) and 0003.

She is not technical — give numbered clicks and direct links, and never ask her to paste a secret
into chat.

## Verification

Don't declare done without all six:

1. Teacher signs in with Google, lands on `/dashboard`, sees her 6 games.
2. `/dashboard/**` redirects to `/login` when signed out.
3. A second teacher account sees **zero** games — not Amanda's.
4. In an incognito window, a student joins by code and plays a full game: synced questions, timer,
   reveal, 7-second auto-advance, pause, scoring.
5. From that student's console, `supabase.from("questions").select("*")` returns **0 rows or a
   permission error** — and `supabase.rpc("skip_phase", ...)` is **rejected**. This is the whole
   point of the phase; test it explicitly.
6. `npm run build` and `npm run lint` stay clean (0 errors).

## Build order

1. Get 0002 applied; verify Phase 3 actually works before touching anything
2. `@supabase/ssr` + client/server split + middleware
3. Google OAuth: login → callback → dashboard → sign-out
4. Anonymous auth for students; `players.user_id`
5. Migration 0003: backfill, then policies, then RPC ownership checks
6. Verify all six above

## Gotchas

- **Backfill before policies.** Enable RLS first and Amanda's games disappear; it looks like data
  loss and it will scare her.
- **Anonymous users are real rows in `auth.users`.** They accumulate. Note a cleanup job for later;
  don't build it now.
- **The demo-fallback pattern in `db.ts` is load-bearing.** Every function returns demo data when
  Supabase isn't configured. Keep it — it's how the app stays runnable without a backend.
- **`middleware.ts` must not block `/join`, `/play/**`, or `/auth/**`.** Locking students out of
  the game is the easiest mistake to make here.
- Don't edit `0002_live_multiplayer.sql` in place — it may already be applied by the time you run.
