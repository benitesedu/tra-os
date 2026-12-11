-- Rumo chapters, daily challenges and server-side player progress.
create table if not exists public.rumo_weeks(
  id text primary key,
  season_key text not null,
  week_number int not null check (week_number between 1 and 52),
  start_date date not null,
  final_date date not null,
  close_date date not null,
  status text not null default 'draft' check (status in ('draft','scheduled','active','closed','archived')),
  content_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(season_key, week_number),
  check (final_date >= start_date),
  check (close_date >= final_date)
);

create table if not exists public.rumo_challenges(
  id uuid primary key default gen_random_uuid(),
  week_id text not null references public.rumo_weeks(id) on delete cascade,
  challenge_date date not null,
  day_number int not null check (day_number between 1 and 5),
  language_code text not null,
  public_payload jsonb not null,
  solution_payload jsonb not null,
  layer_key text not null,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  unique(week_id, day_number, language_code),
  unique(challenge_date, language_code),
  check (jsonb_typeof(public_payload) = 'object'),
  check (jsonb_typeof(solution_payload) = 'object')
);

create table if not exists public.rumo_progress(
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_id text not null references public.rumo_weeks(id) on delete cascade,
  language_code text not null,
  completed_days int[] not null default '{}',
  recovery_days int[] not null default '{}',
  total_points int not null default 0 check (total_points between 0 and 500),
  final_answer_unlocked boolean not null default false,
  final_answer_correct boolean,
  updated_at timestamptz not null default now(),
  primary key(user_id, week_id, language_code)
);

create table if not exists public.rumo_attempts(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id uuid not null references public.rumo_challenges(id) on delete cascade,
  week_id text not null references public.rumo_weeks(id) on delete cascade,
  challenge_date date not null,
  day_number int not null check (day_number between 1 and 5),
  language_code text not null,
  attempt_number int not null check (attempt_number between 1 and 5),
  choice_key text not null check (choice_key ~ '^[a-z0-9_-]{1,32}$'),
  is_correct boolean not null,
  points_after int not null check (points_after between 0 and 100),
  is_recovery boolean not null default false,
  request_id text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.rumo_results(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_id text not null references public.rumo_weeks(id) on delete cascade,
  language_code text not null,
  total_points int not null check (total_points between 0 and 500),
  days_completed int not null check (days_completed between 0 and 5),
  days_recovered int not null check (days_recovered between 0 and 5),
  final_answer_correct boolean not null,
  completed_at timestamptz not null default now(),
  unique(user_id, week_id, language_code)
);

create index if not exists rumo_challenges_date_idx on public.rumo_challenges(challenge_date, language_code, enabled);
create index if not exists rumo_attempts_challenge_idx on public.rumo_attempts(challenge_id, created_at);
create index if not exists rumo_attempts_week_idx on public.rumo_attempts(week_id, day_number, language_code);
create index if not exists rumo_results_week_idx on public.rumo_results(week_id, total_points desc);

alter table public.rumo_weeks enable row level security;
alter table public.rumo_challenges enable row level security;
alter table public.rumo_progress enable row level security;
alter table public.rumo_attempts enable row level security;
alter table public.rumo_results enable row level security;

revoke all on public.rumo_weeks, public.rumo_challenges, public.rumo_progress, public.rumo_attempts, public.rumo_results from anon, authenticated;
grant select, insert, update, delete on public.rumo_weeks, public.rumo_challenges, public.rumo_progress, public.rumo_attempts, public.rumo_results to service_role;

insert into public.game_availability(game_key, enabled)
values ('rumo', true)
on conflict (game_key) do nothing;

comment on table public.rumo_attempts is 'Server-only answer choices for Rumo. Do not store free text or expose raw attempts to clients.';

insert into public.rumo_weeks(id, season_key, week_number, start_date, final_date, close_date, status, content_version)
values
  ('season-01-week-01', 'season-01', 1, '2026-12-14', '2026-12-18', '2026-12-19', 'active', 'v1'),
  ('season-01-week-02', 'season-01', 2, '2026-12-21', '2026-12-25', '2026-12-26', 'draft', 'v1'),
  ('season-01-week-03', 'season-01', 3, '2026-12-28', '2027-01-01', '2027-01-02', 'draft', 'v1'),
  ('season-01-week-04', 'season-01', 4, '2027-01-04', '2027-01-08', '2027-01-09', 'draft', 'v1'),
  ('season-01-week-05', 'season-01', 5, '2027-01-11', '2027-01-15', '2027-01-16', 'draft', 'v1'),
  ('season-01-week-06', 'season-01', 6, '2027-01-18', '2027-01-22', '2027-01-23', 'draft', 'v1'),
  ('season-01-week-07', 'season-01', 7, '2027-01-25', '2027-01-29', '2027-01-30', 'draft', 'v1'),
  ('season-01-week-08', 'season-01', 8, '2027-02-01', '2027-02-05', '2027-02-06', 'draft', 'v1'),
  ('season-01-week-09', 'season-01', 9, '2027-02-08', '2027-02-12', '2027-02-13', 'draft', 'v1'),
  ('season-01-week-10', 'season-01', 10, '2027-02-15', '2027-02-19', '2027-02-20', 'draft', 'v1')
on conflict (id) do nothing;
