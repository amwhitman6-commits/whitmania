-- Mastery Arcade — teacher accounts and row level security
-- ============================================================
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query →
-- paste → Run), the same way 0001 and 0002 were applied.
--
-- BEFORE YOU RUN IT:
--   1. 0002_live_multiplayer.sql must already be applied.
--   2. You must have signed in to Mastery Arcade with Google at least once —
--      this script hands your existing games to that account, and it refuses to
--      run before the account exists rather than leave the games ownerless.
--
-- WHAT IT CHANGES: until now teachers and students reached the database with
-- the same key, and the demo policies from 0001 let that key do anything. A
-- student with dev tools could read every correct answer out of the questions
-- table, or call skip_phase() and drag the class to the next question. After
-- this, teachers reach their own rows and nothing else, and students reach the
-- game only through the handful of functions written for them.
--
-- Safe to re-run: every statement is idempotent.

-- ⚠️ The Google account you sign in to Mastery Arcade with. Your existing games
-- are handed to it. If you use a different address, change it on the next line
-- — it is the only place in this file you may need to edit.
-- (If no account matches, the earliest teacher account is used instead.)

create or replace function pg_temp.backfill_owner()
returns uuid language sql stable as $$
  select coalesce(
    (select id from auth.users
      where lower(email) = lower('amwhitman6@gmail.com')
        and coalesce(is_anonymous, false) = false
      order by created_at limit 1),
    (select id from auth.users
      where coalesce(is_anonymous, false) = false
      order by created_at limit 1)
  );
$$;

-- ============================================================
-- 0. Refuse to run before there's an owner to hand the games to
-- ============================================================
-- Enabling the policies with games.teacher_id still null makes all six games
-- vanish from the dashboard. That looks exactly like data loss, so stop here
-- instead — nothing above this point has changed anything.

do $$
begin
  if pg_temp.backfill_owner() is null then
    raise exception using
      message = 'No teacher account exists yet, so nothing was changed.',
      hint = 'Open Mastery Arcade, sign in with Google once, then run this script again.';
  end if;
end $$;

-- ============================================================
-- 1. Columns
-- ============================================================
-- Every player row now belongs to an auth user. Students get one by signing in
-- anonymously: a real auth.uid() with no account, no password and no school
-- Google login, which is what lets these policies tell one student from another
-- while joining stays "type a code, pick a name".

alter table players add column if not exists user_id uuid;

-- on delete set null, not cascade: removing an old anonymous account should not
-- erase a finished game's scoreboard.
alter table players drop constraint if exists players_user_id_fkey;
alter table players add constraint players_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete set null;

alter table players alter column user_id set default auth.uid();

create index if not exists idx_players_session_user on players(session_id, user_id);

-- ============================================================
-- 2. Backfill — before any policy exists, never after
-- ============================================================

update games   set teacher_id = pg_temp.backfill_owner() where teacher_id is null;
update classes set teacher_id = pg_temp.backfill_owner() where teacher_id is null;

-- ============================================================
-- 3. games.teacher_id becomes real
-- ============================================================

alter table games alter column teacher_id set default auth.uid();
alter table games alter column teacher_id set not null;

alter table games drop constraint if exists games_teacher_id_fkey;
alter table games add constraint games_teacher_id_fkey
  foreign key (teacher_id) references auth.users(id) on delete cascade;

alter table classes alter column teacher_id set default auth.uid();

create index if not exists idx_games_teacher on games(teacher_id, updated_at desc);

-- ============================================================
-- 4. Ownership helpers
-- ============================================================
-- A policy on `players` that queries `players` recurses forever, and a policy
-- that reads another protected table gets that table's policies applied on top.
-- These functions are SECURITY DEFINER so they answer the ownership question
-- once, plainly, without either trap.

create or replace function public.is_game_owner(p_game_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from games g
     where g.id = p_game_id and g.teacher_id = auth.uid()
  );
$$;

