-- Mastery Arcade — live multiplayer
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query →
-- paste → Run), the same way 0001_initial_schema.sql was applied.
--
-- What this adds: the server-side half of real-time hosting. The browser is
-- never trusted with timing, scoring, or "whose turn is it" — thirty
-- Chromebooks with thirty slightly-wrong clocks all read the same answer from
-- Postgres instead.
--
-- Safe to re-run: every statement is idempotent.

-- ============================================================
-- Columns
-- ============================================================
-- question_started_at (already in 0001) is when the *current question's* timer
-- started, and never moves while that question is up — scoring measures
-- against it. phase_started_at is when the *current phase* started, so the
-- 7-second reveal has its own clock without disturbing the question clock.

alter table sessions add column if not exists phase_started_at timestamptz;
alter table sessions add column if not exists paused_at         timestamptz;
alter table sessions add column if not exists reveal_seconds    integer not null default 7;

-- ============================================================
-- get_live_state(session_id)
-- ============================================================
-- The single source of truth every device polls and re-reads on every phase
-- change. Returns the question, the answer options in a FIXED order, and the
-- server's own clock so each device can compute its own countdown.
--
-- Answer options are ordered by md5(question_id || option) — stable forever,
-- identical on the projector and on every student device, and unrelated to
-- which option is correct. Nothing shuffles between renders.
--
-- correct_answer is withheld until the reveal phase.
--
-- ⚠️ Answer-hiding here is app-level only, and so is host-control protection.
-- The demo RLS policies from 0001 give teachers and students the same anon
-- key, so a student with dev tools can still read the questions table directly
-- or call skip_phase() on their own session. Both holes close the same way:
-- teacher auth, so the two roles stop sharing one key. Until then this stops
-- casual peeking (nothing incriminating is ever sent to a student's browser),
-- not a determined one. See docs/ROADMAP.md.

create or replace function public.get_live_state(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
  q questions%rowtype;
  n integer;
  opts text[];
begin
  select * into s from sessions where id = p_session_id;
  if not found then
    return jsonb_build_object('found', false);
  end if;

  select count(*) into n from questions where game_id = s.game_id;

  select * into q
    from questions
   where game_id = s.game_id
   order by "order", id
   offset s.current_question_index
   limit 1;

  if q.id is null then
    opts := null;
  elsif q.type in ('fill_blank', 'short_answer') then
    opts := '{}'::text[];                       -- free-text: no options to show
  elsif q.type = 'true_false' then
    select array_agg(o order by (lower(o) = 'true') desc, o) into opts
      from unnest(array[q.correct_answer] || coalesce(q.distractors, '{}'::text[])) as t(o);
  else
    select array_agg(o order by md5(q.id::text || o)) into opts
      from unnest(array[q.correct_answer] || coalesce(q.distractors, '{}'::text[])) as t(o);
  end if;

  return jsonb_build_object(
    'found',                true,
    'sessionId',            s.id,
    'sessionCode',          s.session_code,
    'gameId',               s.game_id,
    'gameTitle',            (select title from games where id = s.game_id),
    'status',               s.status,
    'phase',                s.phase,
    'currentQuestionIndex', s.current_question_index,
    'questionCount',        n,
    'questionId',           q.id,
    'questionText',         q.question_text,
    'questionType',         q.type,
    'timeLimit',            q.time_limit,
    'options',              opts,
    'correctAnswer',        case when s.phase in ('reveal','leaderboard','finished')
                                 then q.correct_answer end,
    'questionStartedAt',    s.question_started_at,
    'phaseStartedAt',       s.phase_started_at,
    'pausedAt',             s.paused_at,
    'revealSeconds',        s.reveal_seconds,
    'serverNow',            now()
  );
end;
$$;

-- ============================================================
-- finish_session(session_id)
-- ============================================================
-- Ends the game and folds the results back into the game's own stats, so the
-- teacher dashboard shows real play counts and accuracy instead of zeros.

create or replace function public.finish_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
begin
  select * into s from sessions where id = p_session_id;
  if not found then
    return jsonb_build_object('advanced', false, 'reason', 'not_found');
  end if;

  update sessions
     set phase            = 'finished',
         status           = 'completed',
         paused_at        = null,
         ended_at         = coalesce(ended_at, now()),
         phase_started_at = now()
   where id = s.id;

  update games g
     set play_count   = g.play_count + 1,
         avg_accuracy = (
           select round(avg(case when a.is_correct then 100 else 0 end), 1)
             from answers a
             join questions qq on qq.id = a.question_id
            where qq.game_id = g.id
         )
   where g.id = s.game_id
     and s.status <> 'completed';               -- don't double-count re-runs

  return jsonb_build_object('advanced', true, 'phase', 'finished');
end;
$$;

-- ============================================================
-- advance_if_expired(session_id)
-- ============================================================
-- Amanda's auto-advance: question times out → reveal → 7 seconds later the
-- next question, with no teacher click anywhere in the loop.
--
-- Any device may call this, as often as it likes. `select ... for update`
-- serializes callers and each one re-reads the row after taking the lock, so
-- when thirty Chromebooks hit zero at the same instant, exactly one advances
-- and the other twenty-nine are told "already handled".

create or replace function public.advance_if_expired(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
  q questions%rowtype;
  n integer;
  deadline timestamptz;
begin
  select * into s from sessions where id = p_session_id for update;
  if not found then
    return jsonb_build_object('advanced', false, 'reason', 'not_found');
  end if;

  if s.status = 'paused' then
    return jsonb_build_object('advanced', false, 'reason', 'paused');
  end if;

  select count(*) into n from questions where game_id = s.game_id;

  if s.phase = 'question' then
    select * into q
      from questions
     where game_id = s.game_id
     order by "order", id
     offset s.current_question_index
     limit 1;

    if q.id is null then                        -- ran off the end of the game
      return finish_session(s.id);
    end if;

    deadline := coalesce(s.question_started_at, now()) + make_interval(secs => q.time_limit);
    if now() < deadline then
      return jsonb_build_object('advanced', false, 'reason', 'running');
    end if;

    update sessions set phase = 'reveal', phase_started_at = now() where id = s.id;
    return jsonb_build_object('advanced', true, 'phase', 'reveal');

  elsif s.phase = 'reveal' then
    deadline := coalesce(s.phase_started_at, now())
                + make_interval(secs => coalesce(s.reveal_seconds, 7));
    if now() < deadline then
      return jsonb_build_object('advanced', false, 'reason', 'revealing');
    end if;

    if s.current_question_index + 1 >= n then
      return finish_session(s.id);
    end if;

    update sessions
       set current_question_index = s.current_question_index + 1,
           phase                  = 'question',
           question_started_at    = now(),
           phase_started_at       = now()
     where id = s.id;

    return jsonb_build_object('advanced', true, 'phase', 'question',
                              'index', s.current_question_index + 1);
  end if;

  -- lobby / leaderboard / finished: nothing to expire
  return jsonb_build_object('advanced', false, 'reason', s.phase);
end;
$$;

-- ============================================================
-- submit_answer(player_id, question_id, selected_answer)
-- ============================================================
-- Scoring happens here, never in the browser. Elapsed time is measured from
-- the server's own question_started_at, so a student can't win the speed bonus
-- by setting their laptop clock back.
--
-- Mirrors calculateScore() in src/lib/utils.ts exactly:
--   1000 base + up to 300 speed + up to 500 streak; wrong answers score 0.
-- The streak bonus uses the streak *before* this answer, matching the TS.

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

-- ============================================================
-- Host controls
-- ============================================================
-- All of these set timestamps with the database's now(), never the teacher's
-- laptop clock, so every student is measured against the same instant.

create or replace function public.start_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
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
  update sessions
     set status = 'paused', paused_at = now()
   where id = p_session_id
     and status <> 'paused'
     and phase in ('question', 'reveal');
  return get_live_state(p_session_id);
end;
$$;

-- Resume rolls both clocks forward by however long the pause lasted, so a
-- question paused with 8 seconds left resumes with 8 seconds left.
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

-- The teacher's manual "skip ahead" — same transitions as advance_if_expired
-- but without waiting for the clock.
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
  perform finish_session(p_session_id);
  return get_live_state(p_session_id);
end;
$$;

-- ============================================================
-- Grants
-- ============================================================
-- Students and teachers both reach the database with the anon key during the
-- demo phase. These functions are the safe surface they're allowed to use.

grant execute on function public.get_live_state(uuid)          to anon, authenticated;
grant execute on function public.advance_if_expired(uuid)      to anon, authenticated;
grant execute on function public.finish_session(uuid)          to anon, authenticated;
grant execute on function public.submit_answer(uuid, uuid, text) to anon, authenticated;
grant execute on function public.start_session(uuid)           to anon, authenticated;
grant execute on function public.pause_session(uuid)           to anon, authenticated;
grant execute on function public.resume_session(uuid)          to anon, authenticated;
grant execute on function public.skip_phase(uuid)              to anon, authenticated;
grant execute on function public.end_session(uuid)             to anon, authenticated;

-- Tell PostgREST to pick up the new functions immediately.
notify pgrst, 'reload schema';
