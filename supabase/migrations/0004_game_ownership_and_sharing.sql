-- Mastery Arcade — enforce game ownership, and add deliberate sharing
-- ============================================================
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query →
-- paste → Run).
--
-- WHY THIS EXISTS
--
-- 0001 gave every table a demo-phase policy:
--
--     create policy "demo_all_<table>" on <table> for all using (true)
--
-- Postgres combines permissive policies with OR, so that single policy grants
-- every row to everybody no matter what ownership rules sit beside it. 0003
-- drops those policies, but only as its final act — if 0003 aborted early (it
-- refuses to run before a teacher account exists), the demo policies survived
-- and every signed-in teacher could read every other teacher's games.
--
-- This script does not care how far 0003 got. It drops the demo policies,
-- re-asserts row level security, and rebuilds the ownership policies from
-- scratch. Safe to run whether or not 0003 succeeded, and safe to re-run.
--
-- It also adds sharing, because "nobody sees anyone else's games" is only
-- usable if there's a deliberate way to hand one over.

begin;

-- ============================================================
-- 1. Remove the demo-phase blanket policies
-- ============================================================
-- Named exactly as 0001 created them. Dropping by name rather than dropping
-- every policy, so the ownership rules from 0003 survive if they're present.

do $$
declare t text;
begin
  foreach t in array array['games','concepts','questions','source_documents',
                           'sessions','players','answers','classes',
                           'class_students','study_plans','study_activities']
  loop
    execute format('drop policy if exists "demo_all_%s" on %I', t, t);
    -- Policies do nothing at all unless RLS is on the table.
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- A belt-and-braces sweep: anything still granting blanket access to games or
-- their contents goes, whatever it happens to be called.
do $$
declare r record;
begin
  for r in
    -- qual = 'true' literally, not coalesce(qual,'true'): an INSERT-only
    -- policy has a null qual and a real with_check, and coalescing would
    -- sweep those away too.
    select schemaname, tablename, policyname
      from pg_policies
     where schemaname = 'public'
       and tablename in ('games','concepts','questions','source_documents')
       and qual = 'true'
       and policyname not like '%owner%'
       and policyname not like '%shared%'
  loop
    execute format('drop policy if exists %I on %I.%I',
                   r.policyname, r.schemaname, r.tablename);
    raise notice 'dropped blanket policy % on %', r.policyname, r.tablename;
  end loop;
end $$;

-- ============================================================
-- 2. Ownership
-- ============================================================
-- teacher_id was nullable through the demo phase. A game with no owner would
-- be invisible to everyone under the policies below, so adopt any orphans
-- before locking the door — they belong to the only account that could have
-- made them.

do $$
declare
  adopter    uuid;
  adopter_em text;
  orphans    int;
  teachers   int;
begin
  select count(*) into orphans from games where teacher_id is null;

  if orphans > 0 then
    -- "Has an email" is the version-independent way to say "a real signed-in
    -- account": anonymous student sessions never have one.
    select count(*) into teachers
      from auth.users where email is not null and email <> '';

    select id, email into adopter, adopter_em
      from auth.users
     where email is not null and email <> ''
     order by created_at
     limit 1;

    if adopter is null then
      raise exception
        'There are % game(s) with no owner and no teacher account to give them to. '
        'Sign in to Mastery Arcade with Google first, then run this again.', orphans;
    end if;

    update games set teacher_id = adopter where teacher_id is null;

    raise notice 'Gave % ownerless game(s) to % (the earliest teacher account).',
      orphans, adopter_em;

    -- Worth saying out loud once there is more than one teacher: "earliest
    -- account" is a guess, and the wrong guess is silently invisible.
    if teachers > 1 then
      raise notice
        'There are % teacher accounts. If those games belong to a different one, '
        'reassign them with:  update games set teacher_id = (select id from auth.users '
        'where email = ''them@example.com'') where teacher_id = ''%'';', teachers, adopter;
    end if;
  end if;
end $$;

alter table games alter column teacher_id set not null;

-- ============================================================
-- 3. Sharing
-- ============================================================
-- A share code is a capability: holding it is what grants access, so the code
-- is the only thing that has to travel. null means the game has never been
-- shared. Revoking is setting it back to null, which instantly invalidates
-- every link already handed out.

alter table games add column if not exists share_code   text unique;
alter table games add column if not exists shared_at    timestamptz;

create index if not exists games_share_code_idx on games (share_code)
  where share_code is not null;