create or replace function public.is_session_owner(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from sessions s join games g on g.id = s.game_id
     where s.id = p_session_id and g.teacher_id = auth.uid()
  );
$$;

/** True when this user has already joined that session as a player. */
create or replace function public.is_session_player(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from players p
     where p.session_id = p_session_id and p.user_id = auth.uid()
  );
$$;

create or replace function public.is_my_player(p_player_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from players p
     where p.id = p_player_id and p.user_id = auth.uid()
  );
$$;

create or replace function public.session_is_open(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from sessions s
     where s.id = p_session_id and s.status <> 'completed'
  );
$$;

create or replace function public.is_class_owner(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from classes c
     where c.id = p_class_id and c.teacher_id = auth.uid()
  );
$$;

create or replace function public.can_read_study_plan(p_plan_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from study_plans sp
     where sp.id = p_plan_id
       and (public.is_my_player(sp.player_id) or public.is_session_owner(sp.session_id))
  );
$$;

grant execute on function
  public.is_game_owner(uuid), public.is_session_owner(uuid),
  public.is_session_player(uuid), public.is_my_player(uuid),
  public.session_is_open(uuid), public.is_class_owner(uuid),
  public.can_read_study_plan(uuid)
to anon, authenticated;

-- ============================================================
-- 5. Out with the demo policies
-- ============================================================

do $$
declare t text;
begin
  foreach t in array array['games','concepts','questions','source_documents','sessions',
                           'players','answers','classes','class_students','study_plans',
                           'study_activities']
  loop
    execute format('drop policy if exists "demo_all_%s" on %I', t, t);
  end loop;
end $$;

-- ============================================================
-- 6. The real policies
-- ============================================================
-- Anonymous students carry the `authenticated` role too, so none of this keys
-- off the role name. What separates a teacher from a student is owning the
-- game; what separates one student from another is owning the player row.

-- ---------- games: the teacher's own, and nobody else's ----------

drop policy if exists games_owner_select on games;
create policy games_owner_select on games for select to authenticated
  using (teacher_id = auth.uid());

drop policy if exists games_owner_insert on games;
create policy games_owner_insert on games for insert to authenticated
  with check (teacher_id = auth.uid());

drop policy if exists games_owner_update on games;
create policy games_owner_update on games for update to authenticated
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

drop policy if exists games_owner_delete on games;
create policy games_owner_delete on games for delete to authenticated
  using (teacher_id = auth.uid());

-- ---------- a game's contents follow the game ----------

drop policy if exists concepts_owner_all on concepts;
create policy concepts_owner_all on concepts for all to authenticated
  using (public.is_game_owner(game_id)) with check (public.is_game_owner(game_id));

-- No student policy on purpose. This table holds the correct answers; students
-- reach questions only through get_live_state(), which withholds the answer
-- until the reveal. This is the lock the app-level hiding was standing in for.
drop policy if exists questions_owner_all on questions;
create policy questions_owner_all on questions for all to authenticated
  using (public.is_game_owner(game_id)) with check (public.is_game_owner(game_id));

drop policy if exists source_documents_owner_all on source_documents;
create policy source_documents_owner_all on source_documents for all to authenticated
  using (game_id is not null and public.is_game_owner(game_id))
  with check (game_id is not null and public.is_game_owner(game_id));

-- ---------- sessions ----------
-- The teacher opens and closes them. A student can read the one session they
-- have joined — which is also what lets realtime push phase changes to their
-- device instead of leaving them on a four-second poll.
-- Looking a code up in the first place goes through find_session_by_code().

drop policy if exists sessions_owner_all on sessions;
create policy sessions_owner_all on sessions for all to authenticated
  using (public.is_game_owner(game_id)) with check (public.is_game_owner(game_id));

drop policy if exists sessions_player_select on sessions;
create policy sessions_player_select on sessions for select to authenticated
  using (public.is_session_player(id));

-- ---------- players ----------

