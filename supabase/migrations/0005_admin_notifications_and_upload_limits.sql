-- Agrojobers: persistent administrator alerts and Storage upload limits.
-- Run this after migrations 0001 through 0004.

-- Storage validates these limits even if a visitor bypasses the browser form.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'avatars';

update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
where id = 'documents';

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null,
  subject_type text not null check (subject_type in ('profile', 'job')),
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (subject_type, subject_id)
);

alter table public.admin_notifications enable row level security;
grant select, update on public.admin_notifications to authenticated;
drop policy if exists "admins view administrator notifications" on public.admin_notifications;
drop policy if exists "admins update administrator notifications" on public.admin_notifications;
create policy "admins view administrator notifications" on public.admin_notifications
  for select to authenticated using (public.is_admin());
create policy "admins update administrator notifications" on public.admin_notifications
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.notify_admin_new_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.validation_status = 'pending'::public.validation_status
     and new.roles && array['professional', 'provider']::public.account_role[] then
    insert into public.admin_notifications (subject_id, subject_type, title, body)
    values (
      new.id,
      'profile',
      'Nouveau dossier à valider',
      format('%s vient de soumettre un profil %s.', new.full_name, case when new.roles @> array['provider']::public.account_role[] then 'prestataire' else 'professionnel' end)
    ) on conflict (subject_type, subject_id) do nothing;
  end if;
  return new;
end;
$$;

create or replace function public.notify_admin_new_job()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.validation_status = 'pending'::public.validation_status then
    insert into public.admin_notifications (subject_id, subject_type, title, body)
    values (
      new.id,
      'job',
      'Nouvelle offre à publier',
      format('L’offre « %s » attend votre validation.', new.title)
    ) on conflict (subject_type, subject_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists admin_notification_on_profile_created on public.profiles;
create trigger admin_notification_on_profile_created
  after insert on public.profiles
  for each row execute procedure public.notify_admin_new_profile();

drop trigger if exists admin_notification_on_job_created on public.jobs;
create trigger admin_notification_on_job_created
  after insert on public.jobs
  for each row execute procedure public.notify_admin_new_job();

-- Members receive an in-app notification when an administrator approves a profile.
create or replace function public.notify_profile_approval()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.validation_status is distinct from 'approved'::public.validation_status
     and new.validation_status = 'approved'::public.validation_status then
    insert into public.notifications (recipient_id, title, body)
    values (
      new.id,
      'Votre profil est validé',
      'Votre dossier a été validé par Agrojobers. Votre profil est désormais visible sur la plateforme.'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists profile_approval_notification on public.profiles;
create trigger profile_approval_notification
  after update of validation_status on public.profiles
  for each row execute procedure public.notify_profile_approval();
