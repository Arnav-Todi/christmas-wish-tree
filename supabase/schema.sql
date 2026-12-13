-- ═══════════════════════════════════════════════════════════════
--  Christmas Wish Tree — database + security rules
--  Paste this whole file into Supabase → SQL Editor → Run.
--
--  ⚠️  BEFORE RUNNING: replace  YOUR_EMAIL@gmail.com  below with the
--      Google account you'll use as the tree's owner (admin).
-- ═══════════════════════════════════════════════════════════════

-- 1. Who is the owner? (only this Google account sees every wish)
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'YOUR_EMAIL@gmail.com';
$$;

-- 2. The table: exactly one row (one wish) per Google account
create table if not exists public.wishes (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  ornament_id uuid not null default gen_random_uuid() unique,   -- public id, so user ids are never exposed
  name        text not null check (char_length(name) between 1 and 40),
  wish        text not null check (char_length(wish) between 1 and 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 3. Guard: visitors can't fake who they are or when they posted
--    (otherwise someone could set created_at in the future and edit forever)
create or replace function public.wishes_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.user_id     := auth.uid();
    new.ornament_id := gen_random_uuid();
    new.created_at  := now();
  else
    new.user_id     := old.user_id;
    new.ornament_id := old.ornament_id;
    new.created_at  := old.created_at;
  end if;
  new.updated_at := now();
  new.name := btrim(new.name);
  new.wish := btrim(new.wish);
  return new;
end;
$$;

drop trigger if exists wishes_guard on public.wishes;
create trigger wishes_guard
  before insert or update on public.wishes
  for each row execute function public.wishes_guard();

-- 4. Row Level Security: the actual privacy rules
alter table public.wishes enable row level security;
revoke all on public.wishes from anon;   -- signed-out people get nothing

drop policy if exists "add my own wish"            on public.wishes;
drop policy if exists "read my own wish or admin"  on public.wishes;
drop policy if exists "edit my wish within 10 min" on public.wishes;
drop policy if exists "admin can remove wishes"    on public.wishes;

create policy "add my own wish" on public.wishes
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "read my own wish or admin" on public.wishes
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "edit my wish within 10 min" on public.wishes
  for update to authenticated
  using (user_id = auth.uid() and created_at > now() - interval '10 minutes')
  with check (user_id = auth.uid());

create policy "admin can remove wishes" on public.wishes
  for delete to authenticated
  using (public.is_admin());

-- 5. The tree: everyone signed in sees every NAME,
--    but wish text only for their own ornament (or everything for the admin).
create or replace function public.get_tree()
returns table (ornament_id uuid, name text, is_mine boolean, wish text, created_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select w.ornament_id,
         w.name,
         w.user_id = auth.uid(),
         case when w.user_id = auth.uid() or public.is_admin() then w.wish end,
         w.created_at
  from public.wishes w
  where auth.uid() is not null
  order by w.created_at;
$$;

revoke all on function public.get_tree() from public, anon;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.get_tree() to authenticated;
grant execute on function public.is_admin() to authenticated;
