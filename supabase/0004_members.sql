-- Agrojobers v2 : comptes des membres (professionnels et prestataires).
-- Le compte est créé par le serveur à l'inscription (aucun e-mail envoyé).
-- L'identifiant de connexion est le numéro de téléphone.

alter table public.professionals add column if not exists user_id uuid unique references auth.users(id) on delete set null;
alter table public.providers add column if not exists user_id uuid unique references auth.users(id) on delete set null;

drop policy if exists "member reads own" on public.professionals;
drop policy if exists "member reads own" on public.providers;
create policy "member reads own" on public.professionals for select to authenticated using (user_id = auth.uid());
create policy "member reads own" on public.providers for select to authenticated using (user_id = auth.uid());

-- Quand l'admin supprime un profil, son compte de connexion est supprimé aussi
-- (le numéro peut alors être réutilisé pour une nouvelle inscription).
create or replace function public.delete_member_user()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  if old.user_id is not null then delete from auth.users where id = old.user_id; end if;
  return old;
end; $$;

drop trigger if exists professionals_delete_user on public.professionals;
drop trigger if exists providers_delete_user on public.providers;
create trigger professionals_delete_user after delete on public.professionals for each row execute function public.delete_member_user();
create trigger providers_delete_user after delete on public.providers for each row execute function public.delete_member_user();
