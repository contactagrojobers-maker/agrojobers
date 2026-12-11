-- AgroJobers 0008 : réalisations (photos publiques après validation) et diplômes (vus par l'équipe seulement).
-- Prérequis : 0007 exécuté.

create table if not exists public.member_documents (
  id uuid primary key default gen_random_uuid(),
  owner_kind text not null check (owner_kind in ('professional', 'provider')),
  owner_id uuid not null,
  kind text not null check (kind in ('work', 'diploma')),
  title text not null check (char_length(title) between 2 and 120),
  file_path text not null,
  status public.review_status not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists member_documents_owner on public.member_documents (owner_kind, owner_id);
alter table public.member_documents enable row level security;
drop policy if exists "admin all" on public.member_documents;
create policy "admin all" on public.member_documents for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.member_documents to authenticated;
grant all on public.member_documents to service_role;

-- Réalisations validées : visibles de tous (le diplôme n'apparaît jamais ici)
create or replace view public.public_works with (security_invoker = false) as
  select id, owner_kind, owner_id, title, file_path, created_at
  from public.member_documents where kind = 'work' and status = 'approved';
grant select on public.public_works to anon, authenticated;

-- Badge « diplôme vérifié » : seulement l'information qu'un diplôme est validé, jamais le document
create or replace view public.public_verified with (security_invoker = false) as
  select distinct owner_kind, owner_id from public.member_documents where kind = 'diploma' and status = 'approved';
grant select on public.public_verified to anon, authenticated;

-- Quand un profil est supprimé, ses documents le sont aussi
create or replace function public.delete_member_docs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.member_documents where owner_id = old.id;
  return old;
end $$;
drop trigger if exists professionals_docs on public.professionals;
create trigger professionals_docs before delete on public.professionals for each row execute function public.delete_member_docs();
drop trigger if exists providers_docs on public.providers;
create trigger providers_docs before delete on public.providers for each row execute function public.delete_member_docs();

notify pgrst, 'reload schema';
