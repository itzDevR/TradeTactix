-- ============================================
-- CONTACTS & PROFILES SETUP FOR TRADETACTIX
-- ============================================

-- Create contacts table
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz default now()
);

-- Create profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  avatar_url text,
  updated_at timestamptz default now()
);

-- Enable Row Level Security (RLS)
alter table public.contacts enable row level security;
alter table public.profiles enable row level security;

-- -------------------
-- Contacts policies
-- -------------------
create policy "Anyone can create contacts"
  on public.contacts
  for insert
  to public
  with check (true);

create policy "Authenticated users can view their contacts"
  on public.contacts
  for select
  to authenticated
  using (email in (select email from auth.users where id = auth.uid()));

-- -------------------
-- Profiles policies
-- -------------------
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- -------------------
-- Trigger to auto-create profile on signup
-- -------------------

-- Drop old trigger if it exists
drop trigger if exists create_profile_on_signup on auth.users;
drop function if exists public.create_profile_for_user();

create or replace function public.create_profile_for_user()
returns trigger
set search_path = public
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$;

create trigger create_profile_on_signup
  after insert on auth.users
  for each row
  execute function public.create_profile_for_user();
