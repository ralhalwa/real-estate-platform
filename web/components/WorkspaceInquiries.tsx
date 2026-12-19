'use client';
import {useLocationNames} from './LocationNames';
import {WorkspaceAction} from './WorkspaceAction';
import {useRef,useState} from 'react';
import {ArrowLeft,ArrowDownUp,Building2,Check,ChevronLeft,ChevronRight,Clock3,Download,Inbox,LockKeyhole,Mail,MessageSquare,Phone,Search,X} from 'lucide-react';
import type {Lead,Listing,Person} from '@/lib/model';

type Props={
 ar:boolean;sent:boolean;received:Lead[];outgoing:Lead[];homes:Listing[];people:Person[];
 photos:Record<string,string>;image:(url:string)=>string;statuses:string[];label:(s:string)=>string;
 change:(tab:'sent'|'received')=>void;open:(l:Lead)=>void;back:()=>void;property:(l:Listing)=>void;
 lead:Lead|null;editable:boolean;busy:boolean;options:Person[];notesState:string;notes:{id:string;note:string;created_at:string}[];
 download:(rows:Lead[])=>void;assign:(id:string)=>Promise<void>;save:(status:string,note:string)=>Promise<void>;
};
const limit=7;
function avatar(l:Lead,p:Props){
 const src=p.photos[l.customer_user_id];
 return <span className="ao-avatar">{src?<img alt="" src={src}/>:l.customer_name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>
}
function tag(p:Props,s:string){return <span className={'ap-tag '+s}>{p.label(s)}</span>}
function when(ar:boolean,s:string){return new Date(s).toLocaleString(ar?'ar':'en-GB',{dateStyle:'medium',timeStyle:'short'})}
export default function WorkspaceInquiries(p:Props){
 const names=useLocationNames();
 const {ar,sent,lead}=p,t=(a:string,b:string)=>ar?a:b;
 const [query,search]=useState(''),[status,filter]=useState(''),[order,sort]=useState('new'),[page,go]=useState(1);
 const top=useRef<HTMLDivElement>(null),csv=useRef<HTMLDialogElement>(null);
 const homes=new Map(p.homes.map(h=>[h.id,h])),people=new Map(p.people.map(u=>[u.id,u.full_name]));
 if(lead)return <Detail key={lead.id} p={p} l={lead} h={homes.get(lead.listing_id)} agent={people.get(lead.assigned_agent_user_id)}/>;
 const all=sent?p.outgoing:p.received;
 const q=query.trim().toLowerCase();
 const rows=all.filter(l=>(!status||l.status===status)&&(!q||[l.customer_name,l.customer_phone,l.message,homes.get(l.listing_id)?.title,people.get(l.assigned_agent_user_id)].join(' ').toLowerCase().includes(q)))
 .sort((a,b)=>(Date.parse(b.created_at)-Date.parse(a.created_at))*(order==='new'?1:-1));
 const pages=Math.ceil(rows.length/limit),current=Math.min(page,pages||1),start=(current-1)*limit;
 const reset=()=>{search('');filter('');go(1)};
 const jump=(n:number)=>{go(n);top.current?.scrollIntoView({block:'start'})};
 const title=t('الاستفسارات','Inquiries'),download=t('تصدير CSV','Export CSV'),placeholder=t('ابحث بالاسم أو العقار أو الرسالة','Search by name, property or message');
 return <div className="iq" ref={top}>
 <div className="ao-heading"><div><h1>{title}</h1><p>{t('الواردة: ','Received ')}{p.received.length} · {p.received.filter(l=>l.status==='new').length}{t(' جديدة',' new')}</p></div>
 {!sent&&<WorkspaceAction icon={Download} disabled={!rows.length} onClick={()=>csv.current?.showModal()}>{download}</WorkspaceAction>}</div>
 <div className="ap"><div className="ap-bar"><div className="ap-tabs">
 <button aria-pressed={!sent} onClick={()=>{reset();p.change('received')}}><Inbox size={17}/>{t('الواردة','Received')}<b>{p.received.length}</b></button>
 <button aria-pressed={sent} onClick={()=>{reset();p.change('sent')}}><Mail size={17}/>{t('المرسلة','Sent')}<b>{p.outgoing.length}</b></button></div></div>
 <div className="ap-tools"><label><Search size={17}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={e=>{go(1);search(e.target.value)}}/></label>
 <select aria-label={t('الحالة','Status')} value={status} onChange={e=>{go(1);filter(e.target.value)}}><option value="">{t('كل الحالات','All statuses')}</option>{p.statuses.map(s=><option key={s} value={s}>{p.label(s)}</option>)}</select>
 <label><ArrowDownUp size={16}/><select aria-label={t('الترتيب','Sort')} value={order} onChange={e=>{go(1);sort(e.target.value)}}><option value="new">{t('الأحدث','Newest first')}</option><option value="old">{t('الأقدم','Oldest first')}</option></select></label></div>
 <div className="iq-row iq-head"><span>{sent?t('الرسالة','Message'):t('العميل','Customer')}</span><span>{t('العقار','Property')}</span><span>{t('المسؤول','Assigned to')}</span><span>{t('الحالة','Status')}</span><span>{sent?t('أُرسل','Sent'):t('تاريخ الاستلام','Received')}</span></div>
 {rows.slice(start,start+limit).map(l=>{
 const h=homes.get(l.listing_id),src=p.image(h?.image_urls[0]||'');
 return <button key={l.id} className="iq-row" onClick={()=>p.open(l)}>
 <span className="iq-person">{!sent&&avatar(l,p)}<span><strong dir="auto">{sent?l.message:l.customer_name}</strong>{!sent&&<small dir="auto">{l.message}</small>}</span></span>
 <span className="iq-home">{src?<img src={src} alt=""/>:<Building2/>}<span><strong dir="auto">{h?.title||t('العقار غير متاح','Property unavailable')}</strong><small>{h&&names.label(h.city)}</small></span></span>
 <span className="iq-owner" dir="auto">{people.get(l.assigned_agent_user_id)||'—'}</span>
 {tag(p,l.status)}<time>{when(ar,l.created_at)}</time><ChevronRight size={16}/></button>})}
 {!rows.length?<div className="ap-empty"><Inbox/>{t('لا توجد استفسارات','No inquiries found')}{(query||status)&&<button onClick={reset}>{t('مسح الفلاتر','Clear filters')}</button>}</div>:
 <div className="ap-foot"><small>{t('عرض ','Showing ')}{start+1}–{Math.min(start+limit,rows.length)}{t(' من ',' of ')}{rows.length}</small>
 <button disabled={current===1} aria-label={t('السابق','Previous')} onClick={()=>jump(current-1)}><ChevronLeft size={16}/></button>
 {Array.from({length:Math.min(5,pages)},(_,i)=>Math.max(1,Math.min(current-2,pages-4))+i).map(n=><button key={n} aria-current={n===current?'page':undefined} onClick={()=>jump(n)}>{n}</button>)}
 <button disabled={current===pages} aria-label={t('التالي','Next')} onClick={()=>jump(current+1)}><ChevronRight size={16}/></button></div>}
 </div>
 <div className="pd"><dialog ref={csv} className="pd-confirm" aria-label={download} onClick={e=>{if(e.target===csv.current)csv.current.close()}}><div><h2 className="pd-line">{download}<button aria-label={t('إغلاق','Close')} onClick={()=>csv.current?.close()}><X/></button></h2><p>{t('عدد الاستفسارات المطابقة: ','Matching inquiries: ')}{rows.length}. {t('يتضمن الملف أسماء العملاء وأرقام هواتفهم.','The file includes customer names and phone numbers.')}</p>
 <div className="pd-line"><button className="pd-button" onClick={()=>csv.current?.close()}>{t('إلغاء','Cancel')}</button><button className="pd-button pd-primary" onClick={()=>{csv.current?.close();p.download(rows)}}>{t('تنزيل','Download')}</button></div></div></dialog></div></div>
}

function Detail({p,l,h,agent}:{p:Props;l:Lead;h?:Listing;agent?:string}){
 const names=useLocationNames();
 const {ar,busy,editable}=p,t=(a:string,b:string)=>ar?a:b;
 const [status,setStatus]=useState(l.status),[note,write]=useState(''),[assignee,select]=useState(''),[error,fail]=useState('');
 const popup=useRef<HTMLDialogElement>(null);
 const src=p.image(h?.image_urls[0]||''),change=status!==l.status;
 const save=t('حفظ المتابعة','Save follow-up'),assign=t('إعادة الإسناد','Reassign inquiry');
 const current=agent||t('عضو الفريق المسؤول','Assigned team member');
 function ask(id=''){select(id);fail('');popup.current?.showModal()}
 async function apply(){
  try{
   if(assignee)await p.assign(assignee);
   else{await p.save(status,note.trim());write('')}
   popup.current?.close()
  }catch(e){fail((e as Error).message)}
 }
 return <div className="pd iq-detail">
 <button className="pd-back" onClick={p.back}><ArrowLeft size={17}/>{t('العودة إلى الاستفسارات','Back to inquiries')}</button>
 <div className="pd-heading"><div><div className="pd-name"><h1>{t('تفاصيل الاستفسار','Inquiry details')}</h1>{tag(p,l.status)}</div><p><Clock3 size={16}/>{when(ar,l.created_at)}</p></div></div>
 <div className="pd-layout"><div>
 <div className="pd-card"><div className="iq-person">{avatar(l,p)}<div><h2 dir="auto">{l.customer_name}</h2>
 {l.customer_phone?<a href={'tel:'+l.customer_phone.replace(/[^+\d]/g,'')}><Phone size={14}/><bdi dir="ltr">{l.customer_phone}</bdi></a>:<small>{t('لم يُقدّم رقم هاتف','No phone number provided')}</small>}</div></div>
 <div className="iq-message"><MessageSquare size={18}/><p dir="auto">{l.message}</p></div></div>
 {h?<div className="pd-card iq-property">{src&&<button onClick={()=>p.property(h)}><img src={src} alt={h.title}/></button>}<div><h2 dir="auto">{h.title}</h2><p>{[h.district,names.label(h.city)].filter(Boolean).join(ar?'، ':', ')}</p>
 <strong>{h.price.toLocaleString('en-US')} {h.currency} · {h.purpose==='sale'?t('للبيع','For sale'):h.rent_period==='year'?t('سنوياً','Per year'):t('شهرياً','Per month')}</strong>
 <button className="pd-button" onClick={()=>p.property(h)}>{t('عرض العقار','View property')}<ChevronRight size={16}/></button></div></div>:<div className="pd-card">{t('العقار غير متاح','Property unavailable')}</div>}
 </div><div>
 <div className="pd-card pd-review"><h2>{editable?t('المتابعة','Follow-up'):t('متابعة الاستفسار','Inquiry progress')}</h2>
 {p.options.length?<label>{t('المسؤول','Assigned to')}<select value={l.assigned_agent_user_id} disabled={busy} onChange={e=>ask(e.target.value)}>
 {!p.options.some(u=>u.id===l.assigned_agent_user_id)&&<option value={l.assigned_agent_user_id}>{current}</option>}
 {p.options.map(u=><option key={u.id} value={u.id}>{u.full_name||u.id}</option>)}</select></label>:<p className="pd-desc">{t('المسؤول','Assigned to')} · {current}</p>}
 {editable&&<><label>{t('حالة الاستفسار','Inquiry status')}<select disabled={busy} value={status} onChange={e=>setStatus(e.target.value)}>{p.statuses.map(s=><option key={s} value={s}>{p.label(s)}</option>)}</select></label>
 <label>{t('ملاحظة داخلية','Internal note')}<textarea value={note} disabled={busy} onChange={e=>write(e.target.value)} maxLength={3000} rows={4} placeholder={t('لن تظهر للعميل','Not visible to the customer')}/></label>
 <button className="pd-button pd-primary" disabled={busy||(!change&&!note.trim())} onClick={()=>ask()}><Check size={17}/>{save}</button></>}</div>
 {editable&&<div className="pd-card"><h2><LockKeyhole size={17}/>{t('الملاحظات الداخلية','Internal notes')}</h2>
 {p.notesState?<p className="pd-desc" role="status">{p.notesState==='loading'?t('جارٍ تحميل الملاحظات…','Loading notes…'):t('تعذّر تحميل الملاحظات','Could not load notes.')}</p>:p.notes.length?p.notes.map(n=><div className="pd-event" key={n.id}><small>{when(ar,n.created_at)}</small><p dir="auto">{n.note}</p></div>):<p className="pd-desc">{t('لا توجد ملاحظات بعد','No internal notes yet.')}</p>}</div>}
 </div></div>
 <dialog className="pd-confirm" ref={popup} aria-label={assignee?assign:save} onCancel={e=>{if(busy)e.preventDefault()}} onClick={e=>{if(!busy&&e.target===popup.current)popup.current.close()}}>
 <div><h2 className="pd-line">{assignee?assign:save}<button disabled={busy} aria-label={t('إغلاق','Close')} onClick={()=>popup.current?.close()}><X/></button></h2>
 <strong dir="auto">{l.customer_name}</strong><p>{assignee?t('إسناد الاستفسار إلى ','Assign this inquiry to ')+p.options.find(u=>u.id===assignee)?.full_name+'?':change?t('تغيير الحالة من '+p.label(l.status)+' إلى '+p.label(status)+'؟','Change status from '+p.label(l.status)+' to '+p.label(status)+'?'):t('إضافة ملاحظة داخلية؟','Add an internal note?')}</p>
 {!assignee&&note.trim()&&<blockquote dir="auto">{note}</blockquote>}{error&&<p role="alert">{error}</p>}
 <div className="pd-line"><button className="pd-button" disabled={busy} onClick={()=>popup.current?.close()}>{t('إلغاء','Cancel')}</button>
 <button className="pd-button pd-primary" disabled={busy} onClick={apply}>{busy?t('جارٍ الحفظ…','Saving…'):t('تأكيد','Confirm')}</button></div></div></dialog>
 </div>
}
