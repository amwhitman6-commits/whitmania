-- Mastery Arcade — study plans, activities, and the gradebook
-- Run this in the Supabase SQL editor, the same way as the earlier files.
--
-- What this adds: the half of the product Amanda cares most about after the
-- game itself — what a student does with the concepts they just got wrong, and
-- what the teacher can see about it.
--
-- Design note: game scores are tamper-proof because the server times and marks
-- every answer. Study activities are *practice*. Flashcards and matching hand
-- the answers to the device by necessity — you cannot study a flashcard whose
-- back is hidden. The retry quiz is the one that counts, so it keeps the same
-- server-side marking the live game uses.
--
-- Safe to re-run: every statement is idempotent.

-- ============================================================
-- Columns
-- ============================================================

alter table study_plans      add column if not exists game_id    uuid references games(id) on delete cascade;
alter table study_activities add column if not exists score      integer;
alter table study_activities add column if not exists max_score  integer;
alter table study_activities add column if not exists attempts   integer not null default 0;
alter table study_activities add column if not exists updated_at timestamptz not null default now();

-- One plan per player, one activity per mode per plan.
create unique index if not exists uq_study_plan_player   on study_plans(player_id);
create unique index if not exists uq_study_activity_mode on study_activities(plan_id, mode);
create index if not exists idx_study_plans_game          on study_plans(game_id);

-- ============================================================
-- Ownership helpers
-- ============================================================
-- Defined first because the policies at the bottom are checked at creation
-- time, unlike function bodies.

create or replace function public.is_player_teacher(p_player_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from players p
      join sessions s on s.id = p.session_id
      join games g    on g.id = s.game_id
     where p.id = p_player_id and g.teacher_id = auth.uid()
  );
$$;

create or replace function public.is_my_activity(p_activity_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from study_activities a
      join study_plans sp on sp.id = a.plan_id
      join players p      on p.id = sp.player_id
     where a.id = p_activity_id and p.user_id = auth.uid()
  );
$$;

-- ============================================================
-- build_study_plan(player_id)
-- ============================================================
-- Works out what a student got wrong and builds their practice from it.
-- Idempotent: re-running refreshes the plan without duplicating activities or
-- wiping progress they've already made.

