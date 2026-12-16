begin;
set local lock_timeout='5s';
create table private.alert_baseline(listing_id uuid primary key references public.listings on delete cascade,price numeric,currency text,purpose text,rent_period text,availability_status text);
revoke all on private.alert_baseline from public,anon,authenticated;
alter table private.alert_baseline enable row level security;
create function private.notify_saved_home() returns trigger language plpgsql security definer set search_path='' as $$
declare prior private.alert_baseline%rowtype;
begin
 if old.approval_status='approved' then
  prior:=row(old.id,old.price,old.currency,old.purpose,old.rent_period,old.availability_status);
  if new.approval_status<>'approved' then
   insert into private.alert_baseline select prior.*;
   return new;
  end if;
 elsif new.approval_status='approved' then
  delete from private.alert_baseline where listing_id=new.id returning * into prior;
  if not found then return new; end if;
 else return new;
 end if;
 insert into public.notifications(user_id,listing_id,event)
 select f.user_id,new.id,e.kind from public.favorites f cross join (values
  (case when prior.availability_status<>new.availability_status then new.availability_status end),
  (case when new.price<prior.price and new.currency=prior.currency and new.purpose=prior.purpose and new.rent_period is not distinct from prior.rent_period and new.availability_status='available' then 'price_drop' end)
 ) e(kind) where f.listing_id=new.id and e.kind is not null;
 return new;
end; $$;
revoke all on function private.notify_saved_home() from public,anon,authenticated;
create or replace trigger notify_home after update on public.listings for each row when(old.price<>new.price or old.availability_status<>new.availability_status or old.approval_status<>new.approval_status) execute function private.notify_saved_home();
commit;
