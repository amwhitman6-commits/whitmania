-- Mastery Arcade — fix: "column reference plan_id is ambiguous"
-- Run this in the Supabase SQL editor, after 0006.
--
-- 0005 shipped with a bug of mine. build_study_plan declared a variable called
-- plan_id, and study_activities already has a column called plan_id, so
-- Postgres refused to guess which one the INSERT meant and every study plan
-- failed to build.
--
-- The variable is now v_plan_id. Nothing else changes, and 0005 has been
-- corrected at source, so a fresh install never sees this.
--
-- Safe to re-run.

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

notify pgrst, 'reload schema';
