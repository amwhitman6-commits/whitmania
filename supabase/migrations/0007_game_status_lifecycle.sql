-- ============================================================
-- 0007_game_status_lifecycle.sql — make the games-list filters mean something
-- ============================================================
-- From docs/DB_AUDIT.md finding F7. games.status has six legal values and
-- nothing ever moved a game between them, so every game sat on 'draft' or
-- 'ready' forever and the filter chips on My Games had permanently empty
-- buckets.
--
-- Hosting a game now marks it live, and finishing it marks it completed. Both
-- happen inside the existing session functions rather than in the browser, so
-- closing the laptop mid-lesson can't strand a game on 'live'.
--
-- Archiving (the delete action) is deliberately NOT here: a teacher archiving
-- a game is a plain update on a row they own, which 0003's games_owner_all
-- policy already allows.
--
-- Safe to run twice. Apply after 0006.

begin;

-- ============================================================
-- start_session — also marks the game live
-- ============================================================
-- Body is the 0003 version (ownership check included) plus the games update.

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

  -- THE F7 FIX (first half). An archived game stays archived: hosting one
  -- shouldn't quietly pull it back into the main list.
  update games g
     set status = 'live',
         updated_at = now()
    from sessions s
   where s.id = p_session_id
     and g.id = s.game_id
     and g.status <> 'archived';

  return get_live_state(p_session_id);
end;
$$;

-- ============================================================
-- finish_session — also marks the game completed
-- ============================================================
-- Body is the 0005 version (play_count, avg_accuracy and study-plan building
-- all preserved) plus the games status update.

create or replace function public.finish_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sessions%rowtype;
  r record;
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
     and s.status <> 'completed';

  -- THE F7 FIX (second half). Same rule: archived stays archived.
  update games g
     set status = 'completed',
         updated_at = now()
   where g.id = s.game_id
     and g.status <> 'archived';

  -- Every student leaves the game with practice already waiting for them.
  for r in select id from players where session_id = s.id loop
    perform build_study_plan(r.id);
  end loop;

  return jsonb_build_object('advanced', true, 'phase', 'finished');
end;
$$;

-- ============================================================
-- Grants
-- ============================================================
-- Restated so this file stands on its own if replayed. finish_session stays
-- internal — 0003 revoked it deliberately, and only the other session
-- functions call it.

grant execute on function public.start_session(uuid) to anon, authenticated;
revoke execute on function public.finish_session(uuid) from anon, authenticated;

commit;
