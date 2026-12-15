-- Haas China Trek — Supabase schema. Idempotent: safe to run again.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar text not null default '🐼' check (char_length(avatar) <= 16),
  group_id uuid references public.groups (id),
  daily_goal int not null default 60 check (daily_goal between 10 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.item_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 32),
  ease real not null default 2.5,
  interval_days real not null default 0,
  due_at timestamptz not null default now(),
  reps int not null default 0,
  lapses int not null default 0,
  last_seen timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists public.daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  xp int not null default 0 check (xp between 0 and 100000),
  minutes int not null default 0 check (minutes between 0 and 1440),
  items_learned int not null default 0 check (items_learned between 0 and 10000),
  primary key (user_id, day)
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 32),
  message text not null check (char_length(message) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists item_progress_due on public.item_progress (user_id, due_at);
create index if not exists daily_activity_day on public.daily_activity (day);
create index if not exists profiles_group on public.profiles (group_id);

-- ---------------------------------------------------------------- helpers
create or replace function public.my_group_id()
returns uuid language sql stable security definer set search_path = public as $$
  select group_id from public.profiles where id = auth.uid()
$$;

-- anyone (also anon) can check an invite code before signing up; returns only true/false
create or replace function public.check_invite(code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.groups where lower(invite_code) = lower(trim(code)))
$$;

-- the ONLY way to get a group_id: needs a valid invite code
create or replace function public.join_group(code text, p_display_name text, p_avatar text default '🐼')
returns text language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select * into g from public.groups where lower(invite_code) = lower(trim(code));
  if g.id is null then
    raise exception 'invalid invite code' using errcode = 'P0001';
  end if;
  insert into public.profiles (id, display_name, avatar, group_id)
  values (auth.uid(), left(trim(p_display_name), 40), coalesce(nullif(p_avatar, ''), '🐼'), g.id)
  on conflict (id) do update
    set group_id = excluded.group_id,
        display_name = excluded.display_name,
        avatar = excluded.avatar,
        updated_at = now();
  return g.name;
end;
$$;

-- ---------------------------------------------------------------- RLS
alter table public.groups enable row level security;
alter table public.profiles enable row level security;
alter table public.item_progress enable row level security;
alter table public.daily_activity enable row level security;
alter table public.reports enable row level security;

drop policy if exists groups_read_own on public.groups;
create policy groups_read_own on public.groups for select to authenticated
  using (id = public.my_group_id());

drop policy if exists profiles_read_group on public.profiles;
create policy profiles_read_group on public.profiles for select to authenticated
  using (id = auth.uid() or group_id = public.my_group_id());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists progress_own on public.item_progress;
create policy progress_own on public.item_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists activity_read_group on public.daily_activity;
create policy activity_read_group on public.daily_activity for select to authenticated
  using (user_id = auth.uid() or user_id in (
    select id from public.profiles where group_id = public.my_group_id() and group_id is not null));
drop policy if exists activity_insert_own on public.daily_activity;
create policy activity_insert_own on public.daily_activity for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists activity_update_own on public.daily_activity;
create policy activity_update_own on public.daily_activity for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------- privileges
revoke all on public.groups, public.profiles, public.item_progress, public.daily_activity, public.reports from anon;
revoke insert, update, delete on public.groups from authenticated;
grant select on public.groups to authenticated;
-- profiles: no direct insert (join_group does it); group_id can't be updated directly
revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, avatar, daily_goal, updated_at) on public.profiles to authenticated;
grant select, insert, update, delete on public.item_progress to authenticated;
grant select, insert, update on public.daily_activity to authenticated;
revoke select, update, delete on public.reports from authenticated;
grant insert on public.reports to authenticated;

revoke execute on function public.join_group(text, text, text) from public, anon;
grant execute on function public.join_group(text, text, text) to authenticated;
revoke execute on function public.check_invite(text) from public;
grant execute on function public.check_invite(text) to anon, authenticated;
revoke execute on function public.my_group_id() from public, anon;
grant execute on function public.my_group_id() to authenticated;
alter table public.profiles alter column daily_goal set default 60;
