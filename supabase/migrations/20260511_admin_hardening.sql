-- Admin schema hardening for Firebase -> Supabase migration.

create extension if not exists pgcrypto;

create table if not exists public.admins (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password text not null,
  role text not null default 'admin',
  permissions jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admins_role on public.admins(role);
create index if not exists idx_admins_is_active on public.admins(is_active);

alter table if exists public.admins enable row level security;

drop policy if exists "admins_select_authenticated" on public.admins;
create policy "admins_select_authenticated"
on public.admins
for select
to authenticated
using (true);

drop policy if exists "admins_write_service_role" on public.admins;
create policy "admins_write_service_role"
on public.admins
for all
to service_role
using (true)
with check (true);

-- Restrict insecure function execution and set deterministic search_path.
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'handle_new_user'
  ) then
    alter function public.handle_new_user() set search_path = public;
    revoke execute on function public.handle_new_user() from public;
    revoke execute on function public.handle_new_user() from anon;
    revoke execute on function public.handle_new_user() from authenticated;
  end if;
end $$;
