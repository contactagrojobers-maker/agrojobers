-- AgroJobers 0010 : parrainage (ambassadeurs), réglages, visibilité prioritaire.
-- Prérequis : 0009 exécuté. À coller en une seule fois dans le SQL Editor de Supabase.

-- 1) Réglages modifiables depuis l'admin (montants, paliers, frais terrains)
create table if not exists public.app_settings (key text primary key, value text not null);
insert into public.app_settings (key, value) values
  ('referral_bonus_signup', '300'),    -- FCFA par filleul dont le profil est validé
  ('referral_bonus_active', '3000'),   -- FCFA quand le filleul obtient sa première mise en relation payée
  ('tier1', '3'), ('tier2', '10'), ('tier3', '25'),
  ('land_fee_xaf', '25000')            -- frais de publication d'une annonce de terrain
on conflict (key) do nothing;
alter table public.app_settings enable row level security;
drop policy if exists "admin all" on public.app_settings;
create policy "admin all" on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.app_settings to authenticated;
grant all on public.app_settings to service_role;

create or replace function public.setting_int(k text, d int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select value::int from public.app_settings where key = k), d);
$$;

-- 2) Colonnes de parrainage sur les trois types de membres
alter table public.professionals add column if not exists referral_code text;
alter table public.providers add column if not exists referral_code text;
alter table public.employers add column if not exists referral_code text;
alter table public.professionals add column if not exists referral_sent_at timestamptz;
alter table public.providers add column if not exists referral_sent_at timestamptz;
alter table public.employers add column if not exists referral_sent_at timestamptz;
alter table public.professionals add column if not exists approved_at timestamptz;
alter table public.providers add column if not exists approved_at timestamptz;

create or replace function public.gen_ref_code() returns text language plpgsql as $$
declare chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text; i int;
begin
  loop
    c := 'AGRO-';
    for i in 1..4 loop c := c || substr(chars, 1 + floor(random() * length(chars))::int, 1); end loop;
    exit when not exists (select 1 from public.professionals where referral_code = c)
      and not exists (select 1 from public.providers where referral_code = c)
      and not exists (select 1 from public.employers where referral_code = c);
  end loop;
  return c;
end $$;

create or replace function public.set_referral_code() returns trigger language plpgsql as $$
begin
  if new.referral_code is null then new.referral_code := public.gen_ref_code(); end if;
  return new;
end $$;

drop trigger if exists professionals_refcode on public.professionals;
drop trigger if exists providers_refcode on public.providers;
drop trigger if exists employers_refcode on public.employers;
create trigger professionals_refcode before insert on public.professionals for each row execute function public.set_referral_code();
create trigger providers_refcode before insert on public.providers for each row execute function public.set_referral_code();
create trigger employers_refcode before insert on public.employers for each row execute function public.set_referral_code();

-- Codes pour tous les membres déjà inscrits
update public.professionals set referral_code = public.gen_ref_code() where referral_code is null;
update public.providers set referral_code = public.gen_ref_code() where referral_code is null;
update public.employers set referral_code = public.gen_ref_code() where referral_code is null;
create unique index if not exists professionals_refcode_uq on public.professionals (referral_code);
create unique index if not exists providers_refcode_uq on public.providers (referral_code);
create unique index if not exists employers_refcode_uq on public.employers (referral_code);

-- Date de validation (sert à la mise en avant de 14 jours des filleuls)
create or replace function public.set_approved_at() returns trigger language plpgsql as $$
begin
  if new.status = 'approved' then
    if tg_op = 'INSERT' then new.approved_at := now();
    elsif old.status is distinct from 'approved' then new.approved_at := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists professionals_approved on public.professionals;
drop trigger if exists providers_approved on public.providers;
create trigger professionals_approved before insert or update of status on public.professionals for each row execute function public.set_approved_at();
create trigger providers_approved before insert or update of status on public.providers for each row execute function public.set_approved_at();
update public.professionals set approved_at = coalesce(updated_at, created_at) where status = 'approved' and approved_at is null;
update public.providers set approved_at = coalesce(updated_at, created_at) where status = 'approved' and approved_at is null;

-- 3) Parrainages et paiements
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_kind text not null check (referrer_kind in ('professional', 'provider', 'employer')),
  referrer_id uuid not null,
  referred_kind text not null check (referred_kind in ('professional', 'provider')),
  referred_id uuid not null unique,          -- un filleul n'a qu'un seul parrain
  code text not null,
  signup_paid boolean not null default false,
  active_paid boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists referrals_referrer on public.referrals (referrer_kind, referrer_id);

