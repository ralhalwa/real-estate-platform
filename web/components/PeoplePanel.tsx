'use client';
import {WorkspaceAction} from './WorkspaceAction';
import {supabase} from '@/lib/supabase';
import {useEffect,useState} from 'react';
import {Archive,ArrowLeft,Building2,ChevronLeft,ChevronRight,Inbox,Landmark,Pencil,Plus,Search,ShieldCheck,UserRound,Users} from 'lucide-react';
import type {Person,Language,OfficeMember,Office,Listing,Lead} from '@/lib/model';

type Props={
 initialSearch:string;photoUrls?:Record<string,string>;people:Person[];memberships:OfficeMember[];
 roles:{user_id:string;role:string}[];offices:Office[];homes:Listing[];leads:Lead[];
 lang:Language;userId:string|null;busy:boolean;demo:boolean;
 onCreate:()=>void;onEdit:(person:Person,office?:string)=>void;onRemove:(person:Person)=>void;
 onRole:(id:string,role:string,enabled:boolean)=>void;onStatus:(person:Person)=>void;
};
function AccountEmail({id,ar}:{id:string;ar:boolean}){
 const [email,setEmail]=useState<string|null|undefined>();
 useEffect(()=>{
  let current=true;
  void supabase.rpc('admin_user_email',{target_id:id}).then(({data,error})=>{
   if(current)setEmail(error?null:data||'');
  });
  return ()=>{current=false};
 },[id]);
 return <div className="up-email"><small>{ar?'البريد الإلكتروني':'Email'}</small>
  <strong aria-live="polite">{email===undefined?'…':email===null?(ar?'تعذر تحميل البريد الإلكتروني':'Could not load email'):email?<bdi dir="ltr">{email}</bdi>:(ar?'غير مضاف':'Not provided')}</strong>
 </div>;
}
const size=8;
export default function PeoplePanel(p:Props){
 const {people,memberships,roles,offices,userId,busy}=p;
 const ar=p.lang==='ar',t=(a:string,b:string)=>ar?a:b;
 const [query,search]=useState(p.initialSearch),[status,filter]=useState('all');
 const [role,access]=useState('all'),[selected,select]=useState(''),[page,go]=useState(1);
 const agent=t('وكيل','Agent'),admin=t('مدير المنصة','Admin'),standard=t('عادي','Standard');
 const active=t('نشط','Active'),suspended=t('موقوف','Suspended'),permissions=t('الصلاحيات','Permissions');
 const positions:Record<string,string>={manager:t('مدير المكتب','Office manager'),agent:t('وكيل المكتب','Office agent'),staff:t('موظف مكتب','Office staff')};
 const ids=new Set(people.map(u=>u.id));
 const admins=new Set(roles.filter(r=>ids.has(r.user_id)&&r.role==='admin').map(r=>r.user_id));
 const agents=new Set(roles.filter(r=>ids.has(r.user_id)&&r.role==='agent').map(r=>r.user_id));
 const names=new Map(offices.map(o=>[o.id,o.name]));
 const links=new Map<string,OfficeMember[]>();
 for(const m of memberships){
  const group=links.get(m.user_id)||[];
  group.push(m);links.set(m.user_id,group)
 }
 const name=(u:Person)=>u.full_name||t('مستخدم جديد','New user');
 const date=(u:Person)=>new Date(u.created_at).toLocaleDateString(ar?'ar':'en-GB',{dateStyle:'medium'});
 const badge=(s:string)=><span className={'ap-tag '+(s==='active'?'approved':'suspended')}>{s==='active'?active:suspended}</span>;
 const avatar=(u:Person)=><span className="ao-avatar">{p.photoUrls?.[u.id]?<img src={p.photoUrls[u.id]} alt=""/>:name(u).trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span>;
 const labels=(id:string)=>[admins.has(id)&&admin,agents.has(id)&&agent].filter(Boolean).join(' · ')||standard;
 const person=people.find(u=>u.id===selected);
 function visit(id:string){select(id);window.scrollTo({top:0,behavior:'instant'})}
 if(person){
  const self=person.id===userId,enabled=person.account_status==='active';
  const officesForUser=links.get(person.id)||[];
  const toggle=(key:string,checked:boolean,title:string,description:string)=><label className="up-switch">
   <span><strong>{title}</strong><small>{description}</small></span>
   <input type="checkbox" role="switch" aria-label={title} checked={checked} disabled={busy||(self&&key==='admin')} onChange={e=>p.onRole(person.id,key,e.target.checked)}/>
  </label>;
  return <div className="pd up">
   <button className="pd-back" onClick={()=>visit('')}><ArrowLeft size={17}/>{t('العودة إلى المستخدمين','Back to users')}</button>
   <div className="pd-heading"><div className="up-person">{avatar(person)}<div><div className="pd-name"><h1 dir="auto">{name(person)}</h1>{badge(person.account_status)}</div>
   <p>{self?t('حسابك','Your account'):t('تفاصيل المستخدم','User details')} · {labels(person.id)}</p></div></div>
   <button className="pd-button" disabled={busy} onClick={()=>p.onEdit(person)}><Pencil size={16}/>{t('تعديل المستخدم','Edit user')}</button></div>
   <div className="pd-layout"><div>
    <div className="pd-card"><h2><UserRound size={18}/>{t('معلومات الحساب','Account information')}</h2>
    {!p.demo&&userId&&admins.has(userId)&&<AccountEmail key={person.id} id={person.id} ar={ar}/>}
    <div className="up-facts"><div><small>{t('الهاتف','Phone')}</small><strong><bdi>{person.phone||t('غير مضاف','Not provided')}</bdi></strong></div>
    <div><small>{t('تاريخ التسجيل','Joined')}</small><strong>{date(person)}</strong></div>
    <div><small><Building2 size={15}/>{t('العقارات المسندة','Assigned properties')}</small><strong>{p.homes.filter(h=>h.agent_user_id===person.id).length}</strong></div>
    <div><small><Inbox size={15}/>{t('الاستفسارات المسندة','Assigned inquiries')}</small><strong>{p.leads.filter(l=>l.assigned_agent_user_id===person.id).length}</strong></div></div></div>
    <div className="pd-card"><h2><Landmark size={18}/>{t('عضويات المكاتب','Office memberships')}</h2>
    {officesForUser.map(m=><div className="up-membership" key={m.office_id}>
     <div><strong dir="auto">{names.get(m.office_id)||t('مكتب غير متاح','Office unavailable')}</strong><small>{positions[m.office_role]||m.office_role}</small></div>
     {badge(m.membership_status)}
     <button className="pd-button" disabled={busy||!names.has(m.office_id)} aria-label={t('تعديل العضوية ','Edit membership ')+names.get(m.office_id)} onClick={()=>p.onEdit(person,m.office_id)}><Pencil size={15}/></button>
    </div>)}
    {!officesForUser.length&&<p className="pd-desc">{t('لا توجد عضويات مكاتب','No office memberships.')}</p>}
    {offices.some(o=>!officesForUser.some(m=>m.office_id===o.id))&&<button className="pd-button up-link" disabled={busy} onClick={()=>p.onEdit(person,'')}><Plus size={15}/>{t('إضافة عضوية','Add membership')}</button>}</div>
   </div><div>
    <div className="pd-card"><h2><ShieldCheck size={19}/>{permissions}</h2>
    {toggle('agent',agents.has(person.id),t('صلاحية الوكيل','Agent access'),t('إرسال العقارات وإدارة الاستفسارات المسندة.','Submit properties and manage assigned inquiries.'))}
    {toggle('admin',admins.has(person.id),t('صلاحية الإدارة','Administrator access'),t('إدارة المنصة والمستخدمين والموافقات.','Manage the platform, users and approvals.'))}
    {p.demo&&<p className="up-preview">{t('معاينة فقط. لن تتغير الصلاحيات الفعلية.','Preview only. Live permissions stay unchanged.')}</p>}</div>
    <div className="pd-card pd-review"><h2>{t('إدارة الحساب','Account management')}</h2>
    <p className="pd-desc">{self?t('لا يمكنك إيقاف حسابك أو أرشفته أو إزالة صلاحية الإدارة عنه.','You cannot suspend or archive your own account or remove your administrator access.'):enabled?t('يمنع الإيقاف الوصول إلى مساحة العمل.','Suspension blocks access to the workspace.'):t('يعيد التفعيل الوصول حسب الصلاحيات الحالية.','Reactivation restores access according to existing permissions.')}</p>
    <button className={'pd-button '+(enabled?'':'pd-primary')} disabled={busy||self} onClick={()=>p.onStatus(person)}>{enabled?t('إيقاف الحساب','Suspend account'):t('تفعيل الحساب','Reactivate account')}</button>
    <button className="pd-button pd-danger" disabled={busy||self} onClick={()=>p.onRemove(person)}><Archive size={16}/>{t('أرشفة الحساب','Archive account')}</button></div>
   </div></div>
  </div>
 }
 const q=query.trim().toLowerCase();
 const rows=people.filter(u=>(status==='all'||u.account_status===status)&&
  (role==='all'||(role==='admin'?admins.has(u.id):role==='agent'?agents.has(u.id):!admins.has(u.id)&&!agents.has(u.id)))&&
  [u.full_name,u.phone,...(links.get(u.id)||[]).map(m=>names.get(m.office_id))].join(' ').toLowerCase().includes(q));
 const pages=Math.ceil(rows.length/size),current=Math.min(page,pages||1),start=(current-1)*size;
 const hint=t('ابحث بالاسم أو الهاتف أو المكتب','Search by name, phone or office');
 const tabs=[['all',t('الكل','All')],['active',active],['suspended',suspended]];
 function jump(n:number){go(n);window.scrollTo({top:0,behavior:'instant'})}
 return <div className="up">
 <div className="ao-heading"><div><h1>{t('المستخدمون','Users')}</h1><p>{people.length}{t(' حسابات',people.length===1?' account':' accounts')} · {agents.size}{t(' وكلاء',agents.size===1?' agent':' agents')} · {admins.size}{t(' مدراء',admins.size===1?' admin':' admins')}</p></div>
 <WorkspaceAction onClick={p.onCreate}>{t('إضافة مستخدم','New user')}</WorkspaceAction></div>
 <div className="ap">
 <div className="ap-bar"><div className="ap-tabs">{tabs.map(([key,title])=><button key={key} aria-pressed={status===key} onClick={()=>{filter(key);go(1)}}>{title}<b>{key==='all'?people.length:people.filter(u=>u.account_status===key).length}</b></button>)}</div></div>
 <div className="ap-tools"><label><Search size={17}/><input type="search" value={query} onChange={e=>{search(e.target.value);go(1)}} placeholder={hint} aria-label={hint}/></label>
 <select aria-label={permissions} value={role} onChange={e=>{access(e.target.value);go(1)}}><option value="all">{t('كل الصلاحيات','All permissions')}</option><option value="admin">{admin}</option><option value="agent">{agent}</option><option value="standard">{standard}</option></select></div>
 <div className="up-row up-head"><span>{t('المستخدم','User')}</span><span>{permissions}</span><span>{t('المكتب','Office')}</span><span>{t('تاريخ التسجيل','Joined')}</span><span>{t('الحالة','Status')}</span></div>
 {rows.slice(start,start+size).map(u=>{
  const memberships=links.get(u.id)?.filter(m=>m.membership_status==='active')||[];
  const first=memberships[0];
  return <button className="up-row" key={u.id} onClick={()=>visit(u.id)}>
   <span className="up-person">{avatar(u)}<span><strong dir="auto">{name(u)}{u.id===userId&&t(' (أنت)',' (You)')}</strong><small>{u.phone?<bdi>{u.phone}</bdi>:t('لا يوجد هاتف','No phone added')}</small></span></span>
   <span className="up-access">{admins.has(u.id)&&<ShieldCheck size={16}/>}{labels(u.id)}</span>
   <span className="up-office"><strong>{first?names.get(first.office_id)||'—':t('مستقل','Independent')}</strong>{first&&<small>{positions[first.office_role]}{memberships.length>1?' +'+(memberships.length-1):''}</small>}</span>
   <time>{date(u)}</time>{badge(u.account_status)}<ChevronRight size={16}/>
  </button>
 })}
 {!rows.length?<div className="ap-empty"><Users/>{t('لا توجد نتائج','No matching users')}<button onClick={()=>{filter('all');access('all');search('');go(1)}}>{t('مسح الفلاتر','Clear filters')}</button></div>:
 <div className="ap-foot"><small>{t('عرض ','Showing ')}{start+1}–{Math.min(start+size,rows.length)}{t(' من ',' of ')}{rows.length}</small>
 <button disabled={current===1} aria-label={t('السابق','Previous')} onClick={()=>jump(current-1)}><ChevronLeft size={16}/></button>
 {Array.from({length:Math.min(5,pages)},(_,i)=>Math.max(1,Math.min(current-2,pages-4))+i).map(n=><button key={n} aria-current={current===n?'page':undefined} onClick={()=>jump(n)}>{n}</button>)}
 <button disabled={current===pages} aria-label={t('التالي','Next')} onClick={()=>jump(current+1)}><ChevronRight size={16}/></button></div>}
 </div></div>
}
