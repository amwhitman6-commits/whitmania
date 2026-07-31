-- ============================================================
-- 0008_settle_on_finish.sql — the last question's answers were never settled
-- ============================================================
-- The bug, as it looks in a classroom: a student answers the final question
-- correctly, well inside the timer, and the reveal tells them "Out of time".
-- Then the results screen counts down "Results in 0s" and never arrives.
--
-- Why. 0006_settle_at_reveal.sql introduced `settled` on answers, which doubles
-- as the row-level-security visibility gate: an unsettled answer is one whose
-- question is still on screen, and RLS refuses to show it. Every function that
-- closes a question therefore has to call settle_answers() first — including
-- finish_session(), which closes the last one.
--
-- 0007_game_status_lifecycle.sql then redefined finish_session() to move the
-- game's status to 'completed' (audit finding F7). It was written against the
-- pre-settle body, so `perform settle_answers(s.id, cur_qid)` silently
-- disappeared when 0007 was applied on top of 0006.
--
-- The result: the final question's answers stay settled = false forever. RLS
-- hides them, so get_live_state() returns myAnswer = null, and the reveal falls
-- back to its "no answer recorded" branch — which reads as "Out of time"
-- whatever the student actually did. The same rows never reach the player's
-- score or streak, so the results screen has nothing to show.
--
-- This is the 0007 body with the settle call put back, so the F7 status work is
-- kept. Nothing else changes.
--
-- Safe to re-run.

create or replace function public.finish_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
  r record;
  cur_qid uuid;
begin
  select * into s from sessions where id = p_session_id;
  if not found then
    return jsonb_build_object('advanced', false, 'reason', 'not_found');
  end if;

  -- Settle the question that is on screen right now, before the session moves
  -- to 'finished'. Restored from 0006_settle_at_reveal.sql. Without this the
  -- last question's answers are invisible to RLS and never reach a score.
  select id into cur_qid from questions where game_id = s.game_id
   order by "order", id offset s.current_question_index limit 1;
  perform settle_answers(s.id, cur_qid);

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
     and s.status <> 'completed';

  -- THE F7 FIX (second half). Same rule: archived stays archived.
  update games g
     set status = 'completed',
         updated_at = now()
   where g.id = s.game_id
     and g.status <> 'archived';

  -- Every student leaves the game with practice already waiting for them.
  -- Runs after settle_answers so the plan is built from the real final scores.
  for r in select id from players where session_id = s.id loop
    perform build_study_plan(r.id);
  end loop;

  return jsonb_build_object('advanced', true, 'phase', 'finished');
end;
$$;

-- ============================================================
-- Repair: sessions that already finished under the broken version
-- ============================================================
-- Any answer still sitting unsettled belongs to a question that has closed —
-- the game is over. Settling them now makes them visible and folds their points
-- into the player, which is what should have happened at the time.

do $$
declare
  a record;
begin
  for a in
    select distinct an.session_id, an.question_id
      from answers an
      join sessions se on se.id = an.session_id
     where an.settled = false
       and se.phase = 'finished'
  loop
    perform settle_answers(a.session_id, a.question_id);
  end loop;
end;
$$;