-- Your own row, checked directly against the row rather than by looking it up.
-- That distinction matters: joining is `insert ... returning`, and a policy that
-- queries the players table can't see the row the same statement is inserting,
-- so a lookup-based policy would make every join come back empty.
drop policy if exists players_self_select on players;
create policy players_self_select on players for select to authenticated
  using (user_id = auth.uid());

drop policy if exists players_host_select on players;
create policy players_host_select on players for select to authenticated
  using (public.is_session_owner(session_id));

-- The leaderboard is shared by design: everyone in the room can see the scores.
drop policy if exists players_peer_select on players;
create policy players_peer_select on players for select to authenticated
  using (public.is_session_player(session_id));

drop policy if exists players_self_insert on players;
create policy players_self_insert on players for insert to authenticated
  with check (user_id = auth.uid() and public.session_is_open(session_id));

drop policy if exists players_self_update on players;
create policy players_self_update on players for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- answers ----------

drop policy if exists answers_host_select on answers;
create policy answers_host_select on answers for select to authenticated
  using (public.is_session_owner(session_id));

drop policy if exists answers_self_select on answers;
create policy answers_self_select on answers for select to authenticated
  using (public.is_my_player(player_id));

-- ---------- rosters and study plans (not built yet, but not left open) ----------

drop policy if exists classes_owner_all on classes;
create policy classes_owner_all on classes for all to authenticated
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

drop policy if exists class_students_owner_all on class_students;
create policy class_students_owner_all on class_students for all to authenticated
  using (public.is_class_owner(class_id)) with check (public.is_class_owner(class_id));

-- Read-only for now. Study plans will be written by a server-side function when
-- that feature lands, the same way answers are.
drop policy if exists study_plans_read on study_plans;
create policy study_plans_read on study_plans for select to authenticated
  using (public.is_my_player(player_id) or public.is_session_owner(session_id));

drop policy if exists study_activities_read on study_activities;
create policy study_activities_read on study_activities for select to authenticated
  using (public.can_read_study_plan(plan_id));

-- ============================================================
-- 7. Privileges the policies can't express
-- ============================================================
-- A policy can say "only your own row"; it can't say "only these columns of
-- your own row". Without the column grant below, players_self_update would let
-- a student set their own score to a million.

revoke update on players from anon, authenticated;
grant update (display_name, avatar_color) on players to authenticated;

-- Scoring happens in submit_answer() and nowhere else. Nobody writes to this
-- table directly — not to add a row, not to fix one afterwards.
revoke insert, update, delete on answers from anon, authenticated;

-- ============================================================
-- 8. Ownership checks inside the 0002 functions
-- ============================================================
-- The policies above stop the direct reads and writes. These stop the RPCs
-- being used as a way around them. Bodies are otherwise unchanged from
-- 0002_live_multiplayer.sql — do not edit that file, it is already applied.

