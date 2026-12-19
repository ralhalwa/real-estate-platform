-- One-time, owner-run data refresh. Keep the original records and their foreign keys.
begin;
lock table public.listings in share row exclusive mode;
lock table public.leads in share row exclusive mode;
create temporary table homes on commit drop as
select l.id,v.n,v.team,l.agent_user_id,l.office_id,l.created_at
from public.listings l join (values
 (1,1,'Jasmine Courtyard House','Bab Touma'),
 (2,1,'Sunlit apartment overlooking Mezzeh','Mezzeh'),
 (3,1,'Limestone villa with a private pool','Yaafour'),
 (4,2,'Seafront penthouse with an arched terrace','Southern Corniche'),
 (5,3,'High ceilings and a garden balcony','Aziziyah'),
 (6,1,'Pinewood cottage in Bloudan','Bloudan'),
 (7,1,'City loft with a private study','Abu Rummaneh'),
 (8,2,'Stone farmhouse among olive trees','Safita'),
 (9,3,'Furnished studio with a sunny balcony','Al Hamra')
) v(n,team,title,district) on l.title=v.title||' · Demo' and l.district=v.district
where l.approval_status='approved';
do $$begin
 if (select count(*) from homes)<>9 or (select count(distinct n) from homes)<>9 then
 raise exception 'Expected exactly nine matching published demo homes'; end if;
 if exists(select from public.leads join homes on listing_id=homes.id) then
 raise exception 'Existing inquiries on showcase homes. Review before changing ownership.'; end if;
end$$;
-- Retain the original ownership map. A second run fails before adding any duplicates.
create table private.showcase_original_owners as select * from homes;
revoke all on private.showcase_original_owners from public,anon,authenticated;
create temporary table teams on commit drop as
select gen_random_uuid() id,* from (values
 (1,'Jasmine Gate Properties'),(2,'Azure Coast Realty'),(3,'Aleppo Stone Estates')
) t(team,name);
insert into public.offices(id,name,verification_status,created_at)
select id,name,'verified',now()-interval '180 days' from teams;
create temporary table roster on commit drop as
select gen_random_uuid() id,* from (values
 (11,1,'manager','Rana Haddad'),(12,1,'agent','Sami Khoury'),(13,1,'staff','Hala Darwish'),
 (14,1,'agent','Leen Barakat'),
 (21,2,'manager','Tarek Mansour'),(22,2,'agent','Dima Saad'),(23,2,'staff','Ziad Nasser'),
 (31,3,'manager','Maya Halabi'),(32,3,'agent','Omar Issa'),(33,3,'staff','Salma Karam'),
 (41,0,'customer','Nour Hamdan'),(42,0,'customer','Karim Saleh'),(43,0,'customer','Yara Abbas'),
 (44,0,'customer','Jad Hamwi'),(45,0,'customer','Lina Farah'),(46,0,'customer','Fadi Taha'),
 (47,0,'customer','Mira Daher'),(48,0,'customer','Rami Aslan')
) t(code,team,position,name);
-- Non-login fixtures only. The signup trigger creates the profile and customer role.
insert into auth.users(id,email,raw_user_meta_data,banned_until,created_at,updated_at)
select id,'showcase-'||code||'@example.invalid',jsonb_build_object('full_name',name,'showcase',true),
 '2099-12-31'::timestamptz,now()-interval '90 days',now() from roster;
