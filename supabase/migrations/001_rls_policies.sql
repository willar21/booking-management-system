-- AUTHZ-001 / AUTHZ-002 / AUTH-002 / FORM-001
-- Apply in Supabase SQL editor (or via supabase db push).
-- Frontend ProtectedRoute is UX only; this is the real security layer.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Availability slots without exposing customer PII (used by booking calendar)
create or replace function public.get_personnel_busy_slots(
  p_personnel_id uuid,
  p_day_start timestamptz,
  p_day_end timestamptz
)
returns table (start_time timestamptz, end_time timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select b.start_time, b.end_time
  from public.bookings b
  where b.personnel_id = p_personnel_id
    and b.start_time >= p_day_start
    and b.start_time <= p_day_end
    and b.status in ('CONFIRMED', 'PENDING');
$$;

grant execute on function public.get_personnel_busy_slots(uuid, timestamptz, timestamptz) to anon, authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

alter table public.bookings enable row level security;

drop policy if exists "bookings_select_own_or_admin" on public.bookings;
create policy "bookings_select_own_or_admin" on public.bookings
  for select using (
    public.is_admin()
    or customer_id = auth.uid()
  );

drop policy if exists "bookings_insert_customer_or_guest" on public.bookings;
create policy "bookings_insert_customer_or_guest" on public.bookings
  for insert with check (
    public.is_admin()
    or customer_id is null
    or customer_id = auth.uid()
  );

drop policy if exists "bookings_update_own_or_admin" on public.bookings;
create policy "bookings_update_own_or_admin" on public.bookings
  for update using (
    public.is_admin()
    or customer_id = auth.uid()
  );

drop policy if exists "bookings_delete_admin" on public.bookings;
create policy "bookings_delete_admin" on public.bookings
  for delete using (public.is_admin());

alter table public.services enable row level security;

drop policy if exists "services_select_active_or_admin" on public.services;
create policy "services_select_active_or_admin" on public.services
  for select using (is_active is distinct from false or public.is_admin());

drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write" on public.services
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.personnel enable row level security;

drop policy if exists "personnel_select_active_or_admin" on public.personnel;
create policy "personnel_select_active_or_admin" on public.personnel
  for select using (is_active = true or public.is_admin());

drop policy if exists "personnel_admin_write" on public.personnel;
create policy "personnel_admin_write" on public.personnel
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.reviews enable row level security;

drop policy if exists "reviews_select_public" on public.reviews;
create policy "reviews_select_public" on public.reviews
  for select using (true);

drop policy if exists "reviews_insert_own" on public.reviews;
create policy "reviews_insert_own" on public.reviews
  for insert with check (customer_id = auth.uid());

alter table public.site_settings enable row level security;

drop policy if exists "site_settings_select_public" on public.site_settings;
create policy "site_settings_select_public" on public.site_settings
  for select using (true);

drop policy if exists "site_settings_admin_write" on public.site_settings;
create policy "site_settings_admin_write" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.notifications enable row level security;

drop policy if exists "notifications_own" on public.notifications;
create policy "notifications_own" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.audit_logs enable row level security;

drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());