-- submit_answer: answer as yourself, not as a classmate.
create or replace function public.submit_answer(
  p_player_id       uuid,
  p_question_id     uuid,
  p_selected_answer text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pl players%rowtype;
  s  sessions%rowtype;
  q  questions%rowtype;
  existing answers%rowtype;
  cur_qid uuid;
  base constant integer := 1000;
  limit_ms   integer;
  elapsed_ms integer;
  correct    boolean;
  prior_streak integer;
  new_streak   integer;
  speed  integer;
  streak_b integer;
  pts    integer;
begin
  -- Lock the player row: two taps landing at once must not score twice.
  select * into pl from players where id = p_player_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'player_not_found');
  end if;

  -- You may only answer as yourself. Legacy rows with no user_id can't answer
  -- at all — they were test players from before accounts existed.
  if auth.uid() is null or pl.user_id is distinct from auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'not_your_player');
  end if;

  select * into existing
    from answers
   where player_id = p_player_id and question_id = p_question_id;
  if found then
    return jsonb_build_object(
      'ok', true, 'duplicate', true,
      'isCorrect',   existing.is_correct,
      'pointsEarned', existing.points_earned,
      'speedBonus',  existing.speed_bonus,
      'streakBonus', existing.streak_bonus,
      'timeMs',      existing.time_ms,
      'score',       pl.score,
      'streak',      pl.streak
    );
  end if;

  select * into s from sessions where id = pl.session_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'session_not_found');
  end if;

  select * into q from questions where id = p_question_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'question_not_found');
  end if;

  -- Only the question actually on screen can be answered.
  select id into cur_qid
    from questions
   where game_id = s.game_id
   order by "order", id
   offset s.current_question_index
   limit 1;
  if cur_qid is distinct from p_question_id then
    return jsonb_build_object('ok', false, 'error', 'not_current_question');
  end if;

  if s.status = 'paused' then
    return jsonb_build_object('ok', false, 'error', 'paused');
  end if;

  -- Open during the question, plus one second of grace so an answer sent at
  -- 0.2s remaining isn't thrown away by network latency.
  if not (s.phase = 'question'
          or (s.phase = 'reveal'
              and now() < coalesce(s.phase_started_at, now()) + interval '1 second')) then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;

  limit_ms   := greatest(q.time_limit, 1) * 1000;
  elapsed_ms := least(
                  greatest(
                    (extract(epoch from (now() - coalesce(s.question_started_at, now()))) * 1000)::integer,
                    0),
                  limit_ms);

  correct := lower(btrim(p_selected_answer)) = lower(btrim(q.correct_answer));

  if correct then
    prior_streak := pl.streak;
    speed        := round(base * 0.3 * greatest(0, 1 - elapsed_ms::numeric / limit_ms));
    streak_b     := round(base * least(prior_streak * 0.1, 0.5));
    pts          := base + speed + streak_b;
    new_streak   := pl.streak + 1;
  else
    speed := 0; streak_b := 0; pts := 0; new_streak := 0;
  end if;

  insert into answers (session_id, player_id, question_id, selected_answer,
                       is_correct, time_ms, points_earned, speed_bonus, streak_bonus)
  values (s.id, p_player_id, p_question_id, p_selected_answer,
          correct, elapsed_ms, pts, speed, streak_b)
  on conflict (player_id, question_id) do nothing;

  update players
     set score          = score + pts,
         correct_count  = correct_count + (case when correct then 1 else 0 end),
         total_answered = total_answered + 1,
         streak         = new_streak,
         best_streak    = greatest(best_streak, new_streak)
   where id = p_player_id
  returning * into pl;

  return jsonb_build_object(
    'ok', true, 'duplicate', false,
    'isCorrect',    correct,
    'pointsEarned', pts,
    'speedBonus',   speed,
    'streakBonus',  streak_b,
    'timeMs',       elapsed_ms,
    'score',        pl.score,
    'streak',       pl.streak
  );
end;
$$;

-- Host controls: only the teacher who owns the game may drive the session.
-- This is the hole that let a student call skip_phase() and yank the class
-- forward. advance_if_expired stays open to everyone on purpose — see below.

create or replace function public.start_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_session_owner(p_session_id) then
    raise exception using
      message = 'Only the teacher who owns this game can control the session.',
      errcode = '42501';
  end if;

  update sessions
     set status                 = 'active',
         phase                  = 'question',
         current_question_index = 0,
         question_started_at    = now(),
         phase_started_at       = now(),
         paused_at              = null,
         started_at             = coalesce(started_at, now())
   where id = p_session_id
     and phase = 'lobby';
  return get_live_state(p_session_id);
end;
$$;

create or replace function public.pause_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_session_owner(p_session_id) then
    raise exception using
      message = 'Only the teacher who owns this game can control the session.',
      errcode = '42501';
  end if;

  update sessions
     set status = 'paused', paused_at = now()
   where id = p_session_id
     and status <> 'paused'
     and phase in ('question', 'reveal');
  return get_live_state(p_session_id);
end;
$$;

create or replace function public.resume_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
  held interval;