create or replace function public.build_study_plan(p_player_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  pl players%rowtype;
  s  sessions%rowtype;
  v_plan_id uuid;
  weak text[];
  answered integer;
  correct  integer;
  mastery  numeric;
  missed_q jsonb;
  cards    jsonb;
  pairs    jsonb;
begin
  select * into pl from players where id = p_player_id;
  if not found then return null; end if;
  select * into s from sessions where id = pl.session_id;
  if not found then return null; end if;

  -- Concepts behind the questions this student missed, worst first.
  select coalesce(array_agg(t.concept_tag order by t.misses desc), '{}')
    into weak
  from (
    select q.concept_tag, count(*) as misses
      from answers a
      join questions q on q.id = a.question_id
     where a.player_id = p_player_id
       and a.is_correct = false
       and q.concept_tag is not null
     group by q.concept_tag
  ) t;

  select count(*), count(*) filter (where is_correct)
    into answered, correct
    from answers where player_id = p_player_id;

  mastery := case when answered > 0 then round(correct::numeric * 100 / answered, 1) else 0 end;

  insert into study_plans (session_id, player_id, game_id, weak_concepts, mastery_score)
  values (s.id, p_player_id, s.game_id, weak, mastery)
  on conflict (player_id) do update
    set weak_concepts = excluded.weak_concepts,
        mastery_score = excluded.mastery_score,
        game_id       = excluded.game_id
  returning id into v_plan_id;

  -- ---------- retry quiz: exactly what they got wrong ----------
  -- Correct answers are deliberately withheld; this one is marked server-side.
  select coalesce(jsonb_agg(jsonb_build_object(
           'questionId',   q.id,
           'questionText', q.question_text,
           'conceptTag',   q.concept_tag,
           'options',      (select coalesce(jsonb_agg(o order by md5(q.id::text || o)), '[]'::jsonb)
                              from unnest(array[q.correct_answer] || coalesce(q.distractors,'{}')) o)
         ) order by q."order"), '[]'::jsonb)
    into missed_q
  from answers a
  join questions q on q.id = a.question_id
 where a.player_id = p_player_id and a.is_correct = false;

  -- ---------- flashcards: the concepts, then the missed questions ----------
  select coalesce(jsonb_agg(c), '[]'::jsonb) into cards from (
    select jsonb_build_object('front', k.term, 'back', k.definition, 'tag', k.term) as c
      from concepts k
     where k.game_id = s.game_id
       and (cardinality(weak) = 0 or k.term = any(weak) or k.tags && weak)
     order by k.term
  ) x;

  cards := cards || (
    select coalesce(jsonb_agg(jsonb_build_object(
             'front', q.question_text, 'back', q.correct_answer, 'tag', q.concept_tag)), '[]'::jsonb)
      from answers a join questions q on q.id = a.question_id
     where a.player_id = p_player_id and a.is_correct = false
  );

  -- ---------- matching: term ↔ definition, weak concepts first ----------
  select coalesce(jsonb_agg(p), '[]'::jsonb) into pairs from (
    select jsonb_build_object('term', k.term, 'definition', k.definition) as p
      from concepts k
     where k.game_id = s.game_id
     order by (cardinality(weak) > 0 and (k.term = any(weak) or k.tags && weak)) desc, k.term
     limit 8
  ) y;

  -- Upsert payloads, but never clobber a student's existing progress.
  insert into study_activities (plan_id, mode, payload) values
    (v_plan_id, 'retry_quiz', jsonb_build_object('questions', missed_q)),
    (v_plan_id, 'flashcards', jsonb_build_object('cards', cards)),
    (v_plan_id, 'matching',   jsonb_build_object('pairs', pairs))
  on conflict (plan_id, mode) do update
    set payload = excluded.payload, updated_at = now()
  where study_activities.status = 'pending';

  return v_plan_id;
end;
$$;

-- ============================================================
-- finish_session — now also builds everyone's study plan
-- ============================================================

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

  -- Every student leaves the game with practice already waiting for them.
  for r in select id from players where session_id = s.id loop
    perform build_study_plan(r.id);
  end loop;

  return jsonb_build_object('advanced', true, 'phase', 'finished');
end;
$$;

-- ============================================================
-- get_study_plan(player_id)
-- ============================================================
-- Builds the plan on first open if the game finished before this file existed.

create or replace function public.get_study_plan(p_player_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  plan study_plans%rowtype;
begin
  if not (public.is_my_player(p_player_id) or public.is_player_teacher(p_player_id)) then
    return jsonb_build_object('found', false, 'error', 'not_yours');
  end if;

  select * into plan from study_plans where player_id = p_player_id;
  if not found then
    perform build_study_plan(p_player_id);
    select * into plan from study_plans where player_id = p_player_id;
    if not found then return jsonb_build_object('found', false); end if;
  end if;

  return jsonb_build_object(
    'found', true,
    'planId', plan.id,
    'playerId', plan.player_id,
    'gameId', plan.game_id,
    'weakConcepts', to_jsonb(plan.weak_concepts),
    'masteryScore', plan.mastery_score,
    'player', (select jsonb_build_object(
                 'displayName', p.display_name, 'avatarColor', p.avatar_color,
                 'score', p.score, 'correctCount', p.correct_count,
                 'totalAnswered', p.total_answered, 'bestStreak', p.best_streak)
                 from players p where p.id = plan.player_id),
    'gameTitle', (select title from games where id = plan.game_id),
    'activities', (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', a.id, 'mode', a.mode, 'status', a.status,
                     'score', a.score, 'maxScore', a.max_score, 'attempts', a.attempts,
                     'payload', a.payload,
                     'startedAt', a.started_at, 'completedAt', a.completed_at)
                     order by array_position(array['retry_quiz','flashcards','matching',
                                                   'fill_blank','connections','jeopardy','crossword'], a.mode)), '[]'::jsonb)
                     from study_activities a where a.plan_id = plan.id)
  );
end;
$$;

-- ============================================================
-- Progress
-- ============================================================

