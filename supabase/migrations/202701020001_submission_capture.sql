-- Hack Vault: round-aware submission history and private attachments
create table if not exists public.hackathon_rounds (
  id uuid primary key default gen_random_uuid(),
  hackathon_id uuid not null references public.hackathons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  round_number integer,
  deadline_at timestamptz,
  created_at timestamptz not null default now(),
  unique (hackathon_id, name)
);
create index if not exists hackathon_rounds_owner_idx on public.hackathon_rounds(user_id, hackathon_id);

create table if not exists public.hackathon_submissions (
  id uuid primary key default gen_random_uuid(),
  hackathon_id uuid not null references public.hackathons(id) on delete cascade,
  round_id uuid references public.hackathon_rounds(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  submission_type text not null default 'other',
  status text not null default 'submitted' check (status in ('draft','submitted','confirmed','needs_review')),
  submitted_at timestamptz not null default now(),
  platform_submission_id text,
  receipt_url text default '',
  receipt_reference text default '',
  notes text default '',
  source_url text default '',
  created_at timestamptz not null default now()
);
create index if not exists hackathon_submissions_owner_idx on public.hackathon_submissions(user_id, hackathon_id, submitted_at desc);

create table if not exists public.hackathon_submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.hackathon_submissions(id) on delete cascade,
  hackathon_id uuid not null references public.hackathons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  original_name text not null,
  storage_path text not null,
  mime_type text default 'application/octet-stream',
  size_bytes bigint not null default 0,
  uploaded_at timestamptz not null default now()
);
create index if not exists hackathon_submission_files_submission_idx on public.hackathon_submission_files(user_id, submission_id);

alter table public.hackathon_rounds enable row level security;
alter table public.hackathon_submissions enable row level security;
alter table public.hackathon_submission_files enable row level security;
grant select, insert, update, delete on public.hackathon_rounds, public.hackathon_submissions, public.hackathon_submission_files to authenticated;

drop policy if exists "Users manage own hackathon rounds" on public.hackathon_rounds;
create policy "Users manage own hackathon rounds" on public.hackathon_rounds for all to authenticated
using (user_id = (select auth.uid())) with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.hackathons h where h.id = hackathon_id and h.user_id = (select auth.uid())
  )
);

drop policy if exists "Users manage own hackathon submissions" on public.hackathon_submissions;
create policy "Users manage own hackathon submissions" on public.hackathon_submissions for all to authenticated
using (user_id = (select auth.uid())) with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.hackathons h where h.id = hackathon_id and h.user_id = (select auth.uid())
  ) and (round_id is null or exists (
    select 1 from public.hackathon_rounds r where r.id = round_id and r.hackathon_id = hackathon_id and r.user_id = (select auth.uid())
  ))
);

drop policy if exists "Users manage own submission files" on public.hackathon_submission_files;
create policy "Users manage own submission files" on public.hackathon_submission_files for all to authenticated
using (user_id = (select auth.uid())) with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.hackathon_submissions s where s.id = submission_id and s.hackathon_id = hackathon_id and s.user_id = (select auth.uid())
  )
);

insert into storage.buckets (id, name, public, file_size_limit)
values ('hackathon-submissions', 'hackathon-submissions', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "Users upload own submission files" on storage.objects;
create policy "Users upload own submission files" on storage.objects for insert to authenticated
with check (bucket_id = 'hackathon-submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users read own submission files" on storage.objects;
create policy "Users read own submission files" on storage.objects for select to authenticated
using (bucket_id = 'hackathon-submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users update own submission files" on storage.objects;
create policy "Users update own submission files" on storage.objects for update to authenticated
using (bucket_id = 'hackathon-submissions' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'hackathon-submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own submission files" on storage.objects;
create policy "Users delete own submission files" on storage.objects for delete to authenticated
using (bucket_id = 'hackathon-submissions' and (storage.foldername(name))[1] = (select auth.uid())::text);
