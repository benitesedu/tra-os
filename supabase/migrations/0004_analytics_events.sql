-- Server-only product telemetry shared by every game in the platform.
create table if not exists public.analytics_sessions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  anonymous_id text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  entry_path text,
  app_version text,
  client_context jsonb not null default '{}'::jsonb,
  check (user_id is not null or anonymous_id is not null),
  check (anonymous_id is null or char_length(anonymous_id) between 16 and 128),
  check (jsonb_typeof(client_context) = 'object')
);

create table if not exists public.analytics_events(
  id bigint generated always as identity primary key,
  event_id uuid not null default gen_random_uuid() unique,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  user_id uuid references public.profiles(id) on delete set null,
  anonymous_id text,
  session_id uuid references public.analytics_sessions(id) on delete set null,
  game_key text not null default 'tracos',
  game_version text,
  event_name text not null,
  screen_key text,
  challenge_key text,
  locale text,
  request_id text,
  event_data jsonb not null default '{}'::jsonb,
  check (user_id is not null or anonymous_id is not null),
  check (anonymous_id is null or char_length(anonymous_id) between 16 and 128),
  check (game_key ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  check (event_name ~ '^[a-z0-9][a-z0-9_.-]{0,95}$'),
  check (screen_key is null or screen_key ~ '^[a-z0-9][a-z0-9_.-]{0,95}$'),
  check (jsonb_typeof(event_data) = 'object')
);

create index if not exists analytics_sessions_user_idx
  on public.analytics_sessions(user_id, last_seen_at desc);
create index if not exists analytics_sessions_anonymous_idx
  on public.analytics_sessions(anonymous_id, last_seen_at desc);
create index if not exists analytics_events_occurred_idx
  on public.analytics_events(occurred_at desc);
create index if not exists analytics_events_game_event_idx
  on public.analytics_events(game_key, event_name, occurred_at desc);
create index if not exists analytics_events_user_idx
  on public.analytics_events(user_id, occurred_at desc);
create index if not exists analytics_events_session_idx
  on public.analytics_events(session_id, occurred_at);
create index if not exists analytics_events_challenge_idx
  on public.analytics_events(game_key, challenge_key, occurred_at)
  where challenge_key is not null;

alter table public.analytics_sessions enable row level security;
alter table public.analytics_events enable row level security;

revoke all on public.analytics_sessions, public.analytics_events from anon, authenticated;
revoke all on sequence public.analytics_events_id_seq from anon, authenticated;
grant select, insert, update on public.analytics_sessions to service_role;
grant select, insert on public.analytics_events to service_role;
grant usage, select on sequence public.analytics_events_id_seq to service_role;

comment on table public.analytics_sessions is
  'Server-maintained access sessions shared by all games. Do not store raw IP addresses or secrets.';
comment on table public.analytics_events is
  'Append-only server telemetry for screens, access, game actions, attempts and future games.';
comment on column public.analytics_events.event_data is
  'Event-specific non-sensitive data, for example attempt number or trace level. Never store answers, passwords or tokens.';
