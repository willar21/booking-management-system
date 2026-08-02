-- =============================================================================
-- BarberFlow / Wills Barber Shop — Supabase health check
-- Paste ALL of this into: Supabase Dashboard → SQL Editor → New query → Run
-- Then copy the Results (all tabs/sections) and paste them back in chat.
-- This script is READ-ONLY. It does not change your database.
-- =============================================================================

-- 1) Required tables: present?
select
  t.table_name,
  case when c.relrowsecurity then 'YES' else 'NO' end as rls_enabled,
  case when c.relforcerowsecurity then 'YES' else 'NO' end as rls_forced
from (
  values
    ('profiles'),
    ('bookings'),
    ('services'),
    ('personnel'),
    ('reviews'),
    ('site_settings'),
    ('notifications'),
    ('audit_logs')
) as t(table_name)
left join pg_class c
  on c.relname = t.table_name
 and c.relnamespace = 'public'::regnamespace
order by t.table_name;

-- 2) Columns on each required table (so we can match the app)
select
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'profiles', 'bookings', 'services', 'personnel',
    'reviews', 'site_settings', 'notifications', 'audit_logs'
  )
order by table_name, ordinal_position;

-- 3) RLS policies currently on those tables
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check as with_check_expression
from pg_policies
where schemaname = 'public'
  and tablename in (
    'profiles', 'bookings', 'services', 'personnel',
    'reviews', 'site_settings', 'notifications', 'audit_logs'
  )
order by tablename, policyname;

-- 4) Security helper functions the app / migration expect
select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as args,
  case when p.prosecdef then 'SECURITY DEFINER' else 'SECURITY INVOKER' end as security,
  r.rolname as owner
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
left join pg_roles r on r.oid = p.proowner
where n.nspname = 'public'
  and p.proname in ('is_admin', 'get_personnel_busy_slots')
order by p.proname;

-- 5) Execute grants on get_personnel_busy_slots (anon + authenticated need EXECUTE)
select
  p.proname as function_name,
  r.rolname as grantee,
  has_function_privilege(r.oid, p.oid, 'EXECUTE') as can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join (values ('anon'), ('authenticated'), ('service_role')) as roles(rolname)
join pg_roles r on r.rolname = roles.rolname
where n.nspname = 'public'
  and p.proname = 'get_personnel_busy_slots';

-- 6) Storage buckets the app uses
select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
where name in ('personnel', 'services', 'branding', 'gallery')
order by name;

-- 7) Row counts (sanity — proves tables are usable)
select 'profiles' as table_name, count(*)::bigint as row_count from public.profiles
union all select 'bookings', count(*) from public.bookings
union all select 'services', count(*) from public.services
union all select 'personnel', count(*) from public.personnel
union all select 'reviews', count(*) from public.reviews
union all select 'site_settings', count(*) from public.site_settings
union all select 'notifications', count(*) from public.notifications
union all select 'audit_logs', count(*) from public.audit_logs
order by table_name;

-- 8) Profile roles overview (safe if optional columns are missing)
select
  role,
  count(*) as users
from public.profiles
group by role
order by users desc;

-- 8b) Sample profiles (id + role + name only — no secrets)
select id, role, full_name
from public.profiles
order by case when role = 'admin' then 0 else 1 end, full_name
limit 20;

-- 9) Quick readiness checklist (one-row summary)
select
  (select count(*) = 8 from (
     select unnest(array[
       'profiles','bookings','services','personnel',
       'reviews','site_settings','notifications','audit_logs'
     ]) as name
   ) expected
   where exists (
     select 1 from pg_class c
     where c.relname = expected.name
       and c.relnamespace = 'public'::regnamespace
   )
  ) as all_8_tables_exist,

  (select count(*) = 8 from pg_class c
   where c.relnamespace = 'public'::regnamespace
     and c.relname in (
       'profiles','bookings','services','personnel',
       'reviews','site_settings','notifications','audit_logs'
     )
     and c.relrowsecurity = true
  ) as all_8_have_rls_enabled,

  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'is_admin'
  ) as has_is_admin_fn,

  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'get_personnel_busy_slots'
  ) as has_busy_slots_fn,

  (select count(*) from storage.buckets
   where name in ('personnel','services','branding','gallery')
  ) as storage_buckets_found,

  (select count(*) from public.profiles where role = 'admin') as admin_user_count,
  (select count(*) from public.services where is_active is distinct from false) as active_services,
  (select count(*) from public.personnel where is_active = true) as active_staff;
