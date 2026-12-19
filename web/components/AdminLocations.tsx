'use client';
import {WorkspaceAction} from './WorkspaceAction';
import {useRef,useState} from 'react';
import {ArrowDownUp,Check,ChevronLeft,ChevronRight,MapPin,Pencil,Trash2,Search,X} from 'lucide-react';
import {areaKey,englishName,validNames,type Area} from '@/lib/governorates';
import type {Listing} from '@/lib/model';

type Props={ar:boolean;areas:Area[];homes:Listing[];busy:boolean;
 remove:(area:Area)=>Promise<void>;
 save:(name:string,english:string,enabled:boolean,area?:Area)=>Promise<void>};
const pageSize=8;
export default function AdminLocations({ar,areas,homes,busy,save,remove}:Props){
 const t=(a:string,b:string)=>ar?a:b;
 const [q,search]=useState(''),[tab,filter]=useState('all'),[order,sort]=useState('count'),[page,go]=useState(1);
 const [mode,setMode]=useState<'add'|'edit'|'delete'|'change'|'details'>('add'),[selected,pick]=useState<Area>();
 const [english,setEnglish]=useState('');
 const [name,write]=useState(''),[enabled,setEnabled]=useState(true),[error,fail]=useState('');
 const modal=useRef<HTMLDialogElement>(null);
 const en=(a:Area)=>a.name_en||englishName(a.name);
 const display=(a:Area)=>ar?a.name:en(a);
 const kind=(a:Area)=>a.location_type==='city'?t('مدينة','City'):a.location_type==='district'?t('حي','District'):t('محافظة','Governorate');
 const on=t('مفعّل','Enabled'),off=t('معطّل','Disabled'),all=t('الكل','All');
 const title=t('المواقع','Locations'),add=t('إضافة محافظة','Add governorate'),availability=t('الإتاحة','Availability');
 const hint=t('البحث باسم الموقع','Search locations');
 const counts=new Map<string,{total:number;published:number;available:number;pending:number}>();
 for(const h of homes){
  const key=areaKey(h.city),value=counts.get(key)||{total:0,published:0,available:0,pending:0};
  value.total++;
  if(h.approval_status==='approved'){
   value.published++;
   if(h.availability_status==='available')value.available++;
  }
  if(h.approval_status==='pending')value.pending++;
  counts.set(key,value)
 }
 function stats(a:Area){return counts.get(areaKey(a.name))||{total:0,published:0,available:0,pending:0}}
 const enabledCount=areas.filter(a=>a.enabled).length;
 const rows=areas.filter(a=>(tab==='all'||a.enabled===(tab==='on'))&&[a.name,en(a)].some(v=>v.toLowerCase().includes(q.trim().toLowerCase())))
 .sort((a,b)=>(order==='count'?stats(b).total-stats(a).total:0)||display(a).localeCompare(display(b),ar?'ar':'en'));
 const pages=Math.ceil(rows.length/pageSize),current=Math.min(page,pages||1),start=(current-1)*pageSize;
 function reset(){search('');filter('all');go(1)}
 function jump(n:number){go(n);window.scrollTo({top:0,behavior:'instant'})}
 function show(next:typeof mode,a?:Area){
  pick(a);setMode(next);write(a?.name||'');setEnglish(a?en(a):'');setEnabled(a?next==='change'?!a.enabled:a.enabled:true);fail('');
  if(!modal.current?.open)modal.current?.showModal()
 }
 function close(){if(!busy)modal.current?.close()}
 const editing=mode==='edit'||mode==='add';
 const linked=selected&&(stats(selected).total>0||areas.some(a=>a.parent_id===selected.id));
 const edit=t('تعديل الموقع','Edit location'),del=t('حذف الموقع','Delete location');
 async function submit(){
  if(busy)return;
  if(mode==='delete'){
   if(!selected||linked)return;
   try{await remove(selected);modal.current?.close()}catch(e){fail((e as Error).message)}
   return;
  }
  const value=name.trim().replace(/\s+/g,' ');
  const translated=english.trim().replace(/\s+/g,' ');
  if(editing){
   if(!validNames(value,translated)){fail(t('أدخل اسم المحافظة بالعربية والإنجليزية.','Enter the governorate name in Arabic and English.'));return}
   if(areas.some(a=>a.id!==selected?.id&&(areaKey(a.name)===areaKey(value)||areaKey(en(a))===areaKey(translated)))){fail(t('هذا الموقع موجود بالفعل.','This location already exists.'));return}
  }
  try{
   await save(value,translated,enabled,selected);
   if(editing){reset();search(value)}
   modal.current?.close()
  }catch(e){fail((e as Error).message)}
 }
 const action=enabled?t('تفعيل الموقع','Enable location'):t('تعطيل الموقع','Disable location');
 const properties=t('العقارات','Properties'),published=t('منشور','Published'),pending=t('قيد المراجعة','Pending');
 const caption=mode==='edit'?edit:mode==='delete'?del:mode==='add'?add:mode==='details'?t('تفاصيل الموقع','Location details'):action;
 return <div className="lc">
 <div className="ao-heading"><div><h1>{title}</h1><p>{areas.filter(a=>!a.location_type||a.location_type==='governorate').length}{t(' محافظة',' governorates')} · {enabledCount}{t(' مواقع مفعّلة',' enabled locations')}</p></div>
 <WorkspaceAction onClick={()=>show('add')}>{add}</WorkspaceAction></div>
 <div className="ap">
 <div className="ap-bar"><div className="ap-tabs">{([['all',all,areas.length],['on',on,enabledCount],['off',off,areas.length-enabledCount]] as const).map(([id,text,count])=>
 <button key={id} aria-pressed={tab===id} onClick={()=>{filter(id);go(1)}}>{text}<b>{count}</b></button>)}</div></div>
 <div className="ap-tools"><label><Search size={17}/><input type="search" aria-label={hint} placeholder={hint} value={q} onChange={e=>{go(1);search(e.target.value)}}/></label>
 <label><ArrowDownUp size={16}/><select aria-label={t('ترتيب','Sort')} value={order} onChange={e=>{go(1);sort(e.target.value)}}><option value="count">{t('الأكثر عقارات','Most properties')}</option><option value="name">{t('الاسم','Name A–Z')}</option></select></label></div>
 <div className="lc-row lc-head"><span>{t('الموقع','Location')}</span><span>{properties}</span><span>{published}</span><span>{pending}</span><span>{availability}</span></div>
 {rows.slice(start,start+pageSize).map(a=>{
 const data=stats(a);
 return <div className="lc-row" key={a.id}>
 <button className="lc-name" onClick={()=>show('details',a)}><span className="ao-avatar"><MapPin size={19}/></span><span><strong dir="auto">{display(a)}</strong><small>{kind(a)}{en(a)!==a.name&&' · '+(ar?en(a):a.name)}</small></span></button>
 <span>{data.total}<small>{properties}</small></span><span>{data.published}<small>{published}</small></span><span>{data.pending}<small>{pending}</small></span>
 <label className="up-switch"><input type="checkbox" role="switch" aria-label={availability+' · '+display(a)} checked={a.enabled} disabled={busy} onChange={()=>show('change',a)}/>{a.enabled?on:off}</label>
 <button className="lc-more" aria-label={t('تفاصيل ','Details for ')+display(a)} onClick={()=>show('details',a)}><ChevronRight size={18}/></button>
 </div>})}
 {!rows.length?<div className="ap-empty"><MapPin/>{t('لا توجد مواقع مطابقة','No matching locations')}{(q||tab!=='all')&&<button onClick={reset}>{t('مسح الفلاتر','Clear filters')}</button>}</div>:
 <div className="ap-foot"><small>{t('عرض ','Showing ')}{start+1}–{Math.min(start+pageSize,rows.length)}{t(' من ',' of ')}{rows.length}</small>
 <button disabled={current===1} aria-label={t('السابق','Previous')} onClick={()=>jump(current-1)}><ChevronLeft size={16}/></button>
 {Array.from({length:Math.min(5,pages)},(_,i)=>Math.max(1,Math.min(current-2,pages-4))+i).map(n=><button key={n} aria-current={current===n?'page':undefined} onClick={()=>jump(n)}>{n}</button>)}
 <button disabled={current===pages} aria-label={t('التالي','Next')} onClick={()=>jump(current+1)}><ChevronRight size={16}/></button></div>}
 </div>
 <div className="pd"><dialog className="pd-confirm" ref={modal} aria-label={caption} onCancel={e=>{if(busy)e.preventDefault()}} onClick={e=>{if(e.target===modal.current)close()}}>
 <form onSubmit={e=>{e.preventDefault();if(mode==='details')show('change',selected);else void submit()}}>
 <h2 className="pd-line">{caption}<button type="button" disabled={busy} aria-label={t('إغلاق','Close')} onClick={close}><X/></button></h2>
 {editing||!selected?<><label className="lc-field">{t('اسم المحافظة بالعربية','Governorate name in Arabic')}<input required minLength={2} maxLength={120} value={name} dir="rtl" lang="ar" placeholder="دمشق" onChange={e=>{write(e.target.value);fail('')}}/></label>
 <label className="lc-field">{t('اسم المحافظة بالإنجليزية','Governorate name in English')}<input required minLength={2} maxLength={120} value={english} dir="ltr" lang="en" placeholder="Damascus" onChange={e=>{setEnglish(e.target.value);fail('')}}/></label>
 <label className="up-switch"><span>{t('متاحة للعقارات الجديدة','Available for new listings')}</span><input role="switch" type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/></label></>:
 <><div className="lc-info"><span className="ao-avatar"><MapPin size={19}/></span><div><strong dir="auto">{display(selected)}</strong><small>{kind(selected)} · {selected.enabled?on:off}</small></div></div>
 {mode==='delete'?<p>{linked?t('هذا الموقع مرتبط بعقارات أو مواقع فرعية. يمكنك تعطيله بدلاً من حذفه.','This location has properties or sublocations. Disable it or reassign them before deleting.'):t('هل تريد حذف هذا الموقع نهائياً؟ لا يمكن التراجع عن الحذف.','Permanently delete this location? This cannot be undone.')}</p>:mode==='details'?<><div className="up-facts">{[[properties,stats(selected).total],[published,stats(selected).published],[pending,stats(selected).pending],[t('منشور ومتاح','Published and available'),stats(selected).available]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
 <div className="lc-management">
 <button type="button" className="pd-button" onClick={()=>show('edit',selected)}><Pencil size={16}/>{edit}</button>
 <button type="button" className="pd-button lc-remove" onClick={()=>show('delete',selected)}><Trash2 size={16}/>{del}</button>
 </div></>:
 <p>{enabled?t('سيظهر هذا الموقع عند إضافة عقار جديد.','This location will be selectable for new listings.'):t('لن يظهر هذا الموقع عند إضافة عقار جديد. ستبقى العقارات الحالية دون تغيير.','This location will be unavailable for new listings. Existing properties will stay unchanged.')}</p>}</>}
 {error&&<p role="alert">{error}</p>}
 <div className="pd-line"><button type="button" className="pd-button" disabled={busy} onClick={()=>selected&&(mode==='delete'||mode==='edit')?show('details',selected):close()}>{mode==='details'?t('رجوع','Back'):t('إلغاء','Cancel')}</button>
 {!(mode==='delete'&&linked)&&<button key={mode} className={'pd-button '+(mode==='delete'||mode==='change'&&!enabled?'pd-danger':'pd-primary')} disabled={busy}>{mode==='add'&&<Check size={16}/>}{busy?t('جارٍ الحفظ…','Saving…'):mode==='delete'?del:mode==='edit'?t('حفظ التغييرات','Save changes'):mode==='add'?add:action}</button>}</div>
 </form></dialog></div></div>
}
