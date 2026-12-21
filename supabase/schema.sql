-- ============================================================================
-- Login & Signup App - Supabase database schema
-- ============================================================================
-- Apply this file in the Supabase SQL Editor, or apply the files in
-- supabase/migrations/ with the Supabase CLI. It is safe to run more than once.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Profiles table: one row per Supabase Auth user
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile for each Supabase Auth user.';

-- ----------------------------------------------------------------------------
-- 2. Row Level Security: users can only read and change their own profile
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

-- Anonymous visitors get no access at all.
revoke all on table public.profiles from anon;
grant select, insert, update on table public.profiles to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Automatically create a profile row when a user signs up
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Backfill profiles for auth users that already exist
-- ----------------------------------------------------------------------------
insert into public.profiles (id, full_name, email)
select
  id,
  coalesce(
    nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(email, ''), '@', 1)
  ),
  coalesce(email, '')
from auth.users
on conflict (id) do nothing;
