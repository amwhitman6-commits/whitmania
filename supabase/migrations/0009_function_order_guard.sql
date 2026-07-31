-- ============================================================
-- 0009_function_order_guard.sql — settle the two 0006 files' argument
-- ============================================================
-- Run this in the Supabase SQL editor, after 0008. Safe to run twice.
--
-- THE PROBLEM
--
-- Two migrations are both numbered 0006, and both redefine submit_answer and
-- advance_if_expired:
--
--   0006_audit_fixes.sql       fixed DB_AUDIT F2 (scoring reads questions.points
--                              instead of a hardcoded 1000) and F3 (auto-advance
--                              respects the sessions.auto_advance switch).
--
--   0006_settle_at_reveal.sql  stopped a student's device learning whether they
--                              were right before the class reached the reveal.
--
-- Neither file knows about the other. Applied in filename order, "audit_fixes"
-- sorts before "settle_at_reveal", so settle_at_reveal's bodies win — and those
-- bodies were written from the pre-audit code. The result is that installing
-- this repo from scratch silently throws away both audit fixes: every question
-- scores 1000 again regardless of its points value, and the auto-advance toggle
-- in the host view goes back to being decorative.
--
-- Which body is live on any given database depends on the order the files were
-- pasted by hand, which the repo cannot know. This file removes the question by
-- being the last word on both functions.
--
-- 0008_settle_on_finish.sql did exactly this for finish_session. Nobody did it
-- for these two.
--
-- WHAT THIS FILE IS
--
-- submit_answer       = the settle_at_reveal body, with F2's `base` restored.
-- advance_if_expired  = the settle_at_reveal body, with F3's check restored.
--
-- Nothing else changes. No table is altered, no data is touched — in
-- particular the questions.points backfill in 0006_audit_fixes is deliberately
-- NOT repeated here, because re-running it would overwrite any question Amanda
-- has since deliberately set to 100.

begin;

-- ============================================================
-- submit_answer — records the answer, reveals nothing, honours q.points
-- ============================================================
-- Scoring is measured against the server's own question_started_at, and the
-- answer is held unsettled until settle_answers() releases it at the reveal.
-- The reply is an acknowledgement, never a verdict.
--
-- Merge note: the two 0006 files disagreed on the ownership check as well.
-- audit_fixes was the stricter of the two and is what's kept here — a player
-- row whose user_id is null predates accounts and cannot answer. Legitimate
-- players always have one, because 0003 gave players.user_id a default of
-- auth.uid(), and that includes anonymous guests.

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
  base       integer;          -- F2: read from the question, not hardcoded
  limit_ms   integer;
  elapsed_ms integer;
  correct    boolean;
  prior_streak integer;
  speed  integer;
  streak_b integer;
  pts    integer;
begin
  -- Lock the player row: two taps landing at once must not score twice.
  select * into pl from players where id = p_player_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'player_not_found');
  end if;

  if auth.uid() is null or pl.user_id is distinct from auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'not_your_player');
  end if;

  select * into existing
    from answers
   where player_id = p_player_id and question_id = p_question_id;
  if found then
    -- Already answered. Say so, and still give nothing away.
    return jsonb_build_object('ok', true, 'duplicate', true, 'accepted', true);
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

  -- F2. coalesce covers rows written before the column had a sane default;
  -- greatest() means a bad value can never score less than nothing. The bonus
  -- proportions are untouched — speed up to 30% of base, streak up to 50% —
  -- so a 2000-point question scores twice what a 1000-point one does.
  base := greatest(coalesce(q.points, 1000), 0);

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
  else
    speed := 0; streak_b := 0; pts := 0;
  end if;

  -- Held, not applied. settle_answers() releases it at the reveal.
  insert into answers (session_id, player_id, question_id, selected_answer,
                       is_correct, time_ms, points_earned, speed_bonus, streak_bonus, settled)
  values (s.id, p_player_id, p_question_id, p_selected_answer,
          correct, elapsed_ms, pts, speed, streak_b, false)
  on conflict (player_id, question_id) do nothing;

  return jsonb_build_object('ok', true, 'duplicate', false, 'accepted', true);
end;
$$;

-- ============================================================
-- advance_if_expired — settles the question, and only if it's driving
-- ============================================================
-- Leaving the question phase settles every held answer for it, so the class
-- finds out together. With auto_advance off the timer still runs out on
-- screen, but the session waits for the teacher's Next button (skip_phase,
-- which settles on its own and is unaffected by this file).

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

  -- F3. The teacher is driving; leave the session exactly where it is. This
  -- sits before any timer arithmetic, so a session with auto-advance off can
  -- never move itself, in any phase.
  if not coalesce(s.auto_advance, true) then
    return jsonb_build_object('advanced', false, 'reason', 'auto_advance_off');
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

    -- The moment the class finds out together.
    perform settle_answers(s.id, q.id);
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
-- Grants
-- ============================================================
-- create or replace keeps existing grants, but every migration since 0002
-- restates them so the file stands on its own if replayed onto a fresh
-- database. Same habit here.

grant execute on function public.submit_answer(uuid, uuid, text) to anon, authenticated;
grant execute on function public.advance_if_expired(uuid)        to anon, authenticated;

-- The teacher needs to be able to flip the switch the host view shows.
grant update (auto_advance) on sessions to authenticated;

commit;

notify pgrst, 'reload schema';

-- ============================================================
-- Did it work?
-- ============================================================
-- Run this on its own afterwards. Every column should say true.
--
--   select
--     prosrc like '%q.points%'            as scoring_reads_points,
--     prosrc like '%settled%'             as scoring_waits_for_reveal
--   from pg_proc where proname = 'submit_answer';
--
--   select
--     prosrc like '%auto_advance%'        as respects_the_toggle,
--     prosrc like '%settle_answers%'      as settles_on_the_way_out
--   from pg_proc where proname = 'advance_if_expired';