begin
  if not public.is_session_owner(p_session_id) then
    raise exception using
      message = 'Only the teacher who owns this game can control the session.',
      errcode = '42501';
  end if;

  select * into s from sessions where id = p_session_id for update;
  if not found or s.status <> 'paused' then
    return get_live_state(p_session_id);
  end if;

  held := now() - coalesce(s.paused_at, now());

  update sessions
     set status              = 'active',
         paused_at           = null,
         question_started_at = coalesce(s.question_started_at, now()) + held,
         phase_started_at    = coalesce(s.phase_started_at, now()) + held
   where id = s.id;

  return get_live_state(p_session_id);
end;
$$;

create or replace function public.skip_phase(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
  n integer;
begin
  if not public.is_session_owner(p_session_id) then
    raise exception using
      message = 'Only the teacher who owns this game can control the session.',
      errcode = '42501';
  end if;

  select * into s from sessions where id = p_session_id for update;
  if not found then
    return get_live_state(p_session_id);
  end if;

  select count(*) into n from questions where game_id = s.game_id;

  if s.phase = 'question' then
    update sessions
       set phase = 'reveal', phase_started_at = now(), status = 'active', paused_at = null
     where id = s.id;

  elsif s.phase = 'reveal' then
    if s.current_question_index + 1 >= n then
      perform finish_session(s.id);
    else
      update sessions
         set current_question_index = s.current_question_index + 1,
             phase                  = 'question',
             question_started_at    = now(),
             phase_started_at       = now(),
             status                 = 'active',
             paused_at              = null
       where id = s.id;
    end if;
  end if;

  return get_live_state(p_session_id);
end;
$$;

create or replace function public.end_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_session_owner(p_session_id) then
    raise exception using
      message = 'Only the teacher who owns this game can control the session.',
      errcode = '42501';
  end if;

  perform finish_session(p_session_id);
  return get_live_state(p_session_id);
end;
$$;

-- ============================================================
-- 9. find_session_by_code(code)
-- ============================================================
-- Students no longer read the sessions table, so typing a code has to go
-- through a function. It hands back the one session that code opens and
-- nothing else — the code itself is the only key a student holds.

create or replace function public.find_session_by_code(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
           'id',     s.id,
           'gameId', s.game_id,
           'status', s.status,
           'phase',  s.phase
         )
    from sessions s
   where s.session_code = upper(btrim(p_code))
     and s.status <> 'completed'
   order by s.created_at desc
   limit 1;
$$;

-- ============================================================
-- 10. Grants
-- ============================================================

-- finish_session is internal: advance_if_expired, skip_phase and end_session
-- call it, and they run as the definer so the revoke doesn't stop them. Left
-- exposed it would be an unguarded "end the game now" button for any student.
revoke execute on function public.finish_session(uuid) from anon, authenticated;

grant execute on function public.get_live_state(uuid)            to anon, authenticated;
grant execute on function public.find_session_by_code(text)      to anon, authenticated;
grant execute on function public.submit_answer(uuid, uuid, text) to anon, authenticated;
grant execute on function public.start_session(uuid)             to anon, authenticated;
grant execute on function public.pause_session(uuid)             to anon, authenticated;
grant execute on function public.resume_session(uuid)            to anon, authenticated;
grant execute on function public.skip_phase(uuid)                to anon, authenticated;
grant execute on function public.end_session(uuid)               to anon, authenticated;

-- Deliberately open to everyone, teacher and student alike. It only acts when
-- the server's own clock says the phase is over, so there is nothing to abuse —
-- and a student calling it is what keeps the class moving when the teacher's
-- projector tab has gone to sleep.
grant execute on function public.advance_if_expired(uuid)        to anon, authenticated;

notify pgrst, 'reload schema';

-- ============================================================
-- 11. What you should see
-- ============================================================
-- Every game with your email next to it. If a row says something else, or the
-- list is empty, stop and say so before playing a live game.

select g.title, g.status, u.email as owner
  from games g
  join auth.users u on u.id = g.teacher_id
 order by g.created_at;