create or replace function public.start_activity(p_activity_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare a study_activities%rowtype;
begin
  select * into a from study_activities where id = p_activity_id;
  if not found or not public.is_my_activity(p_activity_id) then
    return jsonb_build_object('ok', false, 'error', 'not_yours');
  end if;
  update study_activities
     set status     = case when status = 'completed' then 'completed' else 'in_progress' end,
         started_at = coalesce(started_at, now()),
         attempts   = attempts + 1,
         updated_at = now()
   where id = p_activity_id;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.complete_activity(
  p_activity_id uuid, p_score integer, p_max_score integer)
returns jsonb
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_my_activity(p_activity_id) then
    return jsonb_build_object('ok', false, 'error', 'not_yours');
  end if;
  update study_activities
     set status       = 'completed',
         score        = greatest(coalesce(score, 0), coalesce(p_score, 0)),
         max_score    = coalesce(p_max_score, max_score),
         completed_at = coalesce(completed_at, now()),
         updated_at   = now()
   where id = p_activity_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- The retry quiz is marked here, not in the browser, so the score the teacher
-- sees in the gradebook means something.
create or replace function public.grade_retry_answer(
  p_activity_id uuid, p_question_id uuid, p_selected text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  q questions%rowtype;
  ok boolean;
begin
  if not public.is_my_activity(p_activity_id) then
    return jsonb_build_object('ok', false, 'error', 'not_yours');
  end if;
  select * into q from questions where id = p_question_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_question'); end if;

  ok := lower(btrim(p_selected)) = lower(btrim(q.correct_answer));
  return jsonb_build_object('ok', true, 'isCorrect', ok, 'correctAnswer', q.correct_answer);
end;
$$;

-- ============================================================
-- Teacher views
-- ============================================================

-- Everything the teacher needs about one student, including what that student
-- sees in their own study plan. Read-only by construction: there is no function
-- here that lets a teacher answer or complete anything on a student's behalf.
create or replace function public.get_student_detail(p_player_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl players%rowtype;
begin
  if not public.is_player_teacher(p_player_id) then
    return jsonb_build_object('found', false, 'error', 'not_yours');
  end if;
  select * into pl from players where id = p_player_id;
  if not found then return jsonb_build_object('found', false); end if;

  return jsonb_build_object(
    'found', true,
    'player', jsonb_build_object(
        'id', pl.id, 'displayName', pl.display_name, 'avatarColor', pl.avatar_color,
        'score', pl.score, 'correctCount', pl.correct_count,
        'totalAnswered', pl.total_answered, 'bestStreak', pl.best_streak,
        'joinedAt', pl.joined_at),
    'answers', (select coalesce(jsonb_agg(jsonb_build_object(
                  'questionText', q.question_text, 'conceptTag', q.concept_tag,
                  'selected', a.selected_answer, 'correctAnswer', q.correct_answer,
                  'isCorrect', a.is_correct, 'timeMs', a.time_ms,
                  'pointsEarned', a.points_earned) order by q."order"), '[]'::jsonb)
                  from answers a join questions q on q.id = a.question_id
                 where a.player_id = pl.id),
    'studyPlan', public.get_study_plan(pl.id)
  );
end;
$$;

-- One row per student who has played this game, with their practice progress.
create or replace function public.get_gradebook(p_game_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_game_owner(p_game_id) then
    return jsonb_build_object('found', false, 'error', 'not_yours');
  end if;

  return jsonb_build_object(
    'found', true,
    'gameId', p_game_id,
    'gameTitle', (select title from games where id = p_game_id),
    'rows', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb order by t.score desc), '[]'::jsonb)
      from (
        select p.id            as "playerId",
               p.display_name  as "displayName",
               p.avatar_color  as "avatarColor",
               p.score,
               p.correct_count  as "correctCount",
               p.total_answered as "totalAnswered",
               p.best_streak    as "bestStreak",
               s.id             as "sessionId",
               s.ended_at       as "playedAt",
               case when p.total_answered > 0
                    then round(p.correct_count::numeric * 100 / p.total_answered) else null end as accuracy,
               (select coalesce(pl2.weak_concepts, '{}') from study_plans pl2 where pl2.player_id = p.id) as "weakConcepts",
               (select coalesce(jsonb_object_agg(a.mode, jsonb_build_object(
                          'status', a.status, 'score', a.score, 'maxScore', a.max_score)), '{}'::jsonb)
                  from study_activities a
                  join study_plans sp on sp.id = a.plan_id
                 where sp.player_id = p.id) as activities
          from players p
          join sessions s on s.id = p.session_id
         where s.game_id = p_game_id
      ) t
    )
  );
end;
$$;

-- ============================================================
-- Row Level Security
-- ============================================================

alter table study_plans      enable row level security;
alter table study_activities enable row level security;

drop policy if exists demo_all_study_plans      on study_plans;
drop policy if exists demo_all_study_activities on study_activities;

drop policy if exists study_plans_self on study_plans;
create policy study_plans_self on study_plans for select to authenticated
  using (public.is_my_player(player_id) or public.is_player_teacher(player_id));

drop policy if exists study_activities_self on study_activities;
create policy study_activities_self on study_activities for select to authenticated
  using (exists (select 1 from study_plans sp where sp.id = plan_id
                  and (public.is_my_player(sp.player_id) or public.is_player_teacher(sp.player_id))));

-- Writes go through the functions above, never straight at the table.
revoke insert, update, delete on study_plans      from anon, authenticated;
revoke insert, update, delete on study_activities from anon, authenticated;

-- ============================================================
-- Grants
-- ============================================================

grant execute on function public.get_study_plan(uuid)                     to anon, authenticated;
grant execute on function public.start_activity(uuid)                     to anon, authenticated;
grant execute on function public.complete_activity(uuid, integer, integer) to anon, authenticated;
grant execute on function public.grade_retry_answer(uuid, uuid, text)     to anon, authenticated;
grant execute on function public.get_student_detail(uuid)                 to authenticated;
grant execute on function public.get_gradebook(uuid)                      to authenticated;
grant execute on function public.is_player_teacher(uuid)                  to anon, authenticated;
grant execute on function public.is_my_activity(uuid)                     to anon, authenticated;

-- build_study_plan is called by the functions above, never by a browser.
revoke execute on function public.build_study_plan(uuid) from anon, authenticated;

notify pgrst, 'reload schema';
