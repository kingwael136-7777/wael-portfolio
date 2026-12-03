-- PORTFOLIO SUPABASE TEST MIGRATION - CORRECTED PROPOSAL FOR REVIEW
-- Not executed. Designed for a NEW, isolated Supabase test project.
-- Do not run in an existing/shared or production project.
--
-- Required manual setup BEFORE running:
-- 1. Create a confirmed owner user in Supabase Auth; obtain its UUID.
-- 2. Disable public signup and unused Auth providers, including anonymous sign-in.
-- 3. In Supabase Dashboard or the Storage API, create bucket portfolio-images:
--       public: true (URLs are public; metadata listing is owner-only)
--       file size limit: 5242880 bytes (5 MiB)
--       allowed MIME types: image/jpeg, image/png, image/webp
--    Storage metadata must not be created or manipulated directly using SQL.
-- 4. Ensure private is NOT listed in Data API exposed schemas.
-- 5. Check ALL existing storage.objects policies and use an isolated project.
--    This migration refuses to proceed if any such policies already exist.
-- 6. Replace the OWNER UUID below with the verified UUID of the owner user.
--    This UUID is an identifier, not a credential. Never paste passwords,
--    service_role keys, or any tokens into this file.
--
-- This is a one-time migration; do not rerun unchanged.
-- Bucket creation, Auth configuration and secret management occur outside SQL.
-- Project and certification image fields store complete public URLs, not paths.
-- URLs refer to known objects in the public portfolio-images bucket; a public
-- bucket does not require public storage.objects SELECT/list permission.
-- media_review stores object paths of potential orphans for manual review only.
-- Before proposing deletion, compare every canonical public URL derived from
-- the object path with all cover_url, gallery_urls and image_url references.
-- Concurrent uploads/edits can race with a scan: recheck immediately before
-- manual deletion, and do not treat a scan as proof that deletion is safe.

begin;

-- Replace this value before running. No owner is invented in this draft.
set local "portfolio.owner_uuid" = 'REPLACE_WITH_VERIFIED_OWNER_UUID';

-- Fail closed before creating anything if configuration is incomplete.
do $preflight$
declare
  v_owner uuid;
  v_bucket storage.buckets%rowtype;
  v_mimes text[] := array['image/jpeg', 'image/png', 'image/webp'];
begin
  begin
    v_owner := current_setting('portfolio.owner_uuid')::uuid;
  exception when others then
    raise exception 'Set portfolio.owner_uuid to the verified Auth owner UUID';
  end;

  if not exists (select 1 from auth.users where id = v_owner) then
    raise exception 'Owner UUID does not exist in auth.users';
  end if;

  select * into v_bucket
  from storage.buckets
  where id = 'portfolio-images';

  if not found then
    raise exception 'Create portfolio-images via Dashboard or Storage API first';
  end if;

  if v_bucket.public is distinct from true
     or v_bucket.file_size_limit is distinct from 5242880::bigint
     or v_bucket.allowed_mime_types is null
     or not (v_bucket.allowed_mime_types @> v_mimes
             and v_bucket.allowed_mime_types <@ v_mimes) then
    raise exception 'Bucket must be public, limit 5242880 bytes, and allow only JPEG/PNG/WebP';
  end if;

  if exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'storage' and tablename = 'objects'
  ) then
    raise exception 'Existing storage.objects policies found; review them and use an isolated test project';
  end if;
end;
$preflight$;

-- Schema must remain unexposed through the Data API.
create schema if not exists private;
revoke create on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Exactly zero or one owner. Empty means nobody may write.
create table private.portfolio_owner (
  singleton boolean primary key default true check (singleton = true),
  user_id uuid not null unique references auth.users(id) on delete restrict
);

alter table private.portfolio_owner enable row level security;
revoke all on private.portfolio_owner from public, anon, authenticated;

-- Defense-in-depth: client roles receive no table grants and these policies
-- also deny direct RLS access. The trusted function owner bypasses table RLS.
create policy portfolio_owner_deny_select
on private.portfolio_owner for select to anon, authenticated using (false);

create policy portfolio_owner_deny_insert
on private.portfolio_owner for insert to anon, authenticated with check (false);

create policy portfolio_owner_deny_update
on private.portfolio_owner for update to anon, authenticated
using (false) with check (false);

create policy portfolio_owner_deny_delete
on private.portfolio_owner for delete to anon, authenticated using (false);

insert into private.portfolio_owner (user_id)
values (current_setting('portfolio.owner_uuid')::uuid);

-- Must be created by the trusted migration/table owner.
create function private.is_portfolio_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from private.portfolio_owner as o
    where o.user_id = (select auth.uid())
  );
$function$;

revoke all on function private.is_portfolio_owner() from public, anon, authenticated;
grant execute on function private.is_portfolio_owner() to authenticated;

