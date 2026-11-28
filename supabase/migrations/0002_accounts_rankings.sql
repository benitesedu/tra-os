-- Nickname authentication is handled by the server, never by the browser.
alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists country_code char(2);
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add constraint profiles_nickname_format check (nickname ~ '^[a-z0-9_]{3,20}$');

create unique index if not exists profiles_nickname_unique on public.profiles (lower(nickname));

create table if not exists public.account_credentials(
  user_id uuid primary key references public.profiles(id) on delete cascade,
  nickname text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.auth_sessions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists auth_sessions_lookup on public.auth_sessions(token_hash, expires_at);

create table if not exists public.game_scores(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_key text not null,
  challenge_date date not null,
  language_code text not null,
  country_code char(2) not null,
  points int not null check (points between 0 and 100),
  won boolean not null,
  hints int not null default 0 check (hints between 0 and 4),
  errors int not null default 0 check (errors between 0 and 5),
  completed_at timestamptz not null default now(),
  unique(user_id, game_key, challenge_date, language_code)
);

create table if not exists public.game_progress(
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_key text not null,
  challenge_date date not null,
  language_code text not null,
  level int not null default 1 check (level between 1 and 5),
  errors int not null default 0 check (errors between 0 and 5),
  updated_at timestamptz not null default now(),
  primary key(user_id, game_key, challenge_date, language_code)
);

create index if not exists game_scores_game_idx on public.game_scores(game_key, points desc);
create index if not exists game_scores_language_idx on public.game_scores(language_code, points desc);
create index if not exists game_scores_country_idx on public.game_scores(country_code, points desc);

create or replace view public.profile_score_totals as
select p.id as user_id, p.nickname, coalesce(sum(s.points), 0)::bigint as total_points, count(s.id)::bigint as games_played
from public.profiles p left join public.game_scores s on s.user_id = p.id
group by p.id, p.nickname;

create or replace view public.game_score_totals as
select game_key, user_id, sum(points)::bigint as total_points, count(*)::bigint as games_played
from public.game_scores group by game_key, user_id;

create or replace view public.language_score_totals as
select language_code, user_id, sum(points)::bigint as total_points, count(*)::bigint as games_played
from public.game_scores group by language_code, user_id;

create or replace view public.national_score_totals as
select country_code, user_id, sum(points)::bigint as total_points, count(*)::bigint as games_played
from public.game_scores group by country_code, user_id;

create or replace view public.international_score_totals as
select user_id, sum(points)::bigint as total_points, count(*)::bigint as games_played
from public.game_scores group by user_id;

alter table public.account_credentials enable row level security;
alter table public.auth_sessions enable row level security;
alter table public.game_scores enable row level security;
alter table public.game_progress enable row level security;
revoke all on public.account_credentials, public.auth_sessions, public.game_scores, public.game_progress from anon, authenticated;
revoke all on public.profile_score_totals, public.game_score_totals, public.language_score_totals, public.national_score_totals, public.international_score_totals from anon, authenticated;

-- The server-only key uses this role. Keep these grants off anon/authenticated.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles, public.account_credentials, public.auth_sessions, public.game_scores, public.game_progress to service_role;
grant select on public.profile_score_totals, public.game_score_totals, public.language_score_totals, public.national_score_totals, public.international_score_totals to service_role;

comment on table public.game_scores is 'Trusted server-written results. Never accept points or identity from the browser.';