create table if not exists public.referral_payouts (
  id uuid primary key default gen_random_uuid(),
  referrer_kind text not null,
  referrer_id uuid not null,
  amount int not null,
  created_at timestamptz not null default now()
);
create index if not exists referral_payouts_referrer on public.referral_payouts (referrer_kind, referrer_id);

alter table public.referrals enable row level security;
alter table public.referral_payouts enable row level security;
drop policy if exists "admin all" on public.referrals;
drop policy if exists "admin all" on public.referral_payouts;
create policy "admin all" on public.referrals for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all" on public.referral_payouts for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.referrals, public.referral_payouts to authenticated;
grant all on public.referrals, public.referral_payouts to service_role;

-- Quand un profil est supprimé, ses parrainages (comme parrain ou comme filleul) le sont aussi
create or replace function public.delete_referrals() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.referrals where referred_id = old.id or referrer_id = old.id;
  return old;
end $$;
drop trigger if exists professionals_refs on public.professionals;
drop trigger if exists providers_refs on public.providers;
drop trigger if exists employers_refs on public.employers;
create trigger professionals_refs after delete on public.professionals for each row execute function public.delete_referrals();
create trigger providers_refs after delete on public.providers for each row execute function public.delete_referrals();
create trigger employers_refs after delete on public.employers for each row execute function public.delete_referrals();

-- « validé » = profil du filleul approuvé ; « actif » = au moins une mise en relation payée pour ce profil
create or replace view public.referral_detail with (security_invoker = true) as
  select r.*,
    coalesce(case r.referred_kind
      when 'professional' then (select p.status = 'approved' from public.professionals p where p.id = r.referred_id)
      else (select p.status = 'approved' from public.providers p where p.id = r.referred_id) end, false) as validated,
    exists (select 1 from public.contact_requests c where c.target_id = r.referred_id and c.paid_at is not null) as active
  from public.referrals r;
grant select on public.referral_detail to authenticated, service_role;

-- Niveau d'ambassadeur (lecture publique : uniquement des nombres, aucune donnée personnelle).
-- Calculé directement sur les tables (et non via referral_detail) pour que la vue publique fonctionne pour les visiteurs.
create or replace view public.public_ambassadors with (security_invoker = false) as
  select r.referrer_kind as owner_kind, r.referrer_id as owner_id,
    count(*)::int as validated_count,
    case when count(*) >= public.setting_int('tier3', 25) then 3
         when count(*) >= public.setting_int('tier2', 10) then 2
         when count(*) >= public.setting_int('tier1', 3) then 1 else 0 end as level
  from public.referrals r
  where exists (select 1 from public.professionals p where r.referred_kind = 'professional' and p.id = r.referred_id and p.status = 'approved')
     or exists (select 1 from public.providers p where r.referred_kind = 'provider' and p.id = r.referred_id and p.status = 'approved')
  group by r.referrer_kind, r.referrer_id;
grant select on public.public_ambassadors to anon, authenticated, service_role;

-- 4) Listes publiques : classement prioritaire (diplôme vérifié, puis niveau ambassadeur Argent/Or, puis filleul récent)
create or replace view public.public_professionals with (security_invoker = false) as
  select p.id, p.full_name, p.job_title, p.level, p.skills, p.city, p.region, p.experience_years, p.bio, p.photo_path, p.created_at, p.available_for_tasks,
    coalesce(a.level, 0) as ambassador_level,
    (exists (select 1 from public.referrals r where r.referred_id = p.id) and p.approved_at > now() - interval '14 days') as recommended,
    (case when exists (select 1 from public.member_documents d where d.owner_id = p.id and d.kind = 'diploma' and d.status = 'approved') then 100 else 0 end
     + case when coalesce(a.level, 0) >= 2 then a.level * 10 else 0 end
     + case when exists (select 1 from public.referrals r where r.referred_id = p.id) and p.approved_at > now() - interval '14 days' then 5 else 0 end) as rank_score
  from public.professionals p
  left join public.public_ambassadors a on a.owner_kind = 'professional' and a.owner_id = p.id
  where p.status = 'approved';
grant select on public.public_professionals to anon, authenticated;

create or replace view public.public_providers with (security_invoker = false) as
  select p.id, p.company_name, p.services, p.city, p.region, p.description, p.logo_path, p.created_at, p.available_for_tasks,
    coalesce(a.level, 0) as ambassador_level,
    (exists (select 1 from public.referrals r where r.referred_id = p.id) and p.approved_at > now() - interval '14 days') as recommended,
    (case when exists (select 1 from public.member_documents d where d.owner_id = p.id and d.kind = 'diploma' and d.status = 'approved') then 100 else 0 end
     + case when coalesce(a.level, 0) >= 2 then a.level * 10 else 0 end
     + case when exists (select 1 from public.referrals r where r.referred_id = p.id) and p.approved_at > now() - interval '14 days' then 5 else 0 end) as rank_score
  from public.providers p
  left join public.public_ambassadors a on a.owner_kind = 'provider' and a.owner_id = p.id
  where p.status = 'approved';
