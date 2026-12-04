-- Public profiles must never expose phone, WhatsApp or internal moderation notes.
-- Visitors use this restricted catalogue view; owners and administrators retain their
-- existing private access through RLS policies.
create or replace function public.profile_is_approved(profile_uuid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = profile_uuid and validation_status = 'approved'::public.validation_status);
$$;

drop policy if exists "approved profiles are visible" on public.profiles;
drop policy if exists "owners view own profile" on public.profiles;
create policy "owners view own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "approved professional details visible" on public.professional_details;
create policy "approved professional details visible" on public.professional_details
  for select using (public.profile_is_approved(profile_id));
drop policy if exists "approved provider details visible" on public.provider_details;
create policy "approved provider details visible" on public.provider_details
  for select using (public.profile_is_approved(profile_id));

create or replace view public.public_catalogue_profiles
with (security_invoker = false) as
select
  p.id, p.full_name, p.city, p.region, p.avatar_path, p.bio, p.roles, p.created_at,
  pd.skills, pd.experience_years, pd.average_rating,
  vd.company_name, vd.services
from public.profiles p
left join public.professional_details pd on pd.profile_id = p.id
left join public.provider_details vd on vd.profile_id = p.id
where p.validation_status = 'approved'::public.validation_status;

revoke all on public.public_catalogue_profiles from public;
grant select on public.public_catalogue_profiles to anon, authenticated;
