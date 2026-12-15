alter table public.purandara_nadige_registrations
  add column email_updates boolean not null default false,
  add column whatsapp_updates boolean not null default false;
