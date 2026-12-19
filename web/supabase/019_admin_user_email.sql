begin;
create function public.admin_user_email(target_id uuid) returns text
language sql stable security definer set search_path='' as $$
 select u.email::text from auth.users u
 join public.profiles p on p.id=u.id
 where u.id=target_id and p.archived_at is null and private.has_role('admin')
$$;
revoke all on function public.admin_user_email(uuid) from public, anon, authenticated;
grant execute on function public.admin_user_email(uuid) to authenticated;
commit;
