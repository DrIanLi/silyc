-- Chess Old Timer global leaderboard (Supabase / PostgreSQL)
-- Run this in Supabase: SQL Editor -> New query -> Run.

create table if not exists public.chess_old_timer_players (
  player_id text primary key,
  player_name text not null check (char_length(player_name) between 2 and 20),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  draws integer not null default 0 check (draws >= 0),
  games integer not null default 0 check (games >= 0),
  updated_at timestamptz not null default now()
);

alter table public.chess_old_timer_players enable row level security;

drop policy if exists "Anyone can view Chess Old Timer leaderboard" on public.chess_old_timer_players;
create policy "Anyone can view Chess Old Timer leaderboard"
on public.chess_old_timer_players for select
to anon, authenticated
using (true);

drop policy if exists "Players can submit Chess Old Timer records" on public.chess_old_timer_players;
create policy "Players can submit Chess Old Timer records"
on public.chess_old_timer_players for insert
to anon, authenticated
with check (
  char_length(player_name) between 2 and 20
  and wins >= 0 and losses >= 0 and draws >= 0 and games >= 0
);

drop policy if exists "Players can update Chess Old Timer records" on public.chess_old_timer_players;
create policy "Players can update Chess Old Timer records"
on public.chess_old_timer_players for update
to anon, authenticated
using (true)
with check (
  char_length(player_name) between 2 and 20
  and wins >= 0 and losses >= 0 and draws >= 0 and games >= 0
);

grant select, insert, update on public.chess_old_timer_players to anon, authenticated;
