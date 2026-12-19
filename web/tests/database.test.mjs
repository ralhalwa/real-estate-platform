import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
let db;
const ids={admin:'00000000-0000-0000-0000-000000000001',agent:'00000000-0000-0000-0000-000000000002',customer:'00000000-0000-0000-0000-000000000003',stranger:'00000000-0000-0000-0000-000000000004'};
const listing='10000000-0000-0000-0000-000000000001';
const lead='20000000-0000-0000-0000-000000000001';
async function as(role,user,sql){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user||'']);await db.exec('set role '+role);return db.query(sql)}
async function owner(sql){await db.exec('reset role');return db.query(sql)}
before(async()=>{db=new PGlite();await db.exec(`
create role anon;create role authenticated;create role service_role;
create schema auth;create schema storage;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql immutable as $$select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1]$$;
grant usage on schema storage to authenticated;grant insert,select,delete on storage.objects to authenticated;
`);await db.exec(await readFile(new URL('../supabase/001_initial.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/003_office_staff.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/004_user_management.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/005_saved_property_history.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/006_office_manager_reviews.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/007_workspace_only_listings.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/008_listing_details.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/009_profile_photos.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/010_workspace_profile_photos.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/011_listing_agent_profiles.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('../supabase/012_guest_property_browsing.sql',import.meta.url),'utf8'));
await db.exec('create publication supabase_realtime');
for(const name of ['013_customer_notifications','014_approved_price_alerts','016_office_images','017_bilingual_governorates','018_location_management','020_replace_office_logo','021_demo_replies']){
 await db.exec(await readFile(new URL('../supabase/'+name+'.sql',import.meta.url),'utf8'));
}
for(const [name,id] of Object.entries(ids))await db.query('insert into auth.users(id,email) values($1,$2)',[id,name+'@example.com']);await db.exec(`insert into public.user_roles values('${ids.admin}','admin'),('${ids.agent}','agent')`)});
after(async()=>{await db.close()});
test('registration gives customer role only, with no metadata privilege escalation',async()=>{await owner(`insert into auth.users(id,email,raw_user_meta_data) values('00000000-0000-0000-0000-000000000005','attack@example.com','{"role":"admin","full_name":"Test"}')`);const r=await owner("select role from public.user_roles where user_id='00000000-0000-0000-0000-000000000005'");assert.deepEqual(r.rows.map(x=>x.role),['customer'])});
test('agent can submit a pending listing',async()=>{await as('authenticated',ids.agent,`insert into public.listings(id,agent_user_id,title,description,city,district,purpose,property_type,price,currency,area_sqm,image_urls) values('${listing}','${ids.agent}','Test home','A sufficiently detailed property description','دمشق','المالكي','sale','house',100000,'USD',140,array['https://example.com/home.jpg'])`);const r=await as('authenticated',ids.agent,`select approval_status from public.listings where id='${listing}'`);assert.equal(r.rows[0].approval_status,'pending')});
test('a customer cannot look up the agent of a pending listing',async()=>{
 const result=await as('authenticated',ids.customer,`select * from public.listing_agent_profile('${listing}')`);
 assert.equal(result.rows.length,0);
});
test('public cannot see pending listings',async()=>{const r=await as('anon',null,`select * from public.listings where id='${listing}'`);assert.equal(r.rows.length,0)});
test('customer cannot submit properties',async()=>{await assert.rejects(as('authenticated',ids.customer,`insert into public.listings(agent_user_id,title,description,city,district,purpose,property_type,price,currency,area_sqm) values('${ids.customer}','Bad listing','A sufficiently detailed property description','دمشق','المالكي','sale','house',1,'USD',100)`))});
test('agent cannot approve own property by direct update',async()=>{await assert.rejects(as('authenticated',ids.agent,`update public.listings set approval_status='approved' where id='${listing}'`),/Admin approval/)});
test('agent cannot call admin approval or grant itself admin',async()=>{await assert.rejects(as('authenticated',ids.agent,`select public.review_listing('${listing}','approved','')`),/Admin role/);await assert.rejects(as('authenticated',ids.agent,`select public.admin_set_role('${ids.agent}','admin',true)`),/Admin role/);await assert.rejects(as('authenticated',ids.agent,`insert into public.user_roles values('${ids.agent}','admin')`))});
test('admin rejection requires a reason and leaves listing unchanged on failure',async()=>{await assert.rejects(as('authenticated',ids.admin,`select public.review_listing('${listing}','rejected','')`),/reason/);const r=await owner(`select approval_status from public.listings where id='${listing}'`);assert.equal(r.rows[0].approval_status,'pending')});
test('admin approval creates immutable review history and publishes listing',async()=>{await as('authenticated',ids.admin,`select public.review_listing('${listing}','approved','Reviewed')`);const history=await owner(`select * from public.listing_reviews where listing_id='${listing}'`);assert.equal(history.rows.length,1);assert.equal(history.rows[0].reviewer_user_id,ids.admin);const r=await as('authenticated',ids.customer,`select id,published_at,updated_at from public.listings`);assert.equal(r.rows.length,1);assert.equal(r.rows[0].published_at.toISOString(),history.rows[0].created_at.toISOString());assert.ok(r.rows[0].updated_at);assert.deepEqual((await as('anon',null,'select id from public.listings')).rows,[{id:listing}]);await assert.rejects(as('authenticated',ids.admin,'delete from public.listing_reviews'))});
test('listing agent card shares only its display fields and current photo with eligible viewers',async()=>{
 const path=ids.agent+'/listing-avatar.png';
 const previous=ids.agent+'/old-avatar.png';
 await as('authenticated',ids.agent,`insert into storage.objects(bucket_id,name) values('profile-photos','${path}'),('profile-photos','${previous}')`);
 await as('authenticated',ids.agent,`update public.profiles set full_name='Listing Agent',avatar_path='${path}' where id='${ids.agent}'`);
 const lookup=`select * from public.listing_agent_profile('${listing}')`;
 assert.deepEqual((await as('authenticated',ids.customer,lookup)).rows,[{full_name:'Listing Agent',avatar_path:path,office_name:null}]);
 assert.deepEqual((await as('authenticated',ids.customer,`select name from storage.objects where bucket_id='profile-photos'`)).rows,[{name:path}]);
 await assert.rejects(as('anon',null,lookup),/permission denied/);
 assert.equal((await as('authenticated',ids.customer,`select * from public.listing_agent_profile('10000000-0000-0000-0000-000000000099')`)).rows.length,0);
 await as('authenticated',ids.agent,`update public.profiles set avatar_path=null where id='${ids.agent}'`);
 await as('authenticated',ids.agent,`delete from storage.objects where name in ('${path}','${previous}')`);
});
test('guests can browse but cannot save listings or send inquiries',async()=>{
 assert.deepEqual((await as('anon',null,`select id from public.listings where id='${listing}'`)).rows,[{id:listing}]);
 await assert.rejects(as('anon',null,`insert into public.favorites(user_id,listing_id) values('${ids.customer}','${listing}')`),/permission denied/);
 await assert.rejects(as('anon',null,`insert into public.leads(listing_id,customer_user_id,assigned_agent_user_id,customer_name,customer_phone,message) values('${listing}','${ids.customer}','${ids.agent}','Guest','12345678','Can I view this property?')`),/permission denied/);
});
test('customer can submit a valid inquiry, cannot choose a different agent',async()=>{await as('authenticated',ids.customer,`insert into public.leads(id,listing_id,customer_user_id,assigned_agent_user_id,customer_name,customer_phone,message) values('${lead}','${listing}','${ids.customer}','${ids.agent}','Customer','+963900000000','Can I arrange a viewing?')`);await assert.rejects(as('authenticated',ids.customer,`insert into public.leads(listing_id,customer_user_id,assigned_agent_user_id,customer_name,customer_phone,message) values('${listing}','${ids.customer}','${ids.stranger}','Customer','+963900000000','Can I arrange a viewing?')`))});
test('unrelated customers cannot read private leads or other profiles',async()=>{const l=await as('authenticated',ids.stranger,'select * from public.leads');assert.equal(l.rows.length,0);const p=await as('authenticated',ids.stranger,'select * from public.profiles');assert.equal(p.rows.length,1);assert.equal(p.rows[0].id,ids.stranger)});
test('inquiry alerts are private, read-only except read state, and skip repeat statuses',async()=>{
 await assert.rejects(as('anon',null,'select * from public.notifications'));
 await assert.rejects(as('authenticated',ids.customer,"update public.notifications set event='accepted'"));
 await owner('begin');
 try{
  for(const status of ['accepted','accepted','rejected']){
   await as('authenticated',ids.agent,`select public.update_lead('${lead}','${status}')`);
  }
  const read='update public.notifications set is_read=true returning event';
  assert.equal((await as('authenticated',ids.stranger,read)).rows.length,0);
  assert.deepEqual((await as('authenticated',ids.customer,read)).rows.map(r=>r.event).sort(),['accepted','rejected']);
 }finally{await owner('rollback')}
});
test('saved home alerts wait for approval and track availability',async()=>{
 await owner('begin');
 try{
  await as('authenticated',ids.customer,`insert into public.favorites(user_id,listing_id) values('${ids.customer}','${listing}')`);
  const events=async()=> (await as('authenticated',ids.customer,'select event from public.notifications order by event')).rows.map(r=>r.event);
  await as('authenticated',ids.agent,`update public.listings set price=price-1 where id='${listing}'`);
  assert.deepEqual(await events(),[]);
  await as('authenticated',ids.admin,`select public.review_listing('${listing}','approved','Approved')`);
  for(const status of ['rented','available'])await as('authenticated',ids.agent,`update public.listings set availability_status='${status}' where id='${listing}'`);
  assert.deepEqual(await events(),['available','price_drop','rented']);
 }finally{await owner('rollback')}
});
test('demo replies are visible to the sender and cannot be forged by customers',async()=>{
 await owner(`update public.leads set demo_reply='{"message":"Viewing details"}' where id='${lead}'`);
 const read=`select demo_reply from public.leads where id='${lead}'`;
 assert.equal((await as('authenticated',ids.customer,read)).rows[0].demo_reply.message,'Viewing details');
 assert.equal((await as('authenticated',ids.stranger,read)).rows.length,0);
 await assert.rejects(as('authenticated',ids.customer,`insert into public.leads(listing_id,customer_user_id,assigned_agent_user_id,customer_name,customer_phone,message,demo_reply) values('${listing}','${ids.customer}','${ids.agent}','Test','12345','Question','{}')`),/row-level security/);
});
test('only assigned staff can update leads and internal notes stay private',async()=>{await assert.rejects(as('authenticated',ids.stranger,`select public.update_lead('${lead}','closed','intrusion')`),/Access denied/);await as('authenticated',ids.agent,`select public.update_lead('${lead}','contacted','Internal viewing note')`);const l=await as('authenticated',ids.customer,`select status from public.leads where id='${lead}'`);assert.equal(l.rows[0].status,'contacted');const n=await as('authenticated',ids.customer,'select * from public.lead_notes');assert.equal(n.rows.length,0);const staff=await as('authenticated',ids.agent,'select * from public.lead_notes');assert.equal(staff.rows.length,1)});
test('listing details are optional, validated, and return edits to review',async()=>{
 const before=(await owner(`select published_at from public.listings where id='${listing}'`)).rows[0];
 await assert.rejects(as('authenticated',ids.agent,`update public.listings set furnishing='invalid' where id='${listing}'`),/check constraint/);
 await as('authenticated',ids.agent,`update public.listings set furnishing='furnished',available_from='2026-11-03',published_at='2000-01-01' where id='${listing}'`);
 const updated=(await owner(`select furnishing,available_from::text,approval_status,published_at from public.listings where id='${listing}'`)).rows[0];
 assert.equal(updated.furnishing,'furnished');
 assert.equal(updated.available_from,'2026-11-03');
 assert.equal(updated.approval_status,'pending');
 assert.deepEqual(updated.published_at,before.published_at);
 await as('authenticated',ids.admin,`select public.review_listing('${listing}','approved','Reviewed details')`);
 assert.deepEqual((await owner(`select published_at from public.listings where id='${listing}'`)).rows[0].published_at,before.published_at);
});
test('editing approved details requires another review',async()=>{await as('authenticated',ids.agent,`update public.listings set price=110000 where id='${listing}'`);const r=await owner(`select approval_status from public.listings where id='${listing}'`);assert.equal(r.rows[0].approval_status,'pending');const pub=await as('anon',null,'select * from public.listings');assert.equal(pub.rows.length,0)});
test('profile owner cannot modify account status',async()=>{await assert.rejects(as('authenticated',ids.agent,`update public.profiles set account_status='suspended' where id='${ids.agent}'`))});
test('photo uploads are limited to the agent own folder and file overwrite is unavailable',async()=>{await as('authenticated',ids.agent,`insert into storage.objects(bucket_id,name) values('listing-images','${ids.agent}/test.jpg')`);await assert.rejects(as('authenticated',ids.agent,`insert into storage.objects(bucket_id,name) values('listing-images','${ids.stranger}/test.jpg')`));await assert.rejects(as('authenticated',ids.customer,`insert into storage.objects(bucket_id,name) values('listing-images','${ids.customer}/test.jpg')`));assert.equal((await as('authenticated',ids.agent,"delete from storage.objects where bucket_id='listing-images' returning name")).rows.length,0)});
test('workspace photos are readable through account and inquiry access, with owner-only writes',async()=>{
 const path=ids.customer+'/profile.png';
 const bucket=await owner("select public, file_size_limit from storage.buckets where id='profile-photos'");
 assert.equal(bucket.rows[0].public,false);
 assert.equal(Number(bucket.rows[0].file_size_limit),5*1024*1024);

 await as('authenticated',ids.customer,`insert into storage.objects(bucket_id,name) values('profile-photos','${path}')`);
 const saved=await as('authenticated',ids.customer,`update public.profiles set avatar_path='${path}' where id='${ids.customer}' returning avatar_path`);
 assert.equal(saved.rows[0].avatar_path,path);
 assert.equal((await as('authenticated',ids.customer,`select name from storage.objects where name='${path}'`)).rows.length,1);
 const lookup=`select avatar_path from public.workspace_profile_photos(array['${ids.customer}'::uuid])`;
 for(const viewer of [ids.admin,ids.agent]){
  assert.equal((await as('authenticated',viewer,lookup)).rows[0].avatar_path,path);
  assert.equal((await as('authenticated',viewer,`select name from storage.objects where name='${path}'`)).rows[0].name,path);
  assert.equal((await as('authenticated',viewer,`delete from storage.objects where name='${path}' returning name`)).rows.length,0);
 }
 assert.equal((await as('authenticated',ids.stranger,lookup)).rows.length,0);
 await assert.rejects(as('anon',null,lookup),/permission denied/);
 assert.equal((await as('authenticated',ids.stranger,`select name from storage.objects where name='${path}'`)).rows.length,0);
 assert.equal((await as('authenticated',ids.stranger,`delete from storage.objects where name='${path}' returning name`)).rows.length,0);
 await assert.rejects(as('authenticated',ids.stranger,`insert into storage.objects(bucket_id,name) values('profile-photos','${ids.customer}/other.png')`),/row-level security/);
 await assert.rejects(as('authenticated',ids.stranger,`update public.profiles set avatar_path='${path}' where id='${ids.stranger}'`),/check constraint/);
 assert.equal((await as('authenticated',ids.customer,`delete from storage.objects where name='${path}' returning name`)).rows.length,1);
});
test('customer cannot suspend accounts; admin cannot suspend itself',async()=>{await assert.rejects(as('authenticated',ids.customer,`select public.admin_set_account_status('${ids.agent}','suspended')`),/Admin role/);await assert.rejects(as('authenticated',ids.admin,`select public.admin_set_account_status('${ids.admin}','suspended')`),/own account/)});
test('suspension disables agent writes and privileged RPCs',async()=>{await as('authenticated',ids.admin,`select public.admin_set_account_status('${ids.agent}','suspended')`);const r=await as('authenticated',ids.agent,`update public.listings set price=1 where id='${listing}' returning id`);assert.equal(r.rows.length,0);await assert.rejects(as('authenticated',ids.agent,`select public.update_lead('${lead}','closed','')`),/Access denied/);await as('authenticated',ids.admin,`select public.admin_set_account_status('${ids.agent}','active')`)});
test('office leads can only be reassigned to an active agent in the same office',async()=>{const office='30000000-0000-0000-0000-000000000001';await owner(`insert into public.offices(id,name) values('${office}','Test Office')`);await owner(`insert into public.office_members(office_id,user_id,office_role) values('${office}','${ids.agent}','agent'),('${office}','${ids.stranger}','manager')`);await owner(`update public.listings set office_id='${office}' where id='${listing}'`);await assert.rejects(as('authenticated',ids.customer,`select public.assign_lead('${lead}','${ids.agent}')`),/manager or admin/);await assert.rejects(as('authenticated',ids.stranger,`select public.assign_lead('${lead}','${ids.customer}')`),/active agent/);await as('authenticated',ids.stranger,`select public.assign_lead('${lead}','${ids.agent}')`);const r=await as('authenticated',ids.stranger,'select * from public.leads');assert.equal(r.rows.length,1)});
test('admin can create a pending listing for an agent and reassign it; agent cannot transfer ownership',async()=>{const id='10000000-0000-0000-0000-000000000002';const agent2='00000000-0000-0000-0000-000000000005';await as('authenticated',ids.admin,`select public.admin_set_role('${agent2}','agent',true)`);await as('authenticated',ids.admin,`insert into public.listings(id,agent_user_id,title,description,city,district,purpose,property_type,price,currency,area_sqm,image_urls) values('${id}','${agent2}','Admin assigned home','A sufficiently detailed property description','دمشق','المالكي','sale','house',100000,'USD',140,array['https://example.com/home.jpg'])`);assert.equal((await as('authenticated',agent2,`select id from public.listings where id='${id}'`)).rows.length,1);assert.equal((await as('authenticated',ids.agent,`select id from public.listings where id='${id}'`)).rows.length,0);await as('authenticated',ids.admin,`update public.listings set agent_user_id='${ids.agent}' where id='${id}'`);assert.equal((await as('authenticated',agent2,`select id from public.listings where id='${id}'`)).rows.length,0);assert.equal((await as('authenticated',ids.agent,`select id from public.listings where id='${id}'`)).rows.length,1);await assert.rejects(as('authenticated',ids.agent,`update public.listings set agent_user_id='${agent2}' where id='${id}'`),/Only admins/)});

test('office staff can follow assigned inquiries without agent access, cannot write listings or see unrelated leads',async()=>{
 const staff='00000000-0000-0000-0000-000000000006',office='30000000-0000-0000-0000-000000000001';
 await owner(`insert into auth.users(id,email) values('${staff}','staff@example.com')`);await owner(`insert into public.office_members(office_id,user_id,office_role) values('${office}','${staff}','staff')`);
 await as('authenticated',ids.stranger,`select public.assign_lead('${lead}','${staff}')`);
 assert.equal((await as('authenticated',staff,`select role from public.user_roles where user_id='${staff}' and role='agent'`)).rows.length,0);
 assert.equal((await as('authenticated',staff,`select id from public.leads where id='${lead}'`)).rows.length,1);
 await owner(`insert into public.leads(id,listing_id,customer_user_id,assigned_agent_user_id,customer_name,customer_phone,message) values('20000000-0000-0000-0000-000000000099','${listing}','${ids.customer}','${ids.agent}','Other customer','123456','Another inquiry')`);
 assert.equal((await as('authenticated',staff,`select id from public.leads where id='20000000-0000-0000-0000-000000000099'`)).rows.length,0);
 assert.equal((await as('authenticated',staff,`select id from public.listings where id='${listing}'`)).rows.length,1);
 await as('authenticated',staff,`select public.update_lead('${lead}','contacted','Staff follow-up')`);
 assert.equal((await as('authenticated',staff,`update public.listings set price=1 where id='${listing}' returning id`)).rows.length,0);
 await assert.rejects(as('authenticated',staff,`select public.assign_lead('${lead}','${ids.agent}')`),/manager or admin/);
 await assert.rejects(as('authenticated',staff,`insert into public.listings(agent_user_id,title,description,city,district,purpose,property_type,price,currency,area_sqm) values('${staff}','Staff property','A sufficiently detailed description','دمشق','المالكي','sale','house',100,'USD',100)`));
 await owner(`update public.office_members set membership_status='suspended' where user_id='${staff}'`);
 assert.equal((await as('authenticated',staff,`select id from public.leads where id='${lead}'`)).rows.length,0);
 await assert.rejects(as('authenticated',staff,`select public.update_lead('${lead}','closed','')`),/Access denied/);
});

test('office staff migration can be safely rerun',async()=>{await db.exec('reset role');await db.exec(await readFile(new URL('../supabase/003_office_staff.sql',import.meta.url),'utf8'))});

test('manager profile/member edits are office scoped and cannot elevate managers',async()=>{const office='30000000-0000-0000-0000-000000000001';await as('authenticated',ids.stranger,`select public.manage_user_profile('${ids.agent}','Edited Agent','123456','${office}')`);assert.equal((await owner(`select full_name from public.profiles where id='${ids.agent}'`)).rows[0].full_name,'Edited Agent');await assert.rejects(as('authenticated',ids.stranger,`select public.manage_user_profile('${ids.customer}','Not allowed','','${office}')`),/denied/);await assert.rejects(as('authenticated',ids.stranger,`select public.manage_office_member('${ids.agent}','${office}','manager','active')`),/denied/);await assert.rejects(as('authenticated',ids.agent,`select public.manage_user_profile('${ids.customer}','Not allowed','','${office}')`),/denied/);await assert.rejects(as('authenticated',ids.stranger,`select public.archive_user('${ids.customer}')`),/Admin/)});
test('membership removal preserves other offices and global account',async()=>{const staff='00000000-0000-0000-0000-000000000006',office='30000000-0000-0000-0000-000000000001',other='30000000-0000-0000-0000-000000000009';await owner(`insert into public.offices(id,name) values('${other}','Other Office')`);await owner(`insert into public.office_members(office_id,user_id,office_role) values('${other}','${staff}','staff')`);await owner(`update public.leads set status='closed' where assigned_agent_user_id='${staff}'`);await as('authenticated',ids.stranger,`select public.manage_office_member('${staff}','${office}','staff','suspended')`);assert.equal((await owner(`select membership_status from public.office_members where user_id='${staff}' and office_id='${other}'`)).rows[0].membership_status,'active');assert.equal((await owner(`select account_status from public.profiles where id='${staff}'`)).rows[0].account_status,'active');await assert.rejects(as('authenticated',ids.stranger,`select public.manage_user_profile('${staff}','Shared Person','','${office}')`),/Shared account/)});
test('admin archive is reversible suspension with records preserved and self deletion forbidden',async()=>{await assert.rejects(as('authenticated',ids.admin,`select public.archive_user('${ids.admin}')`),/own account/);await as('authenticated',ids.admin,`select public.archive_user('${ids.customer}')`);const p=await owner(`select account_status,archived_at from public.profiles where id='${ids.customer}'`);assert.equal(p.rows[0].account_status,'suspended');assert.ok(p.rows[0].archived_at)});
test('provisioning cannot be invoked by browser users; removed office manager cannot provision through service',async()=>{await assert.rejects(as('authenticated',ids.stranger,`select public.provision_invited_user('${ids.stranger}','${ids.customer}',null,'standard','Name','')`),/permission denied/);await assert.rejects(as('service_role',ids.stranger,`select public.provision_invited_user('${ids.customer}','${ids.customer}',null,'standard','Name','')`),/Office access denied/)});

test('saved sold homes remain readable only to the saver while approved',async()=>{
 const id='10000000-0000-0000-0000-000000000099';
 await as('authenticated',ids.admin,'select 1');
 const saver='00000000-0000-0000-0000-000000000099';
 await owner(`insert into auth.users(id,email) values('${saver}','saver@example.com')`);
 await owner(`insert into public.listings(id,agent_user_id,title,description,city,district,purpose,property_type,price,currency,area_sqm,approval_status,image_urls) values('${id}','${ids.agent}','Saved home','A sufficiently detailed property description','دمشق','المالكي','sale','house',100,'USD',140,'approved',array['https://example.com/home.jpg'])`);
 await as('authenticated',saver,`insert into public.favorites(user_id,listing_id) values('${saver}','${id}')`);
 await owner(`update public.listings set availability_status='sold' where id='${id}'`);
 assert.equal((await as('authenticated',saver,`select id from public.listings where id='${id}'`)).rows.length,1);
 assert.equal((await as('anon',null,`select id from public.listings where id='${id}'`)).rows.length,0);
 await as('authenticated',ids.admin,`update public.listings set approval_status='suspended' where id='${id}'`);
 assert.equal((await as('authenticated',saver,`select id from public.listings where id='${id}'`)).rows.length,0);
});

test('office manager can review own office listings but not unrelated properties',async()=>{
 const manager='00000000-0000-0000-0000-000000000088', office='30000000-0000-0000-0000-000000000088', home='10000000-0000-0000-0000-000000000088';
 await as('authenticated',ids.admin,'select 1');
 await db.exec('reset role');
 await db.exec(`insert into auth.users(id,email) values('${manager}','review-manager@example.com'); insert into public.offices(id,name) values('${office}','Review office'); insert into public.office_members(office_id,user_id,office_role) values('${office}','${manager}','manager'),('${office}','${ids.agent}','agent'); insert into public.listings(id,agent_user_id,office_id,title,description,city,district,purpose,property_type,price,currency,area_sqm,image_urls) values('${home}','${ids.agent}','${office}','Review home','A sufficiently detailed property description','دمشق','المالكي','sale','house',100,'USD',140,array['https://example.com/home.jpg'])`);
 await as('authenticated',manager,`select public.review_listing('${home}','approved','')`);
 assert.equal((await as('authenticated',manager,`select approval_status from public.listings where id='${home}'`)).rows[0].approval_status,'approved');
 assert.equal((await as('authenticated',manager,`select id from public.listing_reviews where listing_id='${home}'`)).rows.length,1);
 await assert.rejects(as('authenticated',manager,`select public.review_listing('10000000-0000-0000-0000-000000000099','approved','')`),/Admin role/);
 await assert.rejects(as('authenticated',manager,`select public.review_listing('${home}','rejected','')`),/reason required/);
});
test('office image uploads are administrator-only and cannot be removed while linked',async()=>{
 const id='38000000-0000-0000-0000-000000000001';
 const upload="insert into storage.objects(bucket_id,name) values('office-images','"+id+"/logo')";
 await assert.rejects(as('authenticated',ids.customer,upload));
 await as('authenticated',ids.admin,upload);
 await as('authenticated',ids.admin,"insert into public.offices(id,name,image_path) values('"+id+"','Image test','"+id+"/logo')");
 assert.equal((await as('authenticated',ids.customer,"select name from storage.objects where bucket_id='office-images'")).rows.length,0);
 assert.equal((await as('authenticated',ids.admin,"delete from storage.objects where bucket_id='office-images' returning name")).rows.length,0);
 assert.equal((await as('authenticated',ids.admin,"select name from storage.objects where bucket_id='office-images'")).rows.length,1);
 const replacement=id+'/logo-'+crypto.randomUUID();
 const replaceUpload=upload.replace(id+'/logo',replacement);
 await assert.rejects(as('authenticated',ids.stranger,replaceUpload));
 await as('authenticated',ids.admin,replaceUpload);
 await as('authenticated',ids.admin,`update public.offices set image_path='${replacement}' where id='${id}'`);
 const removed=await as('authenticated',ids.admin,"delete from storage.objects where bucket_id='office-images' returning name");
 assert.deepEqual(removed.rows,[{name:id+'/logo'}]);
});

test('all seeded governorates are bilingual and new ones require both names',async()=>{
 const {rows}=await owner("select name,name_en from public.locations where location_type='governorate'");
 assert.equal(rows.length,14);
 assert.ok(rows.every(row=>row.name_en?.length>1));
 assert.equal(rows.find(row=>row.name==='دمشق').name_en,'Damascus');
 for(const sql of ["('مثال',null)","('مثال','دمشق')","('مثال','damascus')","('Example','Example')"]){
  await assert.rejects(as('authenticated',ids.admin,'insert into public.locations(name,name_en) values '+sql),/check constraint|unique constraint/);
 }
 await as('authenticated',ids.admin,"insert into public.locations(name,name_en) values ('مثال','Example')");
 const result=await as('anon',null,"select name_en from public.locations where name='مثال'");
 assert.equal(result.rows[0].name_en,'Example');
});

test('admins can rename linked locations and delete only unused ones',async()=>{
 const admin=sql=>as('authenticated',ids.admin,sql);
 const remove="delete from public.locations where name='تجربة' returning id";
 await admin("insert into public.locations(name,name_en) values ('تجربة','Trial')");
 assert.equal((await as('authenticated',ids.agent,remove)).rows.length,0);
 assert.equal((await admin(remove)).rows.length,1);
 await admin(`insert into public.listings(agent_user_id,title,description,city,district,purpose,property_type,price,currency,area_sqm,image_urls,approval_status)
 values('${ids.agent}','Location test','A sufficiently detailed property description','حماة','المركز','sale','house',100000,'USD',140,array['https://example.com/home.jpg'],'approved')`);
 await admin("update public.locations set name='حماة الجديدة',name_en='New Hama' where name='حماة'");
 const linked=await admin("select city,approval_status from public.listings where title='Location test'");
 assert.deepEqual(linked.rows,[{city:'حماة الجديدة',approval_status:'approved'}]);
 await assert.rejects(admin("delete from public.locations where name='حماة الجديدة'"),/foreign key/);
});

test('showcase ties new teams and follow-ups to the published homes without deleting history',async()=>{
 await db.exec("reset role; alter table auth.users add column banned_until timestamptz,add column created_at timestamptz,add column updated_at timestamptz");
 const source=await readFile(new URL('../lib/sample-homes.ts',import.meta.url),'utf8');
 const seed=await readFile(new URL('../supabase/scripts/showcase.sql',import.meta.url),'utf8');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[ids.admin]);
 for(const [,title,district] of source.matchAll(/title:'([^']+)',city:'[^']+',district:'([^']+)'/g)){
  await db.query(`insert into public.listings(agent_user_id,title,description,city,district,purpose,property_type,price,area_sqm,image_urls,approval_status)
  values($1,$2,'A sample home for a guided visit','دمشق',$3,'sale','house',100,150,array['photo'],'approved')`,[ids.agent,title+' · Demo',district]);
 }
 await db.exec(seed);
 assert.equal((await owner('select count(*)::int n from public.lead_notes join private.showcase_original_owners h on h.id=(select listing_id from public.leads where id=lead_id)')).rows[0].n,9);
 await assert.rejects(db.exec(seed),/Existing inquiries/);
 await db.exec('rollback');
});

test('only administrators can read a selected account email',async()=>{
 await db.exec('reset role');
 await db.exec(await readFile(new URL('../supabase/019_admin_user_email.sql',import.meta.url),'utf8'));
 const target=crypto.randomUUID();
 await db.query('insert into auth.users(id,email) values($1,$2)',[target,'selected@example.com']);
 const lookup=`select public.admin_user_email('${target}') as email`;
 assert.equal((await as('authenticated',ids.admin,lookup)).rows[0].email,'selected@example.com');
 assert.equal((await as('authenticated',ids.stranger,lookup)).rows[0].email,null);
 await assert.rejects(as('anon',null,lookup),/permission denied/);
});
