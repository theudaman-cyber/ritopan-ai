create extension if not exists pgcrypto;

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opponent text not null,
  played_at date not null,
  our_score integer not null check (our_score >= 0),
  opponent_score integer not null check (opponent_score >= 0),
  game_log text not null,
  memo text not null default '',
  analysis jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.games enable row level security;

create policy "Users can read own games"
on public.games for select
using (auth.uid() = user_id);

create policy "Users can insert own games"
on public.games for insert
with check (auth.uid() = user_id);

create policy "Users can update own games"
on public.games for update
using (auth.uid() = user_id);

create policy "Users can delete own games"
on public.games for delete
using (auth.uid() = user_id);

create index if not exists games_user_played_idx
on public.games(user_id, played_at desc);