update public.profiles p set phone='+1 202 555 01'||r.code,created_at=now()-interval '90 days'
from roster r where p.id=r.id;
insert into public.user_roles(user_id,role) select id,'agent' from roster where position='agent';
insert into public.office_members(office_id,user_id,office_role)
select t.id,r.id,r.position from teams t join roster r using(team);
alter table public.listings add column if not exists showcase_archived boolean not null default false;
alter table public.offices add column if not exists showcase_archived boolean not null default false;
-- Owner maintenance only. The table lock lasts through commit, including trigger restoration.
alter table public.listings disable trigger guard_listing;
update public.listings l set office_id=t.id,agent_user_id=r.id
from homes h join teams t using(team) join roster r on r.code=case when h.n in (3,6) then 14 else h.team*10+2 end
where l.id=h.id;
update public.listings set approval_status='suspended',showcase_archived=true
where (approval_status='suspended' and ((title='www22222' and city='حلب') or (title='Syrian house' and district='120' and city='إدلب') or (title='42mkgpekr;lgikp3' and city='إدلب')))
or (approval_status='pending' and title='test666' and price=87.71 and office_id in (select id from public.offices where name='test'));
update public.listings set showcase_archived=true
where title='222eke' and district='22' and city='إدلب' and availability_status='rented';
alter table public.listings enable trigger guard_listing;
update public.offices o set showcase_archived=true where name='test2'
and not exists(select from public.office_members where office_id=o.id)
and not exists(select from public.listings where office_id=o.id);
update public.offices o set showcase_archived=true where name='test'
and exists(select from public.listings where office_id=o.id and showcase_archived)
and not exists(select from public.listings where office_id=o.id and not showcase_archived);
create temporary table requests on commit drop as
select gen_random_uuid() id,h.id listing,r.id customer,r.name,r.code,a.id agent,
 greatest(h.created_at,now()-v.hours*interval '1 hour') sent,v.status,v.question,v.reply
from (values
 (1,41,13,1,'new','Could we visit the courtyard house on Saturday morning? My parents would like to see the ground floor.',null),
 (2,42,12,2,'new','Is there room for a desk in the second bedroom? I work from home three days a week.',null),
 (3,43,14,6,'scheduled_visit','Can we see the pool and the guest bedroom in one visit?','Confirmed a Saturday tour at 10 am. We will start in the garden and finish in the guest suite.'),
 (4,44,22,3,'contacted','Does the main bedroom face the sea as well as the terrace?','Sent photos from both rooms and pointed out the smaller balcony off the bedroom.'),
 (5,45,32,9,'interested','Are the arched windows original? I would like a closer look at the frames.','Shared close-ups of all three windows. Lina requested a second visit with her architect.'),
 (6,46,14,18,'contacted','هل يمكن استئجار البيت طوال فصل الشتاء؟','أرسلت لفادي تفاصيل الإيجار الشهري وطلبت منه تحديد تاريخ الوصول.'),
 (7,47,12,23,'scheduled_visit','Could I see the study in the afternoon to check the light for video calls?','Booked a 3 pm walkthrough. Mira will bring her laptop to check the desk position.'),
 (8,48,23,4,'new','هل يوجد مدخل مستقل للبستان من الطريق الرئيسي؟',null),
 (9,41,33,8,'contacted','Can you send a list of the furniture included with the studio?','Sent the inventory and a photo of the built-in shelves. Waiting for a move-in date.'),
 (1,45,12,34,'closed','Could you share the layout of the upstairs bedrooms?','Shared the floor plan. Lina chose to focus on the apartment in Aziziyah.'),
 (4,46,22,40,'interested','هل تتسع الشرفة لطاولة طعام لستة أشخاص؟','أرسلت صورة للطاولة تحت الأقواس وطلب فادي موعداً للمعاينة.'),
 (2,44,13,48,'lost','Would the owner consider a short summer lease?','Jad needs a single month and decided to look for a holiday rental.')
) v(n,buyer,assignee,hours,status,question,reply)
join homes h using(n) join roster r on r.code=v.buyer join roster a on a.code=v.assignee and a.team=h.team;
insert into public.leads(id,listing_id,customer_user_id,assigned_agent_user_id,customer_name,customer_phone,message,status,created_at)
select id,listing,customer,agent,name,'+1 202 555 01'||code,question,status,sent from requests;
insert into public.lead_notes(lead_id,author_user_id,note,created_at)
select id,agent,reply,sent+(now()-sent)/2 from requests where reply is not null;
insert into public.favorites(user_id,listing_id,created_at)
select customer,listing,sent from requests where status not in ('lost','closed');
do $$begin
 if (select count(*) from requests)<>12 or (select count(distinct listing) from requests)<>9
 or (select count(*) from public.listings l join homes h on l.id=h.id join public.office_members m on m.office_id=l.office_id and m.user_id=l.agent_user_id and m.office_role='agent')<>9
 then raise exception 'Incomplete showcase links'; end if;
end$$;
select count(distinct listing) homes,count(*) inquiries,count(reply) follow_ups from requests;
commit;
