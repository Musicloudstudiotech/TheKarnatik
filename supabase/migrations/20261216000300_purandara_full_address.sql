-- Existing registrations predate address collection. Require an address on new rows.
alter table public.purandara_nadige_registrations
  add column full_address text,
  add constraint purandara_require_full_address
    check (full_address is not null and char_length(btrim(full_address, E' \t\r\n')) between 10 and 500) not valid;
