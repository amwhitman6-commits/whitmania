-- Mastery Arcade — initial schema
-- Implements the data model recovered from the previous build
-- (see docs/CONVEX_API_SURFACE.md). Run this in the Supabase SQL editor
-- (Dashboard → SQL Editor → New query → paste → Run).

-- ============================================================
-- Tables
-- ============================================================

create table games (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid,                         -- null during demo phase; FK to auth.users once OAuth lands
  title       text not null,
  description text,
  status      text not null default 'draft'
              check (status in ('draft','review','ready','live','completed','archived')),
  mode        text not null default 'both' check (mode in ('live','async','both')),
  concept_tags text[] not null default '{}',
  play_count  integer not null default 0,
  avg_accuracy numeric,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table concepts (
  id         uuid primary key default gen_random_uuid(),
  game_id    uuid not null references games(id) on delete cascade,
  term       text not null,
  definition text not null,
  tags       text[] not null default '{}',
  examples   text[] not null default '{}'
);

create table questions (
  id             uuid primary key default gen_random_uuid(),
  game_id        uuid not null references games(id) on delete cascade,
  concept_id     uuid references concepts(id) on delete set null,
  type           text not null default 'multiple_choice'
                 check (type in ('multiple_choice','true_false','fill_blank','short_answer')),
  question_text  text not null,
  correct_answer text not null,
  distractors    text[] not null default '{}',
  concept_tag    text,
  difficulty     text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  time_limit     integer not null default 15,
  points         integer not null default 100,
  "order"        integer not null default 0
);

-- Uploaded/pasted source material, kept so questions can be regenerated
create table source_documents (
  id         uuid primary key default gen_random_uuid(),
  game_id    uuid references games(id) on delete cascade,
  file_name  text,
  file_type  text,
  content    text not null,
  created_at timestamptz not null default now()
);

create table sessions (
  id                     uuid primary key default gen_random_uuid(),
  game_id                uuid not null references games(id) on delete cascade,
  session_code           text not null unique,
  status                 text not null default 'waiting'
                         check (status in ('waiting','active','paused','completed')),
  mode                   text not null default 'live' check (mode in ('live','async')),
  phase                  text not null default 'lobby'
                         check (phase in ('lobby','question','reveal','leaderboard','finished')),
  current_question_index integer not null default 0,
  auto_advance           boolean not null default true,   -- Amanda's last request: timer advances automatically
  question_started_at    timestamptz,
  settings               jsonb not null default '{}'::jsonb,
  started_at             timestamptz,
  ended_at               timestamptz,
  created_at             timestamptz not null default now()
);

create table players (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references sessions(id) on delete cascade,
  display_name   text not null,
  avatar_color   text not null default '#4ade80',
  score          integer not null default 0,
  correct_count  integer not null default 0,
  total_answered integer not null default 0,
  streak         integer not null default 0,
  best_streak    integer not null default 0,
  joined_at      timestamptz not null default now()
);

create table answers (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references sessions(id) on delete cascade,
  player_id       uuid not null references players(id) on delete cascade,
  question_id     uuid not null references questions(id) on delete cascade,
  selected_answer text not null,
  is_correct      boolean not null,
  time_ms         integer not null default 0,
  points_earned   integer not null default 0,
  speed_bonus     integer not null default 0,
  streak_bonus    integer not null default 0,
  created_at      timestamptz not null default now(),
  unique (player_id, question_id)
);

create table classes (
  id         uuid primary key default gen_random_uuid(),
  teacher_id uuid,
  name       text not null,
  period     text,
  created_at timestamptz not null default now()
);

create table class_students (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references classes(id) on delete cascade,
  display_name text not null,
  external_ref text,          -- e.g. school student id from roster upload; keep minimal (FERPA)
  created_at   timestamptz not null default now()
);

create table study_plans (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references sessions(id) on delete cascade,
  player_id     uuid not null references players(id) on delete cascade,
  weak_concepts text[] not null default '{}',
  mastery_score numeric not null default 0,
  created_at    timestamptz not null default now()
);

create table study_activities (
  id           uuid primary key default gen_random_uuid(),
  plan_id      uuid not null references study_plans(id) on delete cascade,
  mode         text not null
               check (mode in ('flashcards','matching','fill_blank','retry_quiz','connections','jeopardy','crossword')),
  status       text not null default 'pending' check (status in ('pending','in_progress','completed')),
  payload      jsonb not null default '{}'::jsonb,   -- generated cards/pairs/blanks for the activity
  started_at   timestamptz,
  completed_at timestamptz
);

-- ============================================================
-- Indexes
-- ============================================================

create index idx_questions_game on questions(game_id, "order");
create index idx_concepts_game on concepts(game_id);
create index idx_sessions_code on sessions(session_code) where status <> 'completed';
create index idx_players_session on players(session_id);
create index idx_answers_session_question on answers(session_id, question_id);
create index idx_study_plans_player on study_plans(player_id);

-- ============================================================
-- updated_at trigger for games
-- ============================================================

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger games_updated_at before update on games
  for each row execute function set_updated_at();

-- ============================================================
-- Realtime (live multiplayer sync)
-- ============================================================

alter publication supabase_realtime add table sessions, players, answers;

-- ============================================================
-- Row Level Security
-- ============================================================
-- DEMO PHASE: permissive anon access so the app works before Google OAuth
-- is wired in (mirrors the previous build's no-auth demo mode).
-- ⚠️ MUST be tightened when auth ships: scope games/classes to teacher_id,
-- restrict student writes to their own player row.

alter table games            enable row level security;
alter table concepts         enable row level security;
alter table questions        enable row level security;
alter table source_documents enable row level security;
alter table sessions         enable row level security;
alter table players          enable row level security;
alter table answers          enable row level security;
alter table classes          enable row level security;
alter table class_students   enable row level security;
alter table study_plans      enable row level security;
alter table study_activities enable row level security;

do $$
declare t text;
begin
  foreach t in array array['games','concepts','questions','source_documents','sessions',
                           'players','answers','classes','class_students','study_plans','study_activities']
  loop
    execute format('create policy "demo_all_%s" on %I for all using (true) with check (true)', t, t);
  end loop;
end $$;
