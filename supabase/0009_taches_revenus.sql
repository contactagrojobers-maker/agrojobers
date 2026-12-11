-- AgroJobers 0009 : tâches ponctuelles + chiffre d'affaires.
-- Prérequis : 0008 exécuté.

-- 1) Annonces : emploi (job) ou tâche ponctuelle (task)
alter table public.job_offers add column if not exists kind text not null default 'job' check (kind in ('job', 'task'));
alter table public.job_offers add column if not exists task_type text;

create or replace view public.public_job_offers with (security_invoker = false) as
  select id, title, wanted_level, description, city, region, created_at, contract_type, salary, deadline, employer_name, employer_id, kind, task_type
  from public.job_offers
  where status = 'approved' and closed_at is null and expires_at > now()
    and (deadline is null or deadline >= current_date);
grant select on public.public_job_offers to anon, authenticated;

-- 2) Profils et entreprises disponibles pour des tâches ponctuelles
alter table public.professionals add column if not exists available_for_tasks boolean not null default false;
alter table public.providers add column if not exists available_for_tasks boolean not null default false;

create or replace view public.public_professionals with (security_invoker = false) as
  select id, full_name, job_title, level, skills, city, region, experience_years, bio, photo_path, created_at, available_for_tasks
  from public.professionals where status = 'approved';
grant select on public.public_professionals to anon, authenticated;

create or replace view public.public_providers with (security_invoker = false) as
  select id, company_name, services, city, region, description, logo_path, created_at, available_for_tasks
  from public.providers where status = 'approved';
grant select on public.public_providers to anon, authenticated;

-- 3) Chiffre d'affaires : montant encaissé par demande de contact
alter table public.contact_requests add column if not exists paid_at timestamptz;

create or replace function public.admin_revenue(days int default 30)
returns table (day date, amount bigint, paid bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  select d::date,
    coalesce((select sum(c.fee_xaf) from public.contact_requests c where c.paid_at is not null and (c.paid_at at time zone 'Africa/Douala')::date = d::date), 0)::bigint,
    (select count(*) from public.contact_requests c where c.paid_at is not null and (c.paid_at at time zone 'Africa/Douala')::date = d::date)
  from generate_series(((now() at time zone 'Africa/Douala')::date - (greatest(days,1) - 1)), (now() at time zone 'Africa/Douala')::date, interval '1 day') d
  order by 1 desc;
end $$;

create or replace function public.admin_revenue_total()
returns table (amount bigint, paid bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select coalesce(sum(c.fee_xaf), 0)::bigint, count(*) from public.contact_requests c where c.paid_at is not null;
end $$;

revoke all on function public.admin_revenue(int), public.admin_revenue_total() from public;
grant execute on function public.admin_revenue(int), public.admin_revenue_total() to authenticated;

notify pgrst, 'reload schema';
