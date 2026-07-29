-- ============================================================
-- 0006_audit_fixes.sql — stop two things in the app from lying
-- ============================================================
-- From docs/DB_AUDIT.md, findings F2 and F3. Both are cases where the app
-- shows Amanda a control that does nothing:
--
--   F2  The question editor has a "points" box. Scoring ignored it and gave
--       every question the same 1000 points. Weighting a question did nothing.
--   F3  Sessions carry an auto_advance flag, set to true and never read.
--       advance_if_expired advanced regardless. The behaviour was right; the
--       switch was fiction, so there was no way to turn it off.
--
-- Nothing here changes the shape of a table. Two function bodies are replaced
-- and one column default is corrected. Safe to run twice.
--
-- NOTE ON NUMBERING: the audit doc calls this file 0005_audit_fixes.sql.
-- 0005 was taken by 0005_study_plans.sql first, so this is 0006. Apply it
-- after 0005.

begin;

-- ============================================================
-- F2a. The points scale was wrong, not just ignored
-- ============================================================
-- questions.points defaulted to 100 while scoring hardcoded a base of 1000.
-- Simply reading q.points would quietly divide every existing game's scores
-- by ten. So the scale is being set to 1000 = "a normal question", matching
-- what the game has always actually awarded.
--
-- Because points was never read by anything, a stored value of exactly 100 is
-- the old default rather than a decision anyone made, and is moved to 1000.
-- Any other value was typed on purpose in the editor and is left alone.

alter table questions alter column points set default 1000;

update questions set points = 1000 where points = 100;

-- A question worth nothing, or worth negative points, is never intentional.
-- Anything already out of range is pulled back first, so adding the rule can
-- never fail partway through and leave Amanda staring at a red error.
update questions set points = 1000 where points is null or points <= 0;
update questions set points = 100000 where points > 100000;

alter table questions drop constraint if exists questions_points_sane;
alter table questions add constraint questions_points_sane
  check (points > 0 and points <= 100000);

-- ============================================================
-- F2b. submit_answer honours q.points
-- ============================================================
-- Body is the 0003 version. The only change is `base`: it was a constant
-- 1000, and is now read from the question. The bonus proportions are
-- untouched — speed is still up to 30% of base, streak up to 50% — so a
-- 2000-point question simply scores twice what a 1000-point one does.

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
  base       integer;          -- was: constant integer := 1000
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

  -- THE F2 FIX. coalesce covers rows written before the column had a sane
  -- default; greatest() means a bad value can never make a correct answer
  -- score less than nothing.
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
-- F3. advance_if_expired respects sessions.auto_advance
-- ============================================================
-- Body is the 0002 version with one new check. When auto_advance is off, the
-- timer still runs out on screen but the class waits on the teacher, who
-- moves everyone on with the Next button (skip_phase, untouched by this
-- migration and still teacher-only).
--
-- The check sits after the paused check and before any timer arithmetic, so a
-- session with auto-advance off can never move itself, in any phase.
--
-- Default stays true: Amanda asked for hands-free so she can walk the room.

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

  -- THE F3 FIX. The teacher is driving; leave the session exactly where it is.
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
-- create or replace keeps existing grants, but 0002 and 0003 both restate
-- them after redefining a function. Same habit here, so this file is
-- self-sufficient if it is ever replayed onto a fresh database.

grant execute on function public.submit_answer(uuid, uuid, text) to anon, authenticated;
grant execute on function public.advance_if_expired(uuid)        to anon, authenticated;

-- The teacher needs to be able to flip the switch the host view now shows.
-- Students are unaffected: sessions_owner_all in 0003 already limits writes to
-- the teacher who owns the game, and a student's policy is select-only.
grant update (auto_advance) on sessions to authenticated;

commit;
