begin;
-- Keep existing logos readable while each replacement gets a fresh URL.
alter table public.offices drop constraint offices_check,
 add constraint offices_image_path_check check (image_path is null or
 image_path ~ ('^'||id::text||'/logo(-[0-9a-f-]{36})?$'));
alter policy office_image_upload on storage.objects
 with check (bucket_id='office-images' and private.has_role('admin')
 and name ~ '^[0-9a-f-]{36}/logo(-[0-9a-f-]{36})?$');
commit;
