import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('push delivery is opt-in, filtered by device, single use and revoked on removal',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; create schema private; create schema net;
   create table public.profiles(id uuid primary key,account_status text default 'active');
   create table public.notifications(id uuid primary key default gen_random_uuid(), user_id uuid,lead_id uuid,event text,is_read boolean default false);
   create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub')::uuid$$;
   create function private.is_active() returns boolean language sql as $$select true$$;
   create function net.http_post(url text,body jsonb,timeout_milliseconds int) returns bigint language sql as $$select 1::bigint$$;
   insert into public.profiles(id) values(gen_random_uuid());
   select set_config('request.jwt.claim.sub',(select id::text from public.profiles),false);
  `);
  const migration=await readFile(new URL('../supabase/015_phone_alerts.sql',import.meta.url),'utf8');
  await db.exec(migration.replace('create extension if not exists pg_net with schema extensions;',''));
  const reg={endpoint:'https://web.push.apple.com/mock',keys:{auth:'a'.repeat(22),p256dh:'b'.repeat(87)}};
  const register=subscription=>db.query('select public.register_makan_push($1,true,array[3])',[JSON.stringify(subscription)]);
  const jobs=async()=> (await db.query('select ticket from private.makan_jobs')).rows;
  await assert.rejects(register({...reg,endpoint:'https://example.org/mock'}));
  await register(reg);
  await register(reg);
  const initial=await jobs();
  assert.equal(initial.length,1);
  const ticket=initial[0].ticket;
  await assert.rejects(db.query("select public.claim_phone_delivery($1,'wrong')",[ticket]));
  const claim=async()=> (await db.query("select public.claim_makan_push($1)->>'event' as event",[ticket])).rows[0].event;
  assert.equal(await claim(),'test');
  assert.equal(await claim(),null);
  await db.exec("insert into public.notifications(user_id,event) values(auth.uid(),'available'),(auth.uid(),'price_drop')");
  assert.equal((await jobs()).length,1);
  await db.query('select public.remove_makan_push($1)',[reg.endpoint]);
  assert.equal((await jobs()).length,0);
 }finally{await db.close()}
});

test('closed app shows localized alerts without personal details and opens the inbox',async()=>{
 const handlers={};let shown,opened;
 const self={addEventListener:(k,f)=>handlers[k]=f,registration:{showNotification:(title,options)=>shown=options},clients:{matchAll:async()=>[],openWindow:url=>opened=url}};
 vm.runInNewContext(await readFile(new URL('../public/makan-push.js',import.meta.url),'utf8'),{self});
 let work;
 const waitUntil=p=>work=p;
 handlers.push({waitUntil,data:{json:()=>({ar:true,event:'available',message:'private details'})}});
 await work;
 assert.equal(shown.body,'عقار محفوظ متاح من جديد');
 handlers.notificationclick({waitUntil,notification:{close(){}}});
 await work;
 assert.equal(opened,'/?inbox=1');
});

test('inquiry push names agent and property and routes cold and warm taps by notification ID',async()=>{
 const handlers={};let shown,opened,message,work;
 const windows=[];
 const self={location:{origin:'https://example.com'},addEventListener:(k,f)=>handlers[k]=f,
  registration:{showNotification:(title,options)=>shown={title,...options}},
  clients:{matchAll:async()=>windows,openWindow:url=>opened=url}};
 vm.runInNewContext(await readFile(new URL('../public/makan-push.js',import.meta.url),'utf8'),{self,URL});
 const waitUntil=p=>work=p;
 handlers.push({waitUntil,data:{json:()=>({id:'notice',event:{type:'accepted',agent:'Ali',property:'Garden flat'}})}});
 await work;
 assert.match(shown.title,/Inquiry accepted/);
 assert.equal(shown.body,'Ali · Garden flat');
 const tap=()=>handlers.notificationclick({waitUntil,notification:{tag:shown.tag,close(){}}});
 tap();await work;
 assert.equal(opened,'/?inbox=1&alert=notice');
 windows.push({url:'https://example.com/',focus:async()=>{},postMessage:m=>message=m});
 tap();await work;
 assert.equal(message.id,'notice');
 assert.equal(message.type,'makan-inbox');
});
