-- Country is the only geographic dimension used by profiles and rankings.
alter table public.profiles drop column if exists region;
alter table public.game_scores drop column if exists region;
