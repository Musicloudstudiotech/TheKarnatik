alter table public.purandara_nadige_registrations
  drop constraint purandara_nadige_registrations_participation_check,
  add constraint purandara_nadige_registrations_participation_check
    check (participation in ('music_lover','singer','instrumentalist','student','other','musician','aspirant','dancer'));
