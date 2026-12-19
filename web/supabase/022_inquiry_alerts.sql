begin;
set local lock_timeout='5s';
alter table public.notifications add column agent_name text;

-- Capture the assigned agent at the time of the update, including existing replies.
create function private.inquiry_agent(n public.notifications) returns text
language sql stable security definer set search_path='' as $$
 select coalesce(case when n.event='demo_reply' then nullif(trim(q.demo_reply->>'agent'),'') end,
                 nullif(trim(p.full_name),''))
 from public.leads q join public.profiles p on p.id=q.assigned_agent_user_id
 where q.id=n.lead_id and q.customer_user_id=n.user_id and q.listing_id=n.listing_id
$$;
create function private.attach_inquiry_agent() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 new.agent_name:=private.inquiry_agent(new);
 return new;
end;
$$;
revoke all on function private.inquiry_agent(public.notifications),private.attach_inquiry_agent() from public,anon,authenticated;
create trigger inquiry_agent before insert on public.notifications for each row
 when (new.lead_id is not null) execute function private.attach_inquiry_agent();
update public.notifications n set agent_name=private.inquiry_agent(n) where lead_id is not null;

-- The delivery endpoint forwards event verbatim. Keep non-inquiry events as strings.
create or replace function public.claim_makan_push(p_ticket uuid) returns jsonb language sql security definer set search_path='' as $$
 with job as (delete from private.makan_jobs where ticket=p_ticket and created_at>now()-interval '10 minutes' returning *)
 select jsonb_build_object('subscription',d.subscription,'ar',d.ar,'event',
  case when n.lead_id is null then to_jsonb(coalesce(n.event,'test'))
       else jsonb_build_object('type',n.event,'agent',left(n.agent_name,160),'property',left(l.title,200)) end,
  'id',coalesce(n.id,gen_random_uuid()))
 from job join private.makan_devices d on d.id=job.device
 join public.profiles p on p.id=d.owner_id and p.account_status='active'
 left join public.notifications n on n.id=job.notification and n.user_id=d.owner_id
 left join public.listings l on l.id=n.listing_id and l.approval_status='approved'
 where job.notification is null or (n.id is not null and not n.is_read)
$$;
commit;
