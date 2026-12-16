begin;
alter table public.offices add column image_path text
 check (image_path is null or image_path = id::text || '/logo');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('office-images','office-images',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy office_image_read on storage.objects for select to authenticated
 using (bucket_id='office-images' and private.has_role('admin'));
create policy office_image_upload on storage.objects for insert to authenticated
 with check (bucket_id='office-images' and private.has_role('admin') and name ~ '^[0-9a-f-]{36}/logo$');
create policy office_image_cleanup on storage.objects for delete to authenticated
 using (bucket_id='office-images' and private.has_role('admin')
 and not exists(select 1 from public.offices o where o.image_path=storage.objects.name));
commit;
