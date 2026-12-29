-- ============================================================================
-- LIFEOS — initial schema
--
-- Principles
--   * Every row belongs to exactly one auth user (user_id), enforced by RLS.
--   * Cross-table references are composite (id, user_id) foreign keys, so a row
--     can never point at another user's record even if an id is guessed.
--   * Column names are snake_case versions of the TypeScript fields in
--     src/types/domain.ts; the Supabase adapter maps between them.
--   * Money is numeric(14,2) in the profile's currency (INR by default).
-- ============================================================================

-- gen_random_uuid() is built in (PostgreSQL 13+); no extension needed.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type life_area     as enum ('career','learning','finance','fitness','nutrition','habits','lifestyle','personal');
create type priority      as enum ('low','medium','high','urgent');
create type goal_horizon  as enum ('lifetime','five-year','annual','quarterly','monthly','weekly','daily');
create type goal_status   as enum ('active','completed','paused','abandoned');
create type task_status   as enum ('todo','in-progress','done');
create type recurrence    as enum ('none','daily','weekdays','weekly','monthly');
create type habit_routine as enum ('morning','evening','anytime');

-- ---------------------------------------------------------------------------
-- Profile (1:1 with auth.users). Unknown facts stay NULL — never defaulted.
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id                uuid primary key references auth.users(id) on delete cascade,
  display_name           text not null default '' check (char_length(display_name) <= 60),
  location               text not null default '',
  timezone               text not null default 'Asia/Kolkata',
  currency               char(3) not null default 'INR',
  occupation             text,
  employer               text,
  education              text,
  interests              text[] not null default '{}',
  career_targets         text[] not null default '{}',
  skills                 text[] not null default '{}',
  work_hours             jsonb,          -- {start:"09:30", end:"18:30", days:[1..5]}
  wake_time              time,
  sleep_time             time,
  cfa_weekly_hours       numeric(4,1) check (cfa_weekly_hours between 0 and 60),
  monthly_income         numeric(14,2) check (monthly_income >= 0),
  monthly_savings_target numeric(14,2) check (monthly_savings_target >= 0),
  height_cm              numeric(5,1) check (height_cm between 80 and 250),
  weight_kg              numeric(5,1) check (weight_kg between 25 and 300),
  fitness_level          text check (fitness_level in ('beginner','intermediate','advanced')),
  dietary_preference     text,
  focus_areas            life_area[] not null default '{}',
  onboarded_at           timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Goals & milestones (self-referencing hierarchy)
-- ---------------------------------------------------------------------------
create table public.goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  horizon     goal_horizon not null,
  area        life_area not null,
  priority    priority not null default 'medium',
  status      goal_status not null default 'active',
  deadline    date,
  progress    smallint not null default 0 check (progress between 0 and 100),
  parent_id   uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id),
  foreign key (parent_id, user_id) references public.goals(id, user_id) on delete set null (parent_id),
  check (parent_id is distinct from id)
);
create index goals_user_idx   on public.goals(user_id, status);
create index goals_parent_idx on public.goals(parent_id);

create table public.goal_milestones (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id    uuid not null,
  title      text not null check (char_length(title) between 1 and 160),
  done       boolean not null default false,
  due_date   date,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals(id, user_id) on delete cascade
);
create index goal_milestones_goal_idx on public.goal_milestones(goal_id, position);

-- ---------------------------------------------------------------------------
-- Tasks & dependencies
-- ---------------------------------------------------------------------------
create table public.tasks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 200),
  notes           text not null default '',
  status          task_status not null default 'todo',
  priority        priority not null default 'medium',
  area            life_area not null default 'personal',
  due_date        date,
  scheduled_start time,
  estimate_min    integer check (estimate_min between 5 and 720),
  goal_id         uuid,
  recurrence      recurrence not null default 'none',
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (id, user_id),
  foreign key (goal_id, user_id) references public.goals(id, user_id) on delete set null (goal_id)
);
create index tasks_user_due_idx on public.tasks(user_id, status, due_date);
create index tasks_goal_idx     on public.tasks(goal_id);

create table public.task_dependencies (
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id       uuid not null,
  depends_on_id uuid not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (task_id, depends_on_id),
  foreign key (task_id, user_id)       references public.tasks(id, user_id) on delete cascade,
  foreign key (depends_on_id, user_id) references public.tasks(id, user_id) on delete cascade,
  check (task_id <> depends_on_id)
);

