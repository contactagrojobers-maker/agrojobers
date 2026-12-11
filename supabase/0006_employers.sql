-- Agrojobers v2 : comptes employeurs.
-- Un employeur s'enregistre à sa première offre (téléphone + mot de passe), puis se reconnecte pour les suivantes.
-- « trusted » = employeur de confiance : ses nouvelles offres sont publiées sans validation.

create table if not exists public.employers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 2 and 160),
  phone text not null,
  whatsapp text,
  city text,
  region text not null,
  logo_path text,
  trusted boolean not null default false,
  status public.review_status not null default 'approved',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists employers_touch on public.employers;
create trigger employers_touch before update on public.employers for each row execute function public.touch_updated_at();
drop trigger if exists employers_delete_user on public.employers;
create trigger employers_delete_user after delete on public.employers for each row execute function public.delete_member_user();

alter table public.employers enable row level security;
drop policy if exists "admin all" on public.employers;
create policy "admin all" on public.employers for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.employers to authenticated;
grant all on public.employers to service_role;

alter table public.job_offers add column if not exists employer_id uuid references public.employers(id) on delete set null;
create index if not exists job_offers_employer_idx on public.job_offers (employer_id);

-- Le nom de l'employeur devient visible sur les offres (jamais son téléphone).
create or replace view public.public_job_offers with (security_invoker = false) as
  select id, title, wanted_level, description, city, region, created_at, contract_type, salary, deadline, employer_name
  from public.job_offers
  where status = 'approved' and (deadline is null or deadline >= current_date);
grant select on public.public_job_offers to anon, authenticated;

notify pgrst, 'reload schema';
