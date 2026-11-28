-- Per-game publication switch for content managed from the Admin gallery.
create table if not exists public.content_availability(
  game_key text not null default 'tracos',
  concept_id text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key(game_key, concept_id),
  check (game_key ~ '^[a-z0-9][a-z0-9_-]{0,63}$')
);

create index if not exists content_availability_enabled_idx
  on public.content_availability(game_key, enabled, concept_id);

alter table public.content_availability enable row level security;
revoke all on public.content_availability from anon, authenticated;
grant select, insert, update on public.content_availability to service_role;

comment on table public.content_availability is
  'Server-only publication switches. Missing rows are treated as enabled for backwards-compatible rollout.';