-- ---------------------------------------------------------------------------
-- Habits
-- ---------------------------------------------------------------------------
create table public.habits (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 80),
  area           life_area not null default 'habits',
  routine        habit_routine not null default 'anytime',
  schedule       smallint[] not null default '{0,1,2,3,4,5,6}',
  target_per_day smallint not null default 1 check (target_per_day between 1 and 20),
  archived       boolean not null default false,
  goal_id        uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, user_id),
  foreign key (goal_id, user_id) references public.goals(id, user_id) on delete set null (goal_id)
);

create table public.habit_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id   uuid not null,
  date       date not null,
  count      smallint not null default 1 check (count between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (habit_id, user_id) references public.habits(id, user_id) on delete cascade
);
create index habit_logs_habit_date_idx on public.habit_logs(habit_id, date);

-- ---------------------------------------------------------------------------
-- Focus & learning
-- ---------------------------------------------------------------------------
create table public.focus_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id    uuid,
  area       life_area not null,
  started_at timestamptz not null,
  minutes    integer not null check (minutes between 1 and 600),
  label      text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (task_id, user_id) references public.tasks(id, user_id) on delete set null (task_id)
);
create index focus_sessions_user_idx on public.focus_sessions(user_id, started_at desc);

create table public.study_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject    text not null,
  track      text not null check (track in ('cfa','technical','other')),
  date       date not null,
  minutes    integer not null check (minutes between 1 and 720),
  notes      text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index study_sessions_user_idx on public.study_sessions(user_id, date desc);

create table public.cfa_topics (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null,
  weight_pct    text not null,
  progress      smallint not null default 0 check (progress between 0 and 100),
  last_reviewed date,
  confidence    smallint check (confidence between 1 and 5),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------------------------------------------------------------------------
-- Finance (no bank credentials are ever stored)
-- ---------------------------------------------------------------------------
create table public.transactions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('income','expense')),
  amount     numeric(14,2) not null check (amount >= 0),
  category   text not null,
  date       date not null,
  note       text not null default '',
  recurring  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index transactions_user_date_idx on public.transactions(user_id, date desc);

create table public.budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category      text not null,
  monthly_limit numeric(14,2) not null check (monthly_limit >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, category)
);

-- ---------------------------------------------------------------------------
-- Fitness, health & nutrition
-- ---------------------------------------------------------------------------
create table public.workouts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date       date not null,
  type       text not null check (type in ('strength','cardio','mobility','sport','walk')),
  title      text not null,
  minutes    integer not null check (minutes between 1 and 600),
  intensity  smallint not null check (intensity between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.body_metrics (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date        date not null,
  weight_kg   numeric(5,1),
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  resting_hr  smallint,
  steps       integer check (steps >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, date)
);

create table public.meals (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date       date not null,
  slot       text not null check (slot in ('breakfast','lunch','dinner','snack')),
  name       text not null,
  calories   integer not null check (calories >= 0),
  protein_g  numeric(6,1) not null default 0,
  carbs_g    numeric(6,1) not null default 0,
  fat_g      numeric(6,1) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.water_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date       date not null,
  ml         integer not null check (ml between 1 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Career & lifestyle
-- ---------------------------------------------------------------------------
create table public.skills (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  category   text not null check (category in ('data','ai','cloud','software','finance','soft')),
  level      smallint not null check (level between 1 and 5),
  target     smallint not null check (target between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.job_applications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company    text not null,
  role       text not null,
  country    text not null,
  stage      text not null check (stage in ('researching','applied','interviewing','offer','rejected','withdrawn')),
  applied_on date,
  link       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.life_events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null,
  date       date not null,
  kind       text not null check (kind in ('birthday','anniversary','trip','reminder','deadline')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Integrations: connection metadata only. OAuth tokens are stored by Edge
-- Functions in a server-only table (see docs/INTEGRATIONS.md), never here.
-- ---------------------------------------------------------------------------
create table public.integration_connections (
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provider     text not null,
  status       text not null check (status in ('connected','error','revoked')),
  scopes       text[] not null default '{}',
  last_sync_at timestamptz,
  last_error   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, provider)
);

-- ---------------------------------------------------------------------------
-- Row-Level Security: owner-only access on every table, plus updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','goals','goal_milestones','tasks','task_dependencies','habits','habit_logs',
    'focus_sessions','study_sessions','cfa_topics','transactions','budgets','workouts',
    'body_metrics','meals','water_logs','skills','job_applications','life_events',
    'integration_connections'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy "%1$s_select_own" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_insert_own" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_update_own" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_delete_own" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create trigger %1$s_updated_at before update on public.%1$I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Integration status is written by Edge Functions (service role), read by the user.
drop policy "integration_connections_insert_own" on public.integration_connections;
drop policy "integration_connections_update_own" on public.integration_connections;

-- Anonymous visitors get nothing.
revoke all on all tables in schema public from anon;
