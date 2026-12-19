alter table public.purandara_nadige_registrations
  alter column phone drop not null,
  drop constraint purandara_require_full_address,
  add column contact_email text check (contact_email is null or
    (length(contact_email) <= 254 and contact_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
  drop constraint purandara_nadige_registrations_participation_check,
  add constraint purandara_nadige_registrations_participation_check
    check (participation in ('music_lover','singer','instrumentalist','student','other','musician','aspirant'));
