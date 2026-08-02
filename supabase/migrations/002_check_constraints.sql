-- FORM-001 — server-side constraints (run in Supabase SQL editor)
-- Complements RLS; rejects invalid client payloads at the DB layer.

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'bookings_status_check'
  ) then
    alter table public.bookings
      add constraint bookings_status_check
      check (status in ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'bookings_time_order_check'
  ) then
    alter table public.bookings
      add constraint bookings_time_order_check
      check (end_time > start_time);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reviews_rating_check'
  ) then
    alter table public.reviews
      add constraint reviews_rating_check
      check (rating between 1 and 5);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'services_price_nonneg'
  ) then
    alter table public.services
      add constraint services_price_nonneg
      check (price >= 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'services_duration_positive'
  ) then
    alter table public.services
      add constraint services_duration_positive
      check (duration_minutes > 0);
  end if;
end $$;
