-- Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- One row per user holds the whole app state as JSON.

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb  not null,
  updated_at bigint not null default 0
);

alter table public.user_data enable row level security;

create policy "own row: select" on public.user_data
  for select using (auth.uid() = user_id);

create policy "own row: insert" on public.user_data
  for insert with check (auth.uid() = user_id);

create policy "own row: update" on public.user_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own row: delete" on public.user_data
  for delete using (auth.uid() = user_id);
