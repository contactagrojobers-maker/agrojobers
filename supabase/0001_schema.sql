-- Agrojobers v2 : schéma simplifié, administré par l'équipe.
-- Pour un NOUVEAU projet Supabase (ou après avoir vidé l'ancien schéma).
-- Principe : le public ne parle jamais directement aux tables.
--   * Inscriptions / demandes : via l'API Vercel (clé serveur), après anti-spam.
--   * Visiteurs : lecture seule des profils validés, via des vues sans contacts.
--   * Admin : compte Supabase Auth listé dans public.admins.

create extension if not exists pgcrypto;

create type public.review_status as enum ('pending', 'approved', 'rejected');
create type public.request_status as enum ('new', 'in_progress', 'done', 'cancelled');
create type public.target_kind as enum ('professional', 'provider');

-- Administrateurs
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Professionnels (une personne)
create table public.professionals (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  job_title text not null check (char_length(job_title) between 2 and 120),
  level text check (level in ('ouvrier', 'technicien', 'ingenieur', 'autre')),
  skills text[] not null default '{}',
  city text not null,
  region text not null,
  experience_years smallint check (experience_years between 0 and 60),
  bio text check (char_length(bio) <= 1500),
  phone text not null,        -- jamais exposé publiquement
  whatsapp text,              -- jamais exposé publiquement
  photo_path text,
  status public.review_status not null default 'pending',
  admin_note text,
  is_demo boolean not null default false,  -- exemple de lancement, supprimable en un clic
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prestataires (une entreprise)
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (char_length(company_name) between 2 and 160),
  services text[] not null default '{}',
  city text not null,
  region text not null,
  description text check (char_length(description) <= 2000),
  contact_name text not null,
  phone text not null,        -- jamais exposé publiquement
  whatsapp text,
  logo_path text,
  status public.review_status not null default 'pending',
  admin_note text,
  is_demo boolean not null default false,  -- exemple de lancement, supprimable en un clic
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Offres d'emploi (l'employeur n'a pas de compte : ses coordonnées restent privées)
create table public.job_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  wanted_level text check (wanted_level in ('ouvrier', 'technicien', 'ingenieur', 'autre')),
  description text not null check (char_length(description) <= 3000),
  city text,
  region text not null,
  employer_name text not null,
  employer_phone text not null,   -- jamais exposé publiquement
  status public.review_status not null default 'pending',
  admin_note text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- Demandes de contact : l'employeur veut joindre un profil, l'équipe fait la mise en relation
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  target_kind public.target_kind not null,
  target_id uuid not null,
  requester_name text not null,
  requester_phone text not null,
  message text check (char_length(message) <= 1000),
  status public.request_status not null default 'new',
  fee_xaf integer check (fee_xaf >= 0),   -- montant encaissé, saisi par l'admin
  admin_note text,
  created_at timestamptz not null default now()
);

create index on public.professionals (status, created_at desc);
create index on public.providers (status, created_at desc);
create index on public.job_offers (status, created_at desc);
create index on public.contact_requests (status, created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end; $$;
create trigger professionals_touch before update on public.professionals for each row execute function public.touch_updated_at();
create trigger providers_touch before update on public.providers for each row execute function public.touch_updated_at();

-- RLS : tout est fermé, seul l'admin accède aux tables brutes.
alter table public.admins enable row level security;
alter table public.professionals enable row level security;
alter table public.providers enable row level security;
alter table public.job_offers enable row level security;
alter table public.contact_requests enable row level security;

create policy "admin all" on public.professionals for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all" on public.providers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all" on public.job_offers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all" on public.contact_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin reads admins" on public.admins for select to authenticated using (public.is_admin());

-- Vues publiques : profils validés uniquement, sans téléphone ni notes internes.
create view public.public_professionals with (security_invoker = false) as
  select id, full_name, job_title, level, skills, city, region, experience_years, bio, photo_path, created_at
  from public.professionals where status = 'approved';

create view public.public_providers with (security_invoker = false) as
  select id, company_name, services, city, region, description, logo_path, created_at
  from public.providers where status = 'approved';

create view public.public_job_offers with (security_invoker = false) as
  select id, title, wanted_level, description, city, region, created_at
  from public.job_offers where status = 'approved';

revoke all on public.public_professionals, public.public_providers, public.public_job_offers from public;
grant select on public.public_professionals, public.public_providers, public.public_job_offers to anon, authenticated;

-- Storage : photos et logos lisibles uniquement si le profil est validé ; écriture par l'API serveur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 1048576,
  allowed_mime_types = array['image/webp', 'image/jpeg'];

create policy "admin reads media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_admin());
-- Les images publiques sont servies par l'API (URL signée courte) : aucune lecture anonyme directe.

-- Premier administrateur (à lancer une fois, après création du compte dans Supabase Auth) :
-- insert into public.admins (user_id) select id from auth.users where email = 'votre-email@exemple.com';
-- Agrojobers v2 : droits d'accès aux tables (corrige « permission denied for table ... »).
-- Les règles RLS décident QUI voit quoi ; ces droits permettent seulement d'atteindre les tables.
-- Sans eux, même l'administrateur est bloqué. À lancer une fois dans le SQL Editor.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete
  on public.professionals, public.providers, public.job_offers, public.contact_requests
  to authenticated;
grant select on public.admins to authenticated;

grant all
  on public.professionals, public.providers, public.job_offers, public.contact_requests, public.admins
  to service_role;

grant select on public.public_professionals, public.public_providers, public.public_job_offers
  to anon, authenticated;
