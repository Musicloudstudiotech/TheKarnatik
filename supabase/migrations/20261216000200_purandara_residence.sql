-- Keep earlier registrations intact. The constraint applies to new submissions.
alter table public.purandara_nadige_registrations
  add column area_of_residence text,
  add constraint purandara_require_area
    check (area_of_residence is not null and char_length(btrim(area_of_residence)) between 2 and 120) not valid;
