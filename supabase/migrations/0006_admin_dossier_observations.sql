-- Agrojobers: internal observations for validation decisions.
alter table public.profiles add column if not exists moderation_note text;
alter table public.jobs add column if not exists moderation_note text;

alter table public.profiles drop constraint if exists profiles_moderation_note_length;
alter table public.profiles add constraint profiles_moderation_note_length check (char_length(coalesce(moderation_note, '')) <= 2000);
alter table public.jobs drop constraint if exists jobs_moderation_note_length;
alter table public.jobs add constraint jobs_moderation_note_length check (char_length(coalesce(moderation_note, '')) <= 2000);

-- A refusal is a real decision, not a silent disappearance. The applicant sees the
-- decision and concise reason in their private account; the note never becomes public.
create or replace function public.notify_profile_decision()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.validation_status is distinct from new.validation_status then
    if new.validation_status = 'approved'::public.validation_status then
      insert into public.notifications (recipient_id, title, body)
      values (new.id, 'Votre profil est validé', 'Votre dossier a été validé par Agrojobers. Votre profil est désormais visible sur la plateforme.');
    elsif new.validation_status = 'rejected'::public.validation_status then
      insert into public.notifications (recipient_id, title, body)
      values (new.id, 'Votre dossier nécessite une correction', coalesce(nullif(new.moderation_note, ''), 'Votre dossier n’a pas été validé pour le moment. Connectez-vous à votre espace pour les prochaines étapes.'));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profile_approval_notification on public.profiles;
drop trigger if exists profile_decision_notification on public.profiles;
create trigger profile_decision_notification
  after update of validation_status on public.profiles
  for each row execute procedure public.notify_profile_decision();
