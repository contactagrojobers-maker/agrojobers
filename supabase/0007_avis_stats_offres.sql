-- AgroJobers 0007 : offres pourvues/expirées, avis, statistiques de visite.
-- Prérequis : 0006_employers.sql doit déjà avoir été exécuté.

-- 1) Offres : clôture (« poste pourvu ») et expiration automatique après 60 jours
alter table public.job_offers add column if not exists closed_at timestamptz;
alter table public.job_offers add column if not exists expires_at timestamptz not null default (now() + interval '60 days');

create or replace view public.public_job_offers with (security_invoker = false) as
  select id, title, wanted_level, description, city, region, created_at, contract_type, salary, deadline, employer_name, employer_id
  from public.job_offers
  where status = 'approved' and closed_at is null and expires_at > now()
    and (deadline is null or deadline >= current_date);
grant select on public.public_job_offers to anon, authenticated;

-- 2) Avis (professionnels, prestataires, employeurs)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  target_kind text not null check (target_kind in ('professional', 'provider', 'employer')),
  target_id uuid not null,
  rating numeric(2,1) not null check (rating >= 1 and rating <= 5 and (rating * 2) = round(rating * 2)),
  comment text not null check (char_length(comment) between 20 and 1000),
  author_name text not null,
  author_phone text not null,           -- jamais affiché publiquement
  author_email text,
  status public.review_status not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now(),
  unique (target_kind, target_id, author_phone)
);
create index if not exists reviews_target on public.reviews (target_kind, target_id, status);
alter table public.reviews enable row level security;
drop policy if exists "admin all" on public.reviews;
create policy "admin all" on public.reviews for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;

create or replace view public.public_reviews with (security_invoker = false) as
  select id, target_kind, target_id, rating, comment, created_at,
         split_part(author_name, ' ', 1) || case when position(' ' in trim(author_name)) > 0
           then ' ' || upper(left(split_part(trim(author_name), ' ', 2), 1)) || '.' else '' end as author_display
  from public.reviews where status = 'approved';
grant select on public.public_reviews to anon, authenticated;

create or replace view public.public_ratings with (security_invoker = false) as
  select target_kind, target_id, round(avg(rating), 1) as avg_rating, count(*)::int as review_count
  from public.reviews where status = 'approved' group by target_kind, target_id;
grant select on public.public_ratings to anon, authenticated;

-- 3) Visites : un visiteur anonyme = un identifiant aléatoire, compté une fois par jour et par page
create table if not exists public.visits (
  day date not null default ((now() at time zone 'Africa/Douala')::date),
  visitor text not null,
  path text not null,
  created_at timestamptz not null default now(),
  primary key (day, visitor, path)
);
alter table public.visits enable row level security;
drop policy if exists "admin read" on public.visits;
create policy "admin read" on public.visits for select using (public.is_admin());
grant select on public.visits to authenticated;
grant all on public.visits to service_role;

-- 4) Statistiques pour l'admin
create or replace function public.admin_stats(days int default 30)
returns table (day date, visitors bigint, views bigint, professionals bigint, providers bigint, employers bigint, offers bigint, contacts bigint, reviews bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  select d::date,
    (select count(distinct v.visitor) from public.visits v where v.day = d::date),
    (select count(*) from public.visits v where v.day = d::date),
    (select count(*) from public.professionals x where not x.is_demo and (x.created_at at time zone 'Africa/Douala')::date = d::date),
    (select count(*) from public.providers x where not x.is_demo and (x.created_at at time zone 'Africa/Douala')::date = d::date),
    (select count(*) from public.employers x where (x.created_at at time zone 'Africa/Douala')::date = d::date),
    (select count(*) from public.job_offers x where not x.is_demo and (x.created_at at time zone 'Africa/Douala')::date = d::date),
    (select count(*) from public.contact_requests x where (x.created_at at time zone 'Africa/Douala')::date = d::date),
    (select count(*) from public.reviews x where (x.created_at at time zone 'Africa/Douala')::date = d::date)
  from generate_series(((now() at time zone 'Africa/Douala')::date - (greatest(days,1) - 1)), (now() at time zone 'Africa/Douala')::date, interval '1 day') d
  order by 1 desc;
end $$;

create or replace function public.admin_visit_totals(days int default 30)
returns table (unique_visitors bigint, views bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select count(distinct v.visitor), count(*) from public.visits v
    where v.day > ((now() at time zone 'Africa/Douala')::date - greatest(days,1));
end $$;

create or replace function public.admin_top_pages(days int default 30)
returns table (path text, visitors bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select v.path, count(distinct v.visitor) from public.visits v
    where v.day > ((now() at time zone 'Africa/Douala')::date - greatest(days,1))
    group by v.path order by 2 desc limit 10;
end $$;

revoke all on function public.admin_stats(int), public.admin_visit_totals(int), public.admin_top_pages(int) from public;
grant execute on function public.admin_stats(int), public.admin_visit_totals(int), public.admin_top_pages(int) to authenticated;

notify pgrst, 'reload schema';
