-- Event registrations. Apply only to the verified Karnatik.ai Supabase project.
-- Each signed-in email account can see and add only its own adult/child entries.
create table if not exists public.purandara_nadige_registrations (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_email text not null default (auth.jwt() ->> 'email'),
  participant_name text not null check (char_length(btrim(participant_name)) between 2 and 120),
  participant_type text not null check (participant_type in ('adult', 'child')),
  guardian_name text check (guardian_name is null or char_length(btrim(guardian_name)) between 2 and 120),
  guardian_consent boolean not null default false,
  phone text not null check (
    phone ~ '^[+0-9 ()-]{7,20}$'
    and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
  ),
  participation text not null check (participation in ('music_lover','singer','instrumentalist','student','other')),
  created_at timestamptz not null default now(),
  constraint purandara_child_guardian_required check (
    (participant_type = 'adult' and guardian_name is null and guardian_consent = false)
    or (participant_type = 'child' and guardian_name is not null and guardian_consent = true)
  )
);
create index if not exists purandara_registrations_owner_created_idx
  on public.purandara_nadige_registrations (owner_user_id, created_at desc);
create unique index if not exists purandara_one_adult_per_account_idx
  on public.purandara_nadige_registrations (owner_user_id) where participant_type = 'adult';
alter table public.purandara_nadige_registrations enable row level security;
revoke all on public.purandara_nadige_registrations from public, anon, authenticated;
grant select, insert on public.purandara_nadige_registrations to authenticated;
create policy purandara_read_own on public.purandara_nadige_registrations
  for select to authenticated using ((select auth.uid()) = owner_user_id);
create policy purandara_insert_own on public.purandara_nadige_registrations
  for insert to authenticated with check (
    (select auth.uid()) = owner_user_id
    and account_email = (select auth.jwt() ->> 'email')
  );
