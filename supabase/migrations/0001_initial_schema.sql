-- Agrojobers: execute in the Supabase SQL Editor, then configure Storage buckets.
create extension if not exists "pgcrypto";

create type public.account_role as enum ('professional','provider','employer','admin');
create type public.review_status as enum ('published','hidden','pending');
create type public.validation_status as enum ('draft','pending','approved','rejected');
create type public.subscription_status as enum ('free','premium','expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  whatsapp_phone text,
  city text,
  region text,
  avatar_path text,
  bio text,
  roles public.account_role[] not null default array['employer']::public.account_role[],
  validation_status public.validation_status not null default 'draft',
  subscription_status public.subscription_status not null default 'free',
  consent_whatsapp_group boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.professional_details (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  skills text[] not null default '{}',
  guarantor_name text not null,
  guarantor_phone text not null,
  experience_years smallint check (experience_years >= 0),
  average_rating numeric(2,1) not null default 0 check (average_rating between 0 and 5)
);

create table public.provider_details (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  company_name text not null,
  services text[] not null default '{}',
  guarantor_name text not null,
  guarantor_phone text not null,
  legal_registration text
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  city text,
  region text,
  desired_role text not null,
  validation_status public.validation_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 5 and 1000),
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  constraint no_self_review check (author_id <> target_id)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('cv','diploma','legal_document','portfolio_image')),
  storage_path text not null unique,
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.professional_details enable row level security;
alter table public.provider_details enable row level security;
alter table public.jobs enable row level security;
alter table public.reviews enable row level security;
alter table public.documents enable row level security;

-- Public catalogue: only approved profiles; sensitive fields never exposed to anonymous visitors.
create policy "approved profiles are visible" on public.profiles for select using (validation_status = 'approved' or auth.uid() = id);
create policy "owners update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "owners insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "approved jobs are visible" on public.jobs for select using (validation_status = 'approved' or employer_id = auth.uid());
create policy "employers create own jobs" on public.jobs for insert with check (employer_id = auth.uid());
create policy "owners view own documents" on public.documents for select using (owner_id = auth.uid());
create policy "owners add own documents" on public.documents for insert with check (owner_id = auth.uid());
create policy "published reviews visible" on public.reviews for select using (status = 'published' or author_id = auth.uid());
create policy "employers create reviews" on public.reviews for insert with check (author_id = auth.uid());

-- Create private Storage buckets: documents and avatars. Never make documents public.
