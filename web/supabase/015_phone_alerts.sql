begin;
create extension if not exists pg_net with schema extensions;
create table private.makan_devices(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles on delete cascade,
 subscription jsonb not null, ar boolean not null, disabled int[] not null
);
create table private.makan_registration_limit(
 owner_id uuid primary key references public.profiles on delete cascade,
 window_start timestamptz not null default now(), attempts int not null default 1
);
alter table private.makan_registration_limit enable row level security;
revoke all on private.makan_registration_limit from public,anon,authenticated;
create unique index makan_endpoint on private.makan_devices((subscription->>'endpoint'));
create index makan_device_owner on private.makan_devices(owner_id);
create table private.makan_jobs(
 ticket uuid primary key default gen_random_uuid(),
 device uuid not null references private.makan_devices on delete cascade,
 notification uuid references public.notifications on delete cascade,
 created_at timestamptz not null default now()
);
create index makan_job_expiry on private.makan_jobs(created_at);
alter table private.makan_devices enable row level security;
alter table private.makan_jobs enable row level security;
revoke all on private.makan_devices,private.makan_jobs from public,anon,authenticated;

create function private.queue_phone(d uuid,n uuid) returns void language plpgsql security definer set search_path='' as $$
declare token uuid;
begin
 delete from private.makan_jobs where created_at<now()-interval '10 minutes';
 insert into private.makan_jobs(device,notification) values(d,n) returning ticket into token;
 perform net.http_post(url:='https://makan-mobile-preview.vercel.app/api/deliver',
 body:=jsonb_build_object('ticket',token),timeout_milliseconds:=16000);
end $$;

create function public.register_makan_push(p_sub jsonb,p_ar boolean,p_disabled int[]) returns void language plpgsql security definer set search_path='' as $$
declare d uuid; u uuid:=auth.uid();
begin
 if u is null or not private.is_active() then raise exception 'Sign in required'; end if;
 if not coalesce(length(p_sub::text)<3000 and length(p_sub->>'endpoint')<1800
  and p_sub->>'endpoint' ~ '^https://(web[.]push[.]apple[.]com|fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com)/[a-zA-Z0-9_/:.=-]+$'
  and p_sub#>>'{keys,auth}' ~ '^[a-zA-Z0-9_-]{22}$'
  and p_sub#>>'{keys,p256dh}' ~ '^[a-zA-Z0-9_-]{87}$'
  and cardinality(p_disabled)<=4 and p_disabled<@array[1,2,3,4],false) then raise exception 'Invalid subscription'; end if;
 perform pg_advisory_xact_lock(hashtext(u::text));
 update private.makan_devices set subscription=p_sub,ar=p_ar,disabled=p_disabled
 where owner_id=u and subscription->>'endpoint'=p_sub->>'endpoint';
 if found then return; end if;
 if (select count(*) from private.makan_devices where owner_id=u)>=10 then raise exception 'Too many devices'; end if;
 insert into private.makan_registration_limit as r(owner_id) values(u)
 on conflict(owner_id) do update set
 attempts=case when r.window_start<now()-interval '1 hour' then 1 else r.attempts+1 end,
 window_start=case when r.window_start<now()-interval '1 hour' then now() else r.window_start end
 where r.attempts<12 or r.window_start<now()-interval '1 hour';
 if not found then raise exception 'Please retry later'; end if;
 insert into private.makan_devices(owner_id,subscription,ar,disabled) values(u,p_sub,p_ar,p_disabled) returning id into d;
 perform private.queue_phone(d,null);
end $$;
create function public.remove_makan_push(p_endpoint text) returns void language sql security definer set search_path='' as $$
 delete from private.makan_devices where owner_id=auth.uid() and subscription->>'endpoint'=p_endpoint
$$;
create function public.makan_push_settings(p_endpoint text) returns int[] language sql security definer set search_path='' as $$
 select disabled from private.makan_devices where owner_id=auth.uid() and subscription->>'endpoint'=p_endpoint and private.is_active()
$$;
create function private.fanout_phone() returns trigger language plpgsql security definer set search_path='' as $$
declare d uuid; category int;
begin
 category:=case when new.event='scheduled_visit' then 4 when new.lead_id is not null then 1 when new.event='price_drop' then 3 else 2 end;
 for d in select id from private.makan_devices where owner_id=new.user_id and not category=any(disabled) loop
  perform private.queue_phone(d,new.id);
 end loop;
 return new;
exception when others then
 raise warning 'Phone queue unavailable %',sqlstate;
 return new;
end $$;
create trigger phone_event after insert on public.notifications for each row execute function private.fanout_phone();

-- A random single-use ticket is sent only by pg_net to the fixed delivery service.
create function public.claim_makan_push(p_ticket uuid) returns jsonb language sql security definer set search_path='' as $$
 with job as (delete from private.makan_jobs where ticket=p_ticket and created_at>now()-interval '10 minutes' returning *)
 select jsonb_build_object('subscription',d.subscription,'ar',d.ar,'event',coalesce(n.event,'test'),'id',coalesce(n.id,gen_random_uuid()))
 from job join private.makan_devices d on d.id=job.device
 join public.profiles p on p.id=d.owner_id and p.account_status='active'
 left join public.notifications n on n.id=job.notification and n.user_id=d.owner_id
 where job.notification is null or (n.id is not null and not n.is_read)
$$;
revoke all on function private.queue_phone(uuid,uuid),private.fanout_phone(),public.register_makan_push(jsonb,boolean,int[]),public.remove_makan_push(text),public.makan_push_settings(text),public.claim_makan_push(uuid) from public,anon,authenticated;
grant execute on function public.register_makan_push(jsonb,boolean,int[]),public.remove_makan_push(text),public.makan_push_settings(text) to authenticated;
-- Verify the delivery service as well as the event ticket.
revoke execute on function public.claim_makan_push(uuid) from anon;
create function public.claim_phone_delivery(p_ticket uuid,p_key text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if encode(sha256(convert_to(p_key,'UTF8')),'hex') is distinct from '18994ad99b7df7215819715c734fffcb48af9fba9b708412ed3730f6ab80a947' then raise exception 'Delivery service required'; end if;
 return public.claim_makan_push(p_ticket);
end $$;
revoke all on function public.claim_phone_delivery(uuid,text) from public,anon,authenticated;
grant execute on function public.claim_phone_delivery(uuid,text) to anon;
commit;
