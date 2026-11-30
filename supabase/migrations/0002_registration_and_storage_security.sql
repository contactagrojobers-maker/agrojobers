-- Agrojobers: run this migration after 0001_initial_schema.sql.
-- It creates the profile at the same time as the Supabase Auth account.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  registration_type text := coalesce(new.raw_user_meta_data ->> 'registration_type', 'employer');
  account_roles public.account_role[];
  account_status public.validation_status;
begin
  account_roles := case registration_type
    when 'professional' then array['professional']::public.account_role[]
    when 'provider' then array['provider']::public.account_role[]
    else array['employer']::public.account_role[]
  end;
  account_status := case when registration_type = 'employer' then 'approved'::public.validation_status else 'pending'::public.validation_status end;

  insert into public.profiles (id, full_name, phone, whatsapp_phone, city, bio, roles, validation_status, consent_whatsapp_group)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'whatsapp_phone', ''),
    nullif(new.raw_user_meta_data ->> 'city', ''),
    nullif(new.raw_user_meta_data ->> 'bio', ''),
    account_roles,
    account_status,
    coalesce((new.raw_user_meta_data ->> 'consent_whatsapp_group')::boolean, false)
  );

  if registration_type = 'professional' then
    insert into public.professional_details (profile_id, skills, guarantor_name, guarantor_phone)
    values (
      new.id,
      coalesce(array(select jsonb_array_elements_text(coalesce(new.raw_user_meta_data -> 'skills', '[]'::jsonb))), '{}'::text[]),
      coalesce(nullif(new.raw_user_meta_data ->> 'guarantor_name', ''), 'À compléter'),
      coalesce(nullif(new.raw_user_meta_data ->> 'guarantor_phone', ''), 'À compléter')
    );
  elsif registration_type = 'provider' then
    insert into public.provider_details (profile_id, company_name, services, guarantor_name, guarantor_phone)
    values (
      new.id,
      coalesce(nullif(new.raw_user_meta_data ->> 'company_name', ''), 'À compléter'),
      coalesce(array(select jsonb_array_elements_text(coalesce(new.raw_user_meta_data -> 'services', '[]'::jsonb))), '{}'::text[]),
      coalesce(nullif(new.raw_user_meta_data ->> 'guarantor_name', ''), 'À compléter'),
      coalesce(nullif(new.raw_user_meta_data ->> 'guarantor_phone', ''), 'À compléter')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- A member may edit their contact information, but may never promote themselves,
-- approve their own profile, or activate Premium.
create or replace function public.protect_member_profile()
returns trigger language plpgsql as $$
begin
  if auth.uid() = old.id then
    new.roles := old.roles;
    new.validation_status := old.validation_status;
    new.subscription_status := old.subscription_status;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_member_profile_fields on public.profiles;
create trigger protect_member_profile_fields
  before update on public.profiles
  for each row execute procedure public.protect_member_profile();

drop policy if exists "owners insert own profile" on public.profiles;
drop policy if exists "employers create own jobs" on public.jobs;
create policy "employers create own jobs" on public.jobs for insert
  with check (employer_id = auth.uid() and exists (
    select 1 from public.profiles where id = auth.uid() and roles @> array['employer']::public.account_role[]
  ));

create policy "owners view own professional details" on public.professional_details for select using (profile_id = auth.uid());
create policy "approved professional details visible" on public.professional_details for select using (exists (
  select 1 from public.profiles where id = professional_details.profile_id and validation_status = 'approved'
));
create policy "owners update own professional details" on public.professional_details for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "owners view own provider details" on public.provider_details for select using (profile_id = auth.uid());
create policy "approved provider details visible" on public.provider_details for select using (exists (
  select 1 from public.profiles where id = provider_details.profile_id and validation_status = 'approved'
));
create policy "owners update own provider details" on public.provider_details for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

drop policy if exists "employers create reviews" on public.reviews;
create policy "employers and admins create reviews" on public.reviews for insert
  with check (author_id = auth.uid() and exists (
    select 1 from public.profiles where id = auth.uid()
    and roles && array['employer','admin']::public.account_role[]
  ));

-- Both buckets are private. Approved avatars can be read for the public catalogue;
-- CVs and legal documents never get a public-read policy.
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false)
on conflict (id) do update set public = false;
insert into storage.buckets (id, name, public) values ('documents', 'documents', false)
on conflict (id) do update set public = false;

drop policy if exists "members upload own avatars" on storage.objects;
create policy "members upload own avatars" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "members update own avatars" on storage.objects;
create policy "members update own avatars" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "owners read own avatars" on storage.objects;
create policy "owners read own avatars" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "approved avatars readable" on storage.objects;
create policy "approved avatars readable" on storage.objects for select
  using (bucket_id = 'avatars' and exists (
    select 1 from public.profiles p
    where p.id::text = (storage.foldername(name))[1] and p.validation_status = 'approved'
  ));

drop policy if exists "members upload own documents" on storage.objects;
create policy "members upload own documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "owners read own documents" on storage.objects;
create policy "owners read own documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
