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
