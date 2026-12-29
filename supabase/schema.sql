-- TimeLeap database setup. Paste all of this into Supabase > SQL Editor > New query, then click Run.
-- Each user gets one row holding their calendar, schedule, to-dos, projects, timer and settings.

create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

-- People can only see and change their own row.
drop policy if exists "Read own state" on public.user_state;
create policy "Read own state" on public.user_state
  for select using (auth.uid() = user_id);

drop policy if exists "Insert own state" on public.user_state;
create policy "Insert own state" on public.user_state
  for insert with check (auth.uid() = user_id);

drop policy if exists "Update own state" on public.user_state;
create policy "Update own state" on public.user_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Delete own state" on public.user_state;
create policy "Delete own state" on public.user_state
  for delete using (auth.uid() = user_id);