grant select on public.public_providers to anon, authenticated;

-- 5) Fonctions réservées à l'admin
create or replace function public.admin_referrals()
returns table (referrer_kind text, referrer_id uuid, name text, phone text, whatsapp text, code text, referrer_status text,
  validated bigint, pending bigint, active bigint, due_amount bigint, paid_amount bigint, level int)
language plpgsql security definer set search_path = public as $$
declare b1 int := public.setting_int('referral_bonus_signup', 300); b2 int := public.setting_int('referral_bonus_active', 3000);
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  with who as (
    select 'professional'::text k, x.id id, x.full_name nm, x.phone ph, x.whatsapp wa, x.referral_code rc, x.status::text st from public.professionals x
    union all select 'provider', y.id, y.company_name, y.phone, y.whatsapp, y.referral_code, y.status::text from public.providers y
    union all select 'employer', z.id, z.name, z.phone, z.whatsapp, z.referral_code, z.status::text from public.employers z),
  agg as (
    select d.referrer_kind k, d.referrer_id id,
      count(*) filter (where d.validated) v,
      count(*) filter (where not d.validated) p,
      count(*) filter (where d.validated and d.active) a,
      count(*) filter (where d.validated and not d.signup_paid) ds,
      count(*) filter (where d.validated and d.active and not d.active_paid) da
    from public.referral_detail d group by d.referrer_kind, d.referrer_id)
  select w.k, w.id, w.nm, w.ph, w.wa, w.rc, w.st, g.v, g.p, g.a,
    (g.ds * b1 + g.da * b2)::bigint,
    coalesce((select sum(po.amount) from public.referral_payouts po where po.referrer_kind = w.k and po.referrer_id = w.id), 0)::bigint,
    case when g.v >= public.setting_int('tier3', 25) then 3 when g.v >= public.setting_int('tier2', 10) then 2
         when g.v >= public.setting_int('tier1', 3) then 1 else 0 end
  from agg g join who w on w.k = g.k and w.id = g.id
  order by g.v desc, g.p desc;
end $$;

create or replace function public.admin_referral_totals()
returns table (ambassadors bigint, validated bigint, pending bigint, active bigint, due bigint, paid bigint)
language plpgsql security definer set search_path = public as $$
declare b1 int := public.setting_int('referral_bonus_signup', 300); b2 int := public.setting_int('referral_bonus_active', 3000);
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select
    (select count(distinct (d.referrer_kind, d.referrer_id)) from public.referral_detail d where d.validated),
    (select count(*) from public.referral_detail d where d.validated),
    (select count(*) from public.referral_detail d where not d.validated),
    (select count(*) from public.referral_detail d where d.validated and d.active),
    (select coalesce(sum(case when d.validated and not d.signup_paid then b1 else 0 end + case when d.validated and d.active and not d.active_paid then b2 else 0 end), 0) from public.referral_detail d)::bigint,
    (select coalesce(sum(amount), 0) from public.referral_payouts)::bigint;
end $$;

-- Marque comme payé tout ce qui est dû à un ambassadeur (après le paiement Mobile Money) ; renvoie le montant
create or replace function public.admin_pay_referrer(p_kind text, p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare b1 int := public.setting_int('referral_bonus_signup', 300); b2 int := public.setting_int('referral_bonus_active', 3000); s int; a int; amt int;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select count(*) filter (where d.validated and not d.signup_paid), count(*) filter (where d.validated and d.active and not d.active_paid)
    into s, a from public.referral_detail d where d.referrer_kind = p_kind and d.referrer_id = p_id;
  amt := s * b1 + a * b2;
  if amt = 0 then return 0; end if;
  update public.referrals r set signup_paid = true
    where r.referrer_kind = p_kind and r.referrer_id = p_id and not r.signup_paid
      and exists (select 1 from public.referral_detail d where d.id = r.id and d.validated);
  update public.referrals r set active_paid = true
    where r.referrer_kind = p_kind and r.referrer_id = p_id and not r.active_paid
      and exists (select 1 from public.referral_detail d where d.id = r.id and d.validated and d.active);
  insert into public.referral_payouts (referrer_kind, referrer_id, amount) values (p_kind, p_id, amt);
  return amt;
end $$;

revoke all on function public.admin_referrals(), public.admin_referral_totals(), public.admin_pay_referrer(text, uuid) from public;
grant execute on function public.admin_referrals(), public.admin_referral_totals(), public.admin_pay_referrer(text, uuid) to authenticated;

notify pgrst, 'reload schema';
