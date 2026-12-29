-- HackVault Database Schema for Supabase (Postgres + Auth + Storage)
-- Uses TO authenticated, (select auth.uid()), WITH CHECK, and fixed search_path.

-- 1. Hackathons table
create table if not exists public.hackathons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  platform text default '',
  organizer text default '',
  status text not null default 'applied',
  mode text default 'Online',
  location text default '',
  theme text default '',
  prize_pool text default '',
  result text default '',
  applied_date text default '',
  deadline_date text default '',
  event_date text default '',
  hackathon_url text default '',
  discord_url text default '',
  project jsonb not null default '{}'::jsonb,
  team jsonb not null default '{"name":"","inviteCode":"","members":[]}'::jsonb,
  ppt_link text default '',
  ppt_notes text default '',
  ppt_file jsonb default null,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Composite index matching: WHERE user_id = ... ORDER BY updated_at DESC
create index if not exists hackathons_user_updated_idx
  on public.hackathons(user_id, updated_at desc);

-- Auto-update updated_at timestamp on edits (SECURITY INVOKER, fixed search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists hackathons_set_updated_at on public.hackathons;
create trigger hackathons_set_updated_at
  before update on public.hackathons
  for each row execute function public.set_updated_at();

-- 2. Enable Row Level Security & explicit grants
alter table public.hackathons enable row level security;

revoke all on table public.hackathons from anon;
grant select, insert, update, delete on table public.hackathons to authenticated;

drop policy if exists "Users can view own hackathons" on public.hackathons;
create policy "Users can view own hackathons"
  on public.hackathons for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own hackathons" on public.hackathons;
create policy "Users can insert own hackathons"
  on public.hackathons for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own hackathons" on public.hackathons;
create policy "Users can update own hackathons"
  on public.hackathons for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own hackathons" on public.hackathons;
create policy "Users can delete own hackathons"
  on public.hackathons for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Private Storage bucket for PPT / PDF pitch decks (50 MB max)
insert into storage.buckets (id, name, public, file_size_limit)
values ('ppt-decks', 'ppt-decks', false, 52428800)
on conflict (id) do nothing;

-- Storage RLS: users can only access files inside their own folder (<user_id>/...)
drop policy if exists "Users can upload own PPTs" on storage.objects;
create policy "Users can upload own PPTs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'ppt-decks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can view own PPTs" on storage.objects;
create policy "Users can view own PPTs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'ppt-decks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update own PPTs" on storage.objects;
create policy "Users can update own PPTs"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'ppt-decks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'ppt-decks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete own PPTs" on storage.objects;
create policy "Users can delete own PPTs"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'ppt-decks'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
