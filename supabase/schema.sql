-- JANSETU baseline schema for Supabase Postgres.
-- Apply only to a dedicated JanSetu project after reviewing the project settings.
create extension if not exists pgcrypto;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 100),
  category text not null check (category in ('Road','Water','Waste','Drainage','Streetlight','Other')),
  area text not null default '' check (char_length(area) <= 120),
  description text not null default '' check (char_length(description) <= 1200),
  latitude double precision,
  longitude double precision,
  photo_path text,
  visibility text not null default 'public' check (visibility in ('public','private')),
  status text not null default 'community_report' check (status in ('community_report','under_review','resolved','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_coordinates_pair check (
    (latitude is null and longitude is null) or
    (latitude between -90 and 90 and longitude between -180 and 180)
  )
);

create index if not exists reports_public_created_idx
  on public.reports (created_at desc) where visibility = 'public';
create index if not exists reports_owner_created_idx
  on public.reports (user_id, created_at desc);

alter table public.reports enable row level security;

-- Do not expose owner identifiers through the public Data API.
revoke all on public.reports from anon, authenticated;
grant select (id, title, category, area, description, latitude, longitude, photo_path, visibility, status, created_at, updated_at)
  on public.reports to anon, authenticated;
grant insert (title, category, area, description, latitude, longitude, photo_path, visibility)
  on public.reports to authenticated;
grant update (title, category, area, description, latitude, longitude, photo_path, visibility)
  on public.reports to authenticated;
grant delete on public.reports to authenticated;

drop policy if exists "Public reports and own reports are readable" on public.reports;
create policy "Public reports and own reports are readable"
  on public.reports for select
  to anon, authenticated
  using (visibility = 'public' or user_id = (select auth.uid()));

drop policy if exists "Signed-in users create their own reports" on public.reports;
create policy "Signed-in users create their own reports"
  on public.reports for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'community_report'
  );

drop policy if exists "Owners edit their own community reports" on public.reports;
create policy "Owners edit their own community reports"
  on public.reports for update
  to authenticated
  using (user_id = (select auth.uid()) and status = 'community_report')
  with check (user_id = (select auth.uid()) and status = 'community_report');

drop policy if exists "Owners delete their own community reports" on public.reports;
create policy "Owners delete their own community reports"
  on public.reports for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Private storage: only the owner can upload/read/delete files in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Users upload their own report photos" on storage.objects;
create policy "Users upload their own report photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'report-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users read their own report photos" on storage.objects;
create policy "Users read their own report photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'report-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete their own report photos" on storage.objects;
create policy "Users delete their own report photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'report-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
