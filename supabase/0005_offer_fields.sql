-- Agrojobers v2 : champs supplémentaires pour les offres d'emploi.
alter table public.job_offers
  add column if not exists contract_type text check (contract_type in ('CDI', 'CDD', 'Saisonnier', 'Stage', 'Prestation')),
  add column if not exists salary text check (char_length(salary) <= 80),
  add column if not exists deadline date;

-- Les nouvelles colonnes sont ajoutées à la fin ; une offre dont la date limite est passée disparaît du site.
create or replace view public.public_job_offers with (security_invoker = false) as
  select id, title, wanted_level, description, city, region, created_at, contract_type, salary, deadline
  from public.job_offers
  where status = 'approved' and (deadline is null or deadline >= current_date);
grant select on public.public_job_offers to anon, authenticated;

-- Type de contrat des offres d'exemple
update public.job_offers set contract_type = 'CDI' where is_demo and title in ('Chef d’équipe maraîchage', 'Ingénieur agronome conseil');
update public.job_offers set contract_type = 'CDD' where is_demo and title in ('Technicien avicole', 'Opérateur de transformation');
update public.job_offers set contract_type = 'Saisonnier' where is_demo and title = 'Ouvriers de récolte cacao';