-- Ambiguous characters are left out: a code gets read off a projector and
-- typed by thirty people, and 0/O and 1/I/l are where that goes wrong.
create or replace function public.generate_share_code()
returns text language plpgsql as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    candidate := '';
    for _ in 1..8 loop
      candidate := candidate || substr(alphabet, floor(random() * length(alphabet) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from games where share_code = candidate);
  end loop;
  return candidate;
end $$;

-- Turn sharing on for a game you own, and hand back the code.
create or replace function public.share_game(p_game_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare code text;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to share a game.';
  end if;

  select share_code into code
    from games
   where id = p_game_id and teacher_id = auth.uid();

  if not found then
    -- Deliberately the same message whether the game is missing or simply
    -- isn't yours: probing this function must not reveal that a game exists.
    raise exception 'Game not found.';
  end if;

  if code is null then
    code := generate_share_code();
    update games
       set share_code = code, shared_at = now()
     where id = p_game_id;
  end if;

  return code;
end $$;

create or replace function public.unshare_game(p_game_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in.';
  end if;

  update games
     set share_code = null, shared_at = null
   where id = p_game_id and teacher_id = auth.uid();

  if not found then
    raise exception 'Game not found.';
  end if;
end $$;

-- Look up a shared game by its code. security definer on purpose: the games
-- table stays closed to everyone but its owner, and this function is the only
-- door — which means the code itself is the whole access check.
create or replace function public.get_shared_game(p_code text)
returns table (
  id            uuid,
  title         text,
  description   text,
  concept_tags  text[],
  question_count bigint,
  owner_name    text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select g.id,
         g.title,
         g.description,
         g.concept_tags,
         (select count(*) from questions q where q.game_id = g.id),
         coalesce(u.raw_user_meta_data ->> 'full_name',
                  u.raw_user_meta_data ->> 'name',
                  'A teacher')
    from games g
    join auth.users u on u.id = g.teacher_id
   where g.share_code = upper(trim(p_code))
     and g.share_code is not null;
$$;

-- Take your own copy of a shared game. A copy rather than shared editing: two
-- teachers editing one set of questions mid-term is a support problem, and a
-- copy means neither can break the other's lesson.
create or replace function public.import_shared_game(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  src   games%rowtype;
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to save a copy.';
  end if;

  select * into src
    from games
   where share_code = upper(trim(p_code))
     and share_code is not null;

  if not found then
    raise exception 'That code does not match a shared game.';
  end if;

  if src.teacher_id = auth.uid() then
    raise exception 'This game is already in your library.';
  end if;

  insert into games (teacher_id, title, description, status, mode, concept_tags)
  values (auth.uid(),
          src.title,
          src.description,
          'draft',          -- lands as a draft: the recipient reviews before using it
          src.mode,
          src.concept_tags)
  returning id into new_id;

  insert into questions (game_id, type, question_text, correct_answer, distractors,
                         difficulty, time_limit, points, concept_tag, "order")
  select new_id, q.type, q.question_text, q.correct_answer, q.distractors,
         q.difficulty, q.time_limit, q.points, q.concept_tag, q."order"
    from questions q
   where q.game_id = src.id;

  insert into concepts (game_id, term, definition, tags, examples)
  select new_id, c.term, c.definition, c.tags, c.examples
    from concepts c
   where c.game_id = src.id;

  return new_id;
end $$;

-- ============================================================
-- 4. Policies
-- ============================================================
-- Rebuilt rather than assumed, so this file is the whole truth about who can
-- read a game regardless of what 0003 managed to apply.

drop policy if exists games_owner_select on games;
drop policy if exists games_owner_insert on games;
drop policy if exists games_owner_update on games;
drop policy if exists games_owner_delete on games;

create policy games_owner_select on games for select to authenticated
  using (teacher_id = auth.uid());
create policy games_owner_insert on games for insert to authenticated
  with check (teacher_id = auth.uid());
create policy games_owner_update on games for update to authenticated
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy games_owner_delete on games for delete to authenticated
  using (teacher_id = auth.uid());

-- Note there is no "shared games are readable" policy. Recipients come through
-- get_shared_game / import_shared_game, which run as definer. A share code
-- therefore never widens direct table access — it only opens those two doors.

do $$
declare t text;
begin
  foreach t in array array['concepts','questions','source_documents']
  loop
    execute format('drop policy if exists %I on %I', t || '_owner_all', t);
    execute format(
      'create policy %I on %I for all to authenticated
         using (exists (select 1 from games g where g.id = %I.game_id and g.teacher_id = auth.uid()))
         with check (exists (select 1 from games g where g.id = %I.game_id and g.teacher_id = auth.uid()))',
      t || '_owner_all', t, t, t);
  end loop;
end $$;

-- ============================================================
-- 5. Permissions
-- ============================================================

revoke execute on function public.generate_share_code()      from anon, authenticated;
grant  execute on function public.share_game(uuid)           to authenticated;
grant  execute on function public.unshare_game(uuid)         to authenticated;
grant  execute on function public.get_shared_game(text)      to anon, authenticated;
grant  execute on function public.import_shared_game(text)   to authenticated;

commit;

-- ============================================================
-- Check it worked
-- ============================================================
-- Expect: zero rows. Any row here is a policy that still hands out blanket
-- access, and isolation is not yet safe.
select tablename, policyname, qual
  from pg_policies
 where schemaname = 'public'
   and tablename in ('games','concepts','questions','source_documents')
   and qual = 'true';

-- Expect: one row per teacher, each seeing only their own count.
select u.email, count(g.id) as games
  from auth.users u
  left join games g on g.teacher_id = u.id
 group by u.email
 order by u.email;
