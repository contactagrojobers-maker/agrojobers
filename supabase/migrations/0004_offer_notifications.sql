-- Notifications shown in the member account after an administrator validates an offer.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
drop policy if exists "owners view own notifications" on public.notifications;
create policy "owners view own notifications" on public.notifications for select to authenticated using (recipient_id = auth.uid());
drop policy if exists "owners update own notifications" on public.notifications;
create policy "owners update own notifications" on public.notifications for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
drop policy if exists "admins view notifications" on public.notifications;
create policy "admins view notifications" on public.notifications for select to authenticated using (public.is_admin());

create or replace function public.notify_offer_approval()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.validation_status is distinct from 'approved'::public.validation_status
     and new.validation_status = 'approved'::public.validation_status then
    insert into public.notifications (recipient_id, title, body)
    values (
      new.employer_id,
      'Votre offre est publiée',
      format('Votre offre « %s » a été validée par Agrojobers. Connectez-vous à votre espace pour la consulter et suivre vos recrutements.', new.title)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists job_approval_notification on public.jobs;
create trigger job_approval_notification
  after update of validation_status on public.jobs
  for each row execute procedure public.notify_offer_approval();
