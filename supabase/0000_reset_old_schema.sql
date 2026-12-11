-- Agrojobers : remise à zéro de l'ANCIEN schéma (v1) dans le projet Supabase existant.
-- À lancer UNE SEULE FOIS, avant 0001_schema.sql. Supprime toutes les données de test.
-- Ne touche pas aux comptes de connexion (auth.users) : votre compte admin est conservé.
-- Ne touche pas aux buckets Storage (voir les notes en bas).

-- Déclencheur de création de profil à l'inscription (v1)
drop trigger if exists on_auth_user_created on auth.users;

-- Anciennes tables
drop table if exists
  public.job_applications,
  public.notifications,
  public.admin_notifications,
  public.reviews,
  public.documents,
  public.jobs,
  public.professional_details,
  public.provider_details,
  public.profiles
cascade;

drop view if exists public.public_catalogue_profiles;

-- Anciennes fonctions (cascade supprime aussi les politiques qui en dépendent)
drop function if exists public.handle_new_user() cascade;
drop function if exists public.protect_member_profile() cascade;
drop function if exists public.notify_offer_approval() cascade;
drop function if exists public.notify_admin_new_profile() cascade;
drop function if exists public.notify_admin_new_job() cascade;
drop function if exists public.notify_profile_approval() cascade;
drop function if exists public.apply_to_job(uuid, text) cascade;
drop function if exists public.profile_is_approved(uuid) cascade;
drop function if exists public.is_admin() cascade;

-- Anciens types (review_status change de valeurs en v2, il faut le recréer)
drop type if exists public.review_status cascade;
drop type if exists public.validation_status cascade;
drop type if exists public.subscription_status cascade;
drop type if exists public.account_role cascade;

-- Anciennes politiques Storage (v1)
drop policy if exists "members upload own avatars" on storage.objects;
drop policy if exists "members update own avatars" on storage.objects;
drop policy if exists "owners read own avatars" on storage.objects;
drop policy if exists "approved avatars readable" on storage.objects;
drop policy if exists "members upload own documents" on storage.objects;
drop policy if exists "owners read own documents" on storage.objects;
drop policy if exists "admins read private files" on storage.objects;

-- Notes :
-- 1. Les buckets « avatars » et « documents » restent en place. Supabase interdit de les supprimer
--    en SQL : videz-les puis supprimez-les dans Storage depuis le tableau de bord.
-- 2. Authentication > Users : supprimez les comptes de test, gardez le vôtre (administrateur).
-- 3. Authentication > Providers > Email : vous pouvez désactiver « Confirm email » et les
--    inscriptions publiques, puisque seuls les administrateurs se connectent en v2.
