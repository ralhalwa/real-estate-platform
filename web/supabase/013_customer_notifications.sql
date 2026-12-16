begin;
set local lock_timeout='5s';
alter table public.leads drop constraint leads_status_check, add constraint leads_status_check check(status in ('new','contacted','interested','scheduled_visit','closed','lost','accepted','rejected'));
create or replace function public.update_lead(p_lead_id uuid,p_status text,p_note text default '') returns void language plpgsql security definer set search_path='' as $$
 begin
 if not private.can_work_lead(p_lead_id) then raise exception 'Access denied'; end if;
 if p_status not in ('new','contacted','interested','scheduled_visit','closed','lost','accepted','rejected') then raise exception 'Invalid lead status'; end if;
 update public.leads set status=p_status where id=p_lead_id;
 if length(trim(p_note))>0 then insert into public.lead_notes(lead_id,author_user_id,note) values(p_lead_id,auth.uid(),left(trim(p_note),3000));end if;
 end;
$$;
create table public.notifications(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles on delete cascade,
 listing_id uuid not null references public.listings on delete cascade, lead_id uuid references public.leads on delete cascade,
 event text not null, created_at timestamptz not null default now(), is_read boolean not null default false);
create index notifications_owner on public.notifications(user_id,created_at desc,id desc);
create index favorites_by_listing on public.favorites(listing_id);
alter table public.notifications enable row level security;
revoke all on public.notifications from public,anon,authenticated;
grant select,update(is_read) on public.notifications to authenticated;
create policy own_alerts on public.notifications for select to authenticated using(user_id=auth.uid() and private.is_active());
create policy read_alerts on public.notifications for update to authenticated using(user_id=auth.uid() and private.is_active()) with check(user_id=auth.uid() and is_read);
create function private.notify_customer() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='leads' then
  if new.status is distinct from old.status then
   insert into public.notifications(user_id,listing_id,lead_id,event) values(new.customer_user_id,new.listing_id,new.id,new.status);
  end if;
 elsif new.approval_status='approved' then
  insert into public.notifications(user_id,listing_id,event)
  select f.user_id,new.id,e.kind from public.favorites f cross join (values
   (case when old.availability_status<>new.availability_status then new.availability_status end),
   (case when new.price<old.price and new.currency=old.currency and new.purpose=old.purpose and new.rent_period is not distinct from old.rent_period and new.availability_status='available' then 'price_drop' end)
  ) e(kind) where f.listing_id=new.id and e.kind is not null;
 end if;
 return new;
end; $$;
revoke all on function private.notify_customer() from public,anon,authenticated;
create trigger notify_lead after update on public.leads for each row execute function private.notify_customer();
create trigger notify_home after update on public.listings for each row when(old.price<>new.price or old.availability_status<>new.availability_status) execute function private.notify_customer();
alter publication supabase_realtime add table public.notifications;
commit;
