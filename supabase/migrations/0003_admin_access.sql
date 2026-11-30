-- Dedicated admin access. The function runs with database privileges but only
-- answers whether the current authenticated account owns the admin role.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and roles @> array['admin']::public.account_role[]
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "admins view profiles" on public.profiles;
drop policy if exists "admins update profiles" on public.profiles;
drop policy if exists "admins view professional details" on public.professional_details;
drop policy if exists "admins view provider details" on public.provider_details;
drop policy if exists "admins view jobs" on public.jobs;
drop policy if exists "admins update jobs" on public.jobs;
drop policy if exists "admins view documents" on public.documents;
drop policy if exists "admins view reviews" on public.reviews;
drop policy if exists "admins update reviews" on public.reviews;
drop policy if exists "admins read private files" on storage.objects;

create policy "admins view profiles" on public.profiles for select to authenticated using (public.is_admin());
create policy "admins update profiles" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins view professional details" on public.professional_details for select to authenticated using (public.is_admin());
create policy "admins view provider details" on public.provider_details for select to authenticated using (public.is_admin());
create policy "admins view jobs" on public.jobs for select to authenticated using (public.is_admin());
create policy "admins update jobs" on public.jobs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins view documents" on public.documents for select to authenticated using (public.is_admin());
create policy "admins view reviews" on public.reviews for select to authenticated using (public.is_admin());
create policy "admins update reviews" on public.reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins read private files" on storage.objects for select to authenticated using (public.is_admin());
