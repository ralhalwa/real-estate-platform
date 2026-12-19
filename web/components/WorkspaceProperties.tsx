'use client';
import {useLocationNames} from './LocationNames';
import {AddPropertyAction} from './WorkspaceAction';
import {useRef,useState,useEffect} from 'react';
import {List,LayoutGrid,SlidersHorizontal,Search,ArrowDownUp,ChevronRight,ChevronLeft,Ellipsis,Building2,Eye,Pencil,X} from 'lucide-react';
import type {Listing,Office} from '@/lib/model';

const extra={property_type:'',currency:'',availability_status:'',min:'',max:'',beds:'',baths:''};
export const initialInventory={...extra,q:'',city:'',purpose:'',sort:'new',page:1,grid:false};
type Filters=typeof initialInventory;
type Props={create:boolean;review:boolean;canEdit:(l:Listing)=>boolean;ar:boolean;homes:Listing[];offices:Office[];filters:Filters;update:(v:Filters)=>void;
 status:string;setStatus:(v:string)=>void;image:(url:string)=>string;label:(s:string)=>string;
 kind:(s:string)=>string;open:(l:Listing)=>void;edit:(l:Listing|null)=>void};
const stamp=(l:Listing)=>Date.parse(l.updated_at||l.created_at);
const size=6;
export default function WorkspaceProperties(p:Props){
 const names=useLocationNames();
 const {ar,homes,filters:f,label,kind}=p;
 const t=(a:string,b:string)=>ar?a:b;
 const [menu,setMenu]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 const [rangeError,setRangeError]=useState(false);
 const top=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  function close(e:PointerEvent){if(!(e.target as Element).closest('.ap-actions'))setMenu('')}
  function escape(e:KeyboardEvent){if(e.key==='Escape')setMenu('')}
  document.addEventListener('pointerdown',close);
  document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}
 },[]);
 const change=(v:Partial<Filters>)=>{setMenu('');p.update({...f,page:1,...v})};
 const cities=[...new Set(homes.map(l=>l.city).filter(Boolean))].sort();
 const offices=new Map(p.offices.map(o=>[o.id,o.name]));
 const q=f.q.trim().toLowerCase();
 const rows=homes.filter(l=>(p.status==='all'||l.approval_status===p.status)&&
  (!q||[l.title,l.district,l.city,names.englishName(l.city),l.id,offices.get(l.office_id||'')].join(' ').toLowerCase().includes(q))&&
  (['city','purpose','property_type','currency','availability_status'] as const).every(k=>!f[k]||f[k]===l[k])&&
  (!f.min||l.price>=+f.min)&&(!f.max||l.price<=+f.max)&&l.bedrooms>=+f.beds&&l.bathrooms>=+f.baths)
 .sort((a,b)=>f.sort==='title'?a.title.localeCompare(b.title):f.sort==='updated'?stamp(b)-stamp(a):
 (Date.parse(b.created_at)-Date.parse(a.created_at))*(f.sort==='old'?-1:1));
 const pages=Math.max(1,Math.ceil(rows.length/size)),page=Math.min(pages,f.page),start=(page-1)*size;
 const first=Math.max(1,Math.min(page-2,pages-4));
 const count=Object.keys(extra).filter(k=>f[k as keyof typeof extra]).length;
 const reset=()=>{change({...initialInventory,grid:f.grid});p.setStatus('all')};
 const age=new Intl.RelativeTimeFormat(ar?'ar':'en',{numeric:'auto'});
 function updated(l:Listing){
  const m=Math.round((stamp(l)-Date.now())/60000);
  return Math.abs(m)<1?t('الآن','Just now'):Math.abs(m)<60?age.format(m,'minute'):Math.abs(m)<1440?age.format(Math.trunc(m/60),'hour'):age.format(Math.trunc(m/1440),'day');
 }
 const tabs={all:t('الكل','All'),approved:label('approved'),pending:t('قيد المراجعة','Pending'),draft:t('مسودات','Drafts'),rejected:label('rejected'),suspended:label('suspended')};
 const pending=homes.filter(l=>l.approval_status==='pending').length;
 const search=t('ابحث بالعنوان أو الحي','Search by title or neighbourhood');
 const filters=t('الفلاتر','Filters');
 function go(n:number){change({page:n});top.current?.scrollIntoView({block:'nearest'})}
 return <>
 <div className="ao-heading"><div><h1>{p.status==='pending'?p.review?t('طلبات المراجعة','Review queue'):t('بانتظار المراجعة','Pending review'):t('العقارات','Properties')}</h1><p>{p.status==='pending'?t(pending+' قيد المراجعة',pending+' '+(pending===1?'property':'properties')+' awaiting review'):t(homes.length+' إعلان في '+cities.length+' محافظة',homes.length+' listing'+(homes.length===1?'':'s')+' across '+cities.length+' governorate'+(cities.length===1?'':'s'))}</p></div>
 {p.create&&<AddPropertyAction ar={ar} onClick={()=>p.edit(null)}/>}</div>
 <div className="ap" ref={top}>
 <div className="ap-bar ap-publication">
 <select className="ap-status-picker" aria-label={t('حالة النشر','Publication status')} value={p.status} onChange={e=>{change({});p.setStatus(e.target.value)}}>
 {Object.entries(tabs).map(([k,v])=><option key={k} value={k}>{v} ({k==='all'?homes.length:homes.filter(l=>l.approval_status===k).length})</option>)}
 </select>
 <div className="ap-tabs">{Object.entries(tabs).map(([k,v])=><button key={k} aria-pressed={p.status===k} onClick={()=>{change({});p.setStatus(k)}}>{v}<b className={k}>{k==='all'?homes.length:homes.filter(l=>l.approval_status===k).length}</b></button>)}</div>
 <div className="ap-view">{[List,LayoutGrid].map((Icon,i)=><button key={i} aria-label={i?t('شبكة','Grid'):t('قائمة','List')} aria-pressed={f.grid===!!i} onClick={()=>p.update({...f,grid:!!i})}><Icon size={18}/></button>)}</div></div>
 <div className="ap-tools">
 <label><Search size={18}/><input type="search" aria-label={search} placeholder={search} value={f.q} onChange={e=>change({q:e.target.value})}/></label>
 <select aria-label={t('المحافظة','Governorate')} value={f.city} onChange={e=>change({city:e.target.value})}><option value="">{t('كل المحافظات','All governorates')}</option>{cities.map(c=><option key={c} value={c}>{names.label(c)}</option>)}</select>
 <select aria-label={t('الغرض','Purpose')} value={f.purpose} onChange={e=>change({purpose:e.target.value})}><option value="">{t('إيجار وبيع','Rent & sale')}</option><option value="rent">{t('إيجار','Rent')}</option><option value="sale">{t('بيع','Sale')}</option></select>
 <button onClick={()=>{setRangeError(false);dialog.current?.querySelector("form")?.reset();dialog.current?.showModal()}}><SlidersHorizontal size={16}/>{filters}{count>0&&' ('+count+')'}</button>
 <label><ArrowDownUp size={16}/><select aria-label={t('ترتيب','Sort')} value={f.sort} onChange={e=>change({sort:e.target.value})}>
 <option value="new">{t('الأحدث','Newest first')}</option><option value="old">{t('الأقدم','Oldest first')}</option><option value="updated">{t('آخر تحديث','Last updated')}</option><option value="title">{t('العنوان','Title A–Z')}</option></select></label>
 </div>
 <div className={f.grid?'ap-grid':''}>
 {!f.grid&&<div className="ap-row ap-head">{[t('العقار','Property'),t('السعر','Price'),t('المكتب','Office'),t('الحالة','Status'),t('آخر تحديث','Updated')].map(h=><span key={h}>{h}</span>)}</div>}
 {rows.slice(start,start+size).map(l=>{
 const src=p.image(l.image_urls?.[0]),office=offices.get(l.office_id||'');
 return <div className="ap-row" key={l.id}>
 <button className="ap-title" onClick={()=>p.open(l)}><span>{src?<img src={src} alt=""/>:<Building2/>}</span><span><strong title={l.title} dir="auto">{l.title}</strong><small>{names.label(l.city)} · {kind(l.property_type)}</small></span></button>
 <div><strong>{l.currency==='USD'?'$':''}{l.price.toLocaleString('en-US')}{l.currency==='USD'?'':' '+l.currency}</strong><small>{l.purpose==='sale'?t('للبيع','For sale'):l.rent_period==='year'?t('سنوياً','Per year'):t('شهرياً','Per month')}</small></div>
 <span className="ap-office" title={office}>{office||(l.office_id?t('غير معروف','Unknown'):t('بدون مكتب','Independent'))}</span>
 <div><span className={'ap-tag '+l.approval_status}>{tabs[l.approval_status]}</span>{l.availability_status!=='available'&&<small>{label(l.availability_status)}</small>}</div>
 <time title={new Date(stamp(l)).toLocaleString()}>{updated(l)}</time>
 <div className="ap-actions" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setMenu('')}}>
 <button aria-label={t('خيارات ','Actions for ')+l.title} aria-expanded={menu===l.id} onClick={()=>setMenu(menu===l.id?'':l.id)}><Ellipsis/></button>
 <button aria-label={t('عرض ','View ')+l.title} onClick={()=>p.open(l)}><ChevronRight size={17}/></button>
 {menu===l.id&&<div><button onClick={()=>p.open(l)}><Eye size={16}/>{t('عرض التفاصيل','View details')}</button>{p.canEdit(l)&&<button onClick={()=>{setMenu('');p.edit(l)}}><Pencil size={16}/>{t('تعديل العقار','Edit property')}</button>}</div>}
 </div></div>})}
 </div>
 {!rows.length&&<div className="ap-empty">{t('لا توجد عقارات مطابقة','No matching properties')}<button onClick={reset}>{t('مسح الفلاتر','Clear filters')}</button></div>}
 {!!rows.length&&<div className="ap-foot"><small>{t('عرض ','Showing ')}{start+1}–{Math.min(start+size,rows.length)}{t(' من ',' of ')}{rows.length}{t(' عقار',' properties')}</small>
 <button disabled={page===1} aria-label={t('السابق','Previous')} onClick={()=>go(page-1)}><ChevronLeft size={16}/></button>
 {Array.from({length:Math.min(5,pages)},(_,i)=>first+i).map(n=><button key={n} aria-current={n===page?'page':undefined} onClick={()=>go(n)}>{n}</button>)}
 <button disabled={page===pages} aria-label={t('التالي','Next')} onClick={()=>go(page+1)}><ChevronRight size={16}/></button></div>}
 </div>
 <dialog ref={dialog} className="ap-modal" aria-label={filters} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 <form key={JSON.stringify(f)} onSubmit={e=>{
 e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget)) as typeof extra;
 if(values.min&&values.max&&+values.min>+values.max){setRangeError(true);return}
 change(values);dialog.current?.close()
 }}>
 <h2>{filters}<button type="button" aria-label={t('إغلاق','Close')} onClick={()=>dialog.current?.close()}><X/></button></h2>
 {([['property_type',t('نوع العقار','Property type'),['apartment','house','villa','commercial','land']],['availability_status',t('التوفر','Availability'),['available','sold','rented','unavailable']],['currency',t('العملة','Currency'),['USD','SYP']]] as const).map(([key,title,options])=><label key={key}>{title}<select name={key} defaultValue={f[key]}><option value="">{t('الكل','Any')}</option>{options.map(v=><option key={v} value={v}>{key==='property_type'?kind(v):key==='currency'?v:label(v)}</option>)}</select></label>)}
 {([['min',t('أقل سعر','Min price')],['max',t('أعلى سعر','Max price')],['beds',t('غرف النوم على الأقل','Min bedrooms')],['baths',t('الحمامات على الأقل','Min bathrooms')]] as const).map(([key,title])=><label key={key}>{title}<input type="number" min="0" placeholder="—" name={key} defaultValue={f[key]}/></label>)}
 {rangeError&&<p role="alert">{t('يجب أن يكون الحد الأعلى أكبر من الحد الأدنى أو مساوياً له.','Maximum price must be at least the minimum price.')}</p>}
 <div><button type="button" onClick={()=>{reset();dialog.current?.close()}}>{t('مسح الكل','Reset all')}</button><button className="ao-add">{t('تطبيق','Apply filters')}</button></div>
 </form></dialog></>
}