-- Server-side gate can call this using the signed-in user's JWT.
-- It returns only a boolean; it does not expose the owner table or UUID.
create function public.is_portfolio_owner()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $function$
  select private.is_portfolio_owner();
$function$;

revoke all on function public.is_portfolio_owner() from public, anon, authenticated;
grant execute on function public.is_portfolio_owner() to authenticated;

create table public.projects (
  id text primary key default gen_random_uuid()::text,
  title text not null check (char_length(btrim(title)) > 0),
  description text not null check (char_length(btrim(description)) > 0),
  tools text[] not null default '{}'::text[],
  features text[] not null default '{}'::text[],
  questions text[] not null default '{}'::text[],
  status text not null default '',
  cover_url text,
  gallery_urls text[] not null default '{}'::text[],
  live_url text,
  linkedin_url text,
  file_url text,
  github_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.certifications (
  id text primary key default gen_random_uuid()::text,
  title text not null check (char_length(btrim(title)) > 0),
  organization text not null check (char_length(btrim(organization)) > 0),
  date_label text not null default '',
  image_url text,
  verification_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Owner-only review ledger: candidate paths, not proof of an orphan.
-- Scanning must tolerate concurrent uploads and incomplete/failed scans.
create table public.media_review (
  storage_path text primary key check (char_length(btrim(storage_path)) > 0),
  detected_at timestamptz not null default now(),
  last_checked_at timestamptz not null default now(),
  reason text not null default 'unreferenced_candidate',
  review_status text not null default 'pending'
    check (review_status in ('pending', 'referenced', 'reviewed'))
);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger projects_set_updated_at
before update on public.projects
for each row execute function private.set_updated_at();

create trigger certifications_set_updated_at
before update on public.certifications
for each row execute function private.set_updated_at();

create index projects_display_order_idx on public.projects (sort_order, id);
create index certifications_display_order_idx on public.certifications (sort_order, id);
create index media_review_status_detected_idx on public.media_review (review_status, detected_at);

alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;

create policy projects_public_select
on public.projects for select to anon, authenticated using (true);

create policy projects_owner_insert
on public.projects for insert to authenticated
with check ((select private.is_portfolio_owner()));

create policy projects_owner_update
on public.projects for update to authenticated
using ((select private.is_portfolio_owner()))
with check ((select private.is_portfolio_owner()));

create policy projects_owner_delete
on public.projects for delete to authenticated
using ((select private.is_portfolio_owner()));

alter table public.certifications enable row level security;
revoke all on public.certifications from public, anon, authenticated;
grant select on public.certifications to anon, authenticated;
grant insert, update, delete on public.certifications to authenticated;

create policy certifications_public_select
on public.certifications for select to anon, authenticated using (true);

create policy certifications_owner_insert
on public.certifications for insert to authenticated
with check ((select private.is_portfolio_owner()));

create policy certifications_owner_update
on public.certifications for update to authenticated
using ((select private.is_portfolio_owner()))
with check ((select private.is_portfolio_owner()));

create policy certifications_owner_delete
on public.certifications for delete to authenticated
using ((select private.is_portfolio_owner()));

-- Potential-orphan review ledger: owner-only, no anonymous reads or writes.
alter table public.media_review enable row level security;
revoke all on public.media_review from public, anon, authenticated;
grant select, insert, update, delete on public.media_review to authenticated;

create policy media_review_owner_select
on public.media_review for select to authenticated
using ((select private.is_portfolio_owner()));

create policy media_review_owner_insert
on public.media_review for insert to authenticated
with check ((select private.is_portfolio_owner()));

create policy media_review_owner_update
on public.media_review for update to authenticated
using ((select private.is_portfolio_owner()))
with check ((select private.is_portfolio_owner()));

create policy media_review_owner_delete
on public.media_review for delete to authenticated
using ((select private.is_portfolio_owner()));

-- A public bucket serves known object URLs without a SELECT policy.
-- There is NO public storage.objects SELECT/listing policy. Only the owner
-- can list metadata, upload, update or delete objects in this bucket.
create policy portfolio_images_owner_select
on storage.objects for select to authenticated
using (
  bucket_id = 'portfolio-images'
  and (select private.is_portfolio_owner())
);

create policy portfolio_images_owner_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'portfolio-images'
  and (select private.is_portfolio_owner())
);

create policy portfolio_images_owner_update
on storage.objects for update to authenticated
using (
  bucket_id = 'portfolio-images'
  and (select private.is_portfolio_owner())
)
with check (
  bucket_id = 'portfolio-images'
  and (select private.is_portfolio_owner())
);

create policy portfolio_images_owner_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'portfolio-images'
  and (select private.is_portfolio_owner())
);

commit;
