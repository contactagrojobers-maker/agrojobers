-- AgroJobers 0011 : annonces de terrains (agricoles et d'habitation).
-- Prérequis : 0010 exécuté (réglage land_fee_xaf).
-- Parcours : le vendeur envoie l'annonce + ses pièces (privées) -> l'admin vérifie -> paiement des frais -> publication 90 jours.

-- Les demandes de contact peuvent aussi viser un terrain
alter type public.target_kind add value if not exists 'land';

create table if not exists public.land_listings (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('agricole', 'habitation')),
  title text not null check (char_length(title) between 3 and 160),
  description text check (char_length(description) <= 3000),
  surface_m2 numeric check (surface_m2 > 0),
  price_xaf bigint check (price_xaf >= 0),
  negotiable boolean not null default false,
  city text,
  region text not null,
  locality text,                                   -- quartier ou lieu-dit
  seller_role text not null check (seller_role in ('proprietaire', 'demarcheur')),
  seller_name text not null,
  seller_phone text not null,                      -- jamais exposé publiquement
  title_type text check (title_type in ('titre_foncier', 'certificat_propriete', 'attestation_vente', 'autre')),
  status text not null default 'pending' check (status in ('pending', 'docs_ok', 'published', 'rejected', 'sold')),
  fee_xaf int,
  paid_at timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists land_listings_status on public.land_listings (status, created_at desc);

create table if not exists public.land_files (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.land_listings(id) on delete cascade,
  kind text not null check (kind in ('photo', 'proof')),   -- photo = publique après publication ; proof = pièce justificative privée
  file_path text not null,
  created_at timestamptz not null default now()
);
create index if not exists land_files_listing on public.land_files (listing_id);

alter table public.land_listings enable row level security;
alter table public.land_files enable row level security;
drop policy if exists "admin all" on public.land_listings;
drop policy if exists "admin all" on public.land_files;
create policy "admin all" on public.land_listings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all" on public.land_files for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.land_listings, public.land_files to authenticated;
grant all on public.land_listings, public.land_files to service_role;

-- L'admin peut supprimer les fichiers d'une annonce supprimée
drop policy if exists "admin deletes media" on storage.objects;
create policy "admin deletes media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- Vues publiques : annonces publiées ET payées, non expirées ; jamais de téléphone ni de pièces
create or replace view public.public_land with (security_invoker = false) as
  select id, kind, title, description, surface_m2, price_xaf, negotiable, city, region, locality, seller_role, title_type, published_at, expires_at
  from public.land_listings
  where status = 'published' and paid_at is not null and expires_at > now();
grant select on public.public_land to anon, authenticated;

create or replace view public.public_land_photos with (security_invoker = false) as
  select f.id, f.listing_id, f.file_path
  from public.land_files f join public.land_listings l on l.id = f.listing_id
  where f.kind = 'photo' and l.status = 'published' and l.paid_at is not null and l.expires_at > now();
grant select on public.public_land_photos to anon, authenticated;

notify pgrst, 'reload schema';
