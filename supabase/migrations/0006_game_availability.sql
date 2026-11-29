-- Proposed for production after review. Keeps game visibility independent from content availability.
create table if not exists public.game_availability(
  game_key text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.game_availability(game_key, enabled) values
  ('tracos', true), ('lexo', true), ('elos', true), ('nexos', true)
on conflict (game_key) do nothing;

alter table public.game_availability enable row level security;
revoke all on public.game_availability from anon, authenticated;
grant select, insert, update, delete on public.game_availability to service_role;

comment on table public.game_availability is 'Server-controlled visibility of games in the Kurio platform.';
