begin;
-- Rename the referenced key without detaching any listing. Keep deletion restrictive.
alter table public.listings
 drop constraint listings_city_fkey,
 add constraint listings_city_fkey foreign key (city)
 references public.locations(name) on update cascade on delete restrict;

-- The existing locations_admin policy limits deletion to admins.
grant delete on public.locations to authenticated;
commit;
