alter table public.purandara_nadige_registrations
  add constraint walk_phone_required check (phone is not null) not valid;
create policy walk_require_contact_email on public.purandara_nadige_registrations
  as restrictive for insert to authenticated with check (contact_email is not null);
grant update (phone) on public.purandara_nadige_registrations to authenticated;
create policy walk_complete_own_phone on public.purandara_nadige_registrations
  for update to authenticated using (owner_user_id = (select auth.uid()) and phone is null)
  with check (owner_user_id = (select auth.uid()) and phone is not null);
