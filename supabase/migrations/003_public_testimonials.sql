-- Public testimonials: join reviews → profiles without relying on PostgREST FK embeds
-- (and without exposing all profiles via a broad SELECT policy).

create or replace function public.get_public_testimonials(lim int default 3)
returns table (
  id uuid,
  rating int,
  comment text,
  created_at timestamptz,
  full_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.rating,
    r.comment,
    r.created_at,
    p.full_name
  from public.reviews r
  left join public.profiles p on p.id = r.customer_id
  order by r.created_at desc
  limit greatest(1, least(coalesce(lim, 3), 20));
$$;

revoke all on function public.get_public_testimonials(int) from public;
grant execute on function public.get_public_testimonials(int) to anon, authenticated;

-- Optional: help PostgREST embeds elsewhere if the FK is missing
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'reviews_customer_id_fkey'
  ) then
    alter table public.reviews
      add constraint reviews_customer_id_fkey
      foreign key (customer_id)
      references public.profiles (id)
      on delete cascade;
  end if;
exception
  when others then
    -- Skip if data violates FK or column nullability differs
    raise notice 'reviews_customer_id_fkey not added: %', sqlerrm;
end $$;
