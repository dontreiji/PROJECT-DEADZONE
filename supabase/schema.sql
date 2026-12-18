-- PROJECT: DEADZONE cloud accounts and leaderboard
-- Apply in the Supabase SQL Editor. Never put the service_role key in the browser.

create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default 'PLAYER' check (char_length(nickname) between 1 and 20),
  save_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.leaderboard_entries (
  id bigint generated always as identity primary key,
  run_id uuid not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null,
  score integer not null check (score between 0 and 2000000),
  stage integer not null check (stage between 1 and 100),
  kills integer not null check (kills between 0 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists leaderboard_score_created_idx
  on public.leaderboard_entries (score desc, created_at asc);

alter table public.player_saves enable row level security;
alter table public.leaderboard_entries enable row level security;

drop policy if exists "players read own save" on public.player_saves;
create policy "players read own save" on public.player_saves
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "players insert own save" on public.player_saves;
create policy "players insert own save" on public.player_saves
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "players update own save" on public.player_saves;
create policy "players update own save" on public.player_saves
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "public reads leaderboard" on public.leaderboard_entries;
create policy "public reads leaderboard" on public.leaderboard_entries
  for select to anon, authenticated using (true);

-- Scores can only be submitted for the signed-in user; one submission per run ID.
-- This is an initial casual leaderboard guard, not full anti-cheat: authoritative
-- gameplay/replay validation requires a server-side simulation or signed event log.
create or replace function public.submit_run_score(
  p_run_id uuid, p_score integer, p_stage integer, p_kills integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_nickname text;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_run_id is null or p_score < 0 or p_score > 2000000
     or p_stage < 1 or p_stage > 100 or p_kills < 0 or p_kills > 5000 then
    raise exception 'Invalid run statistics';
  end if;
  select coalesce(nullif(raw_user_meta_data->>'nickname',''), split_part(email, '@', 1), 'PLAYER')
    into v_nickname from auth.users where id = v_user_id;
  insert into public.leaderboard_entries(run_id,user_id,nickname,score,stage,kills)
    values(p_run_id,v_user_id,left(v_nickname,20),p_score,p_stage,p_kills)
    on conflict (run_id) do nothing;
end;
$$;

revoke all on function public.submit_run_score(uuid,integer,integer,integer) from public;
grant execute on function public.submit_run_score(uuid,integer,integer,integer) to authenticated;
grant select, insert, update on public.player_saves to authenticated;
grant select on public.leaderboard_entries to anon, authenticated;
