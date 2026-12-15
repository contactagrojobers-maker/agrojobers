-- AgroJobers 0012 : espace vendeur de terrains + exemples (terrains et tâches ponctuelles).
-- Prérequis : 0011 exécuté. À coller en une seule fois dans le SQL Editor de Supabase.

-- 1) Compte vendeur : chaque annonce peut être rattachée à un compte (téléphone + mot de passe)
alter table public.land_listings add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.land_listings add column if not exists is_demo boolean not null default false;
alter table public.land_listings add column if not exists updated_at timestamptz not null default now();
create index if not exists land_listings_user on public.land_listings (user_id);

-- 2) Exemples de terrains (marqués is_demo, supprimables en un clic depuis l'admin)
-- Numéros factices, jamais affichés. Aucune pièce : ce sont des exemples pour que la page ne soit pas vide.
insert into public.land_listings (kind, title, description, surface_m2, price_xaf, negotiable, city, region, locality, seller_role, seller_name, seller_phone, title_type, status, fee_xaf, paid_at, published_at, expires_at, is_demo)
select * from (values
 ('agricole', 'Terre fertile de 5 hectares près de Mbalmayo (exemple)', 'Terrain plat, sol noir adapté au cacao, au manioc et au plantain. Accès par piste praticable toute l’année, point d’eau à proximité.', 50000::numeric, 15000000::bigint, true, 'Mbalmayo', 'Centre', 'Route de Ngomedzap', 'proprietaire', 'Exemple (démo)', '+237 600 000 301', 'titre_foncier', 'published', 25000, now(), now(), now() + interval '90 days', true),
 ('agricole', 'Parcelle de 2 hectares pour maraîchage à Dschang (exemple)', 'Parcelle en bas-fond, déjà clôturée en partie, idéale pour le maraîchage et la culture de la pomme de terre. Source d’eau permanente.', 20000::numeric, 8000000::bigint, false, 'Dschang', 'Ouest', 'Foto', 'proprietaire', 'Exemple (démo)', '+237 600 000 302', 'certificat_propriete', 'published', 25000, now(), now(), now() + interval '90 days', true),
 ('habitation', 'Terrain de 500 m² constructible à Odza, Yaoundé (exemple)', 'Terrain viabilisé en bordure de route bitumée, électricité et eau à proximité. Titre foncier individuel.', 500::numeric, 12000000::bigint, true, 'Yaoundé', 'Centre', 'Odza', 'demarcheur', 'Exemple (démo)', '+237 600 000 303', 'titre_foncier', 'published', 25000, now(), now(), now() + interval '90 days', true),
 ('habitation', 'Terrain de 800 m² à Bonamoussadi, Douala (exemple)', 'Terrain plat, non inondable, quartier calme. Plan de situation et attestation disponibles.', 800::numeric, 20000000::bigint, true, 'Douala', 'Littoral', 'Bonamoussadi', 'proprietaire', 'Exemple (démo)', '+237 600 000 304', 'attestation_vente', 'published', 25000, now(), now(), now() + interval '90 days', true),
 ('agricole', 'Terrain de 10 hectares pour palmeraie à Kumba (exemple)', 'Grand terrain d’un seul tenant, sol riche, relief peu accidenté, proche d’une route principale.', 100000::numeric, 30000000::bigint, true, 'Kumba', 'Sud-Ouest', 'Route de Mamfe', 'demarcheur', 'Exemple (démo)', '+237 600 000 305', 'titre_foncier', 'published', 25000, now(), now(), now() + interval '90 days', true)
) as v(kind, title, description, surface_m2, price_xaf, negotiable, city, region, locality, seller_role, seller_name, seller_phone, title_type, status, fee_xaf, paid_at, published_at, expires_at, is_demo)
where not exists (select 1 from public.land_listings where is_demo);

-- 3) Exemples de tâches ponctuelles
insert into public.job_offers (title, wanted_level, description, city, region, employer_name, employer_phone, status, is_demo, kind, task_type)
select title, wanted_level, description, city, region, employer_name, employer_phone, status::public.review_status, is_demo, kind, task_type from (values
 ('Défrichage d’une parcelle de 2 hectares (exemple)', 'ouvrier', 'Défrichage manuel d’une parcelle en vue d’une plantation de manioc. Outils fournis, durée estimée : 5 jours.', 'Mbalmayo', 'Centre', 'Propriétaire (démo)', '+237 600 000 401', 'approved', true, 'task', 'Défrichage'),
 ('Sarclage d’une plantation de cacaoyers (exemple)', 'ouvrier', 'Sarclage et nettoyage du pied des cacaoyers sur 3 hectares, avant la grande récolte.', 'Ebolowa', 'Sud', 'Planteur (démo)', '+237 600 000 402', 'approved', true, 'task', 'Sarclage / désherbage'),
 ('Nettoyage et clôture d’un terrain à Douala (exemple)', 'ouvrier', 'Nettoyage d’un terrain de 600 m² et pose d’une clôture en grillage. Travail sur 3 jours.', 'Douala', 'Littoral', 'Particulier (démo)', '+237 600 000 403', 'approved', true, 'task', 'Clôture / construction'),
 ('Traitement phytosanitaire d’un verger (exemple)', 'technicien', 'Traitement d’un verger de 150 manguiers et agrumes, avec produits homologués fournis.', 'Bafoussam', 'Ouest', 'Exploitant (démo)', '+237 600 000 404', 'approved', true, 'task', 'Traitement phytosanitaire'),
 ('Récolte de maïs sur 4 hectares (exemple)', 'ouvrier', 'Équipe de 6 personnes recherchée pour récolter et ensacher du maïs. Paiement à la journée.', 'Bertoua', 'Est', 'Agriculteur (démo)', '+237 600 000 405', 'approved', true, 'task', 'Récolte')
) as v(title, wanted_level, description, city, region, employer_name, employer_phone, status, is_demo, kind, task_type)
where not exists (select 1 from public.job_offers where is_demo and kind = 'task');

-- 4) Quelques profils d'exemple disponibles pour des tâches ponctuelles
update public.professionals set available_for_tasks = true where is_demo and level = 'ouvrier';
update public.providers set available_for_tasks = true where is_demo and company_name in ('Ferme Services Littoral', 'LogiRécolte');

notify pgrst, 'reload schema';
