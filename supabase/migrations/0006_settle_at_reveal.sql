-- Mastery Arcade — don't tell a student their score until the reveal
-- Run this in the Supabase SQL editor, after 0005.
--
-- The bug: submit_answer updated players.score and players.streak the moment a
-- student tapped an option, and Realtime pushed that straight back to their
-- device. The score in their header ticked up — or their streak dropped to
-- zero — while fifteen seconds were still on the clock. Every student knew
-- whether they were right long before the answer was revealed.
--
-- Hiding those numbers in the browser would not have fixed it: the value still
-- travelled to the device, so it stayed one dev-tools panel away, and the
-- reveal is meant to be the moment everyone finds out together.
--
-- The fix: an answer is *recorded* immediately, with its points worked out from
-- the server clock exactly as before, but it is not *settled* onto the player
-- until the question closes. Nothing about the outcome leaves the database
-- until the whole class reaches the reveal at the same time.
--
-- Safe to re-run.

-- ============================================================
-- Columns
-- ============================================================
-- settled doubles as the visibility gate: an unsettled answer is one whose
-- question is still on screen, and the RLS policy below refuses to show it.

alter table answers add column if not exists settled boolean not null default true;

-- Anything already in the table predates this change and has been applied.
update answers set settled = true where settled is null;

create index if not exists idx_answers_unsettled
  on answers(session_id, question_id) where settled = false;

-- ============================================================
-- settle_answers(session_id, question_id)
-- ============================================================
-- Applies every held answer for one question to its player, in one pass.
-- Called whenever a question stops being the live one — timer expiry, the
-- teacher skipping ahead, or the game ending mid-question.

create or replace function public.settle_answers(p_session_id uuid, p_question_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer := 0;
begin
  if p_question_id is null then return 0; end if;

  -- players.streak still holds the value from before this question, which is
  -- exactly what the new streak has to be built from.
  update players p
     set score          = p.score + a.points_earned,
         correct_count  = p.correct_count + (case when a.is_correct then 1 else 0 end),
         total_answered = p.total_answered + 1,
         streak         = case when a.is_correct then p.streak + 1 else 0 end,
         best_streak    = greatest(p.best_streak,
                                   case when a.is_correct then p.streak + 1 else 0 end)
    from answers a
   where a.player_id  = p.id
     and a.session_id = p_session_id
     and a.question_id = p_question_id
     and a.settled = false;

  update answers
     set settled = true
   where session_id = p_session_id
     and question_id = p_question_id
     and settled = false;

  get diagnostics n = row_count;
  return n;
end;
$$;

-- ============================================================
-- submit_answer — records, but no longer reveals
-- ============================================================
-- Scoring is unchanged and still measured against the server's own
-- question_started_at. The difference is what comes back: an acknowledgement,
-- not a verdict. The browser is told the answer was accepted and nothing more.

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
  speed  integer;
  streak_b integer;
  pts    integer;
begin
  select * into pl from players where id = p_player_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'player_not_found');
  end if;

  -- Only the student themselves may answer for this player.
  if pl.user_id is not null and pl.user_id <> auth.uid() then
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
  if not found then return jsonb_build_object('ok', false, 'error', 'session_not_found'); end if;

  select * into q from questions where id = p_question_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'question_not_found'); end if;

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
-- Leaving the question phase settles it
-- ============================================================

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

    if q.id is null then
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

  return jsonb_build_object('advanced', false, 'reason', s.phase);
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
  cur_qid uuid;
begin
  select * into s from sessions where id = p_session_id for update;
  if not found then return get_live_state(p_session_id); end if;
  if not public.is_session_owner(p_session_id) then
    return jsonb_build_object('found', false, 'error', 'not_yours');
  end if;

  select count(*) into n from questions where game_id = s.game_id;
  select id into cur_qid from questions where game_id = s.game_id
   order by "order", id offset s.current_question_index limit 1;

  if s.phase = 'question' then
    perform settle_answers(s.id, cur_qid);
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

-- Ending a game mid-question must not silently bin the answers already given.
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

  for r in select id from players where session_id = s.id loop
    perform build_study_plan(r.id);
  end loop;

  return jsonb_build_object('advanced', true, 'phase', 'finished');
end;
$$;

-- ============================================================
-- get_live_state — hands back the caller's own result, at the reveal
-- ============================================================
-- Students still need to learn how they did. They learn it here, from the same
-- call that flips everyone to the reveal, rather than from the reply to their
-- own tap fifteen seconds earlier.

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
  mine jsonb := null;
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
    opts := '{}'::text[];
  elsif q.type = 'true_false' then
    select array_agg(o order by (lower(o) = 'true') desc, o) into opts
      from unnest(array[q.correct_answer] || coalesce(q.distractors, '{}'::text[])) as t(o);
  else
    select array_agg(o order by md5(q.id::text || o)) into opts
      from unnest(array[q.correct_answer] || coalesce(q.distractors, '{}'::text[])) as t(o);
  end if;

  -- Only once the answer is settled, and only ever the caller's own.
  if s.phase in ('reveal', 'leaderboard', 'finished') and q.id is not null then
    select jsonb_build_object(
             'selectedAnswer', a.selected_answer,
             'isCorrect',      a.is_correct,
             'pointsEarned',   a.points_earned,
             'speedBonus',     a.speed_bonus,
             'streakBonus',    a.streak_bonus)
      into mine
      from answers a
      join players p on p.id = a.player_id
     where a.question_id = q.id
       and a.session_id  = s.id
       and p.user_id     = auth.uid()
       and a.settled     = true
     limit 1;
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
    'myAnswer',             mine,
    'questionStartedAt',    s.question_started_at,
    'phaseStartedAt',       s.phase_started_at,
    'pausedAt',             s.paused_at,
    'revealSeconds',        s.reveal_seconds,
    'serverNow',            now()
  );
end;
$$;

-- ============================================================
-- An unsettled answer is invisible, even to the student who gave it
-- ============================================================

drop policy if exists answers_self_select on answers;
create policy answers_self_select on answers for select to authenticated
  using (public.is_my_player(player_id) and settled = true);

grant execute on function public.settle_answers(uuid, uuid) to authenticated;
revoke execute on function public.settle_answers(uuid, uuid) from anon;

notify pgrst, 'reload schema';
