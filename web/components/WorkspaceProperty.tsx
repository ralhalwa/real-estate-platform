'use client';
import {useRef,useState} from 'react';
import {ArrowLeft,MapPin,Pencil,Images,ChevronLeft,ChevronRight,X,Check,History,ImageOff,PauseCircle} from 'lucide-react';
import type {Listing,Review} from '@/lib/model';

type Props={manage:boolean;review:boolean;canEdit:boolean;
 home:Listing;ar:boolean;images:string[];agent:string;office?:string|null;photo?:string|null;
 back:()=>void;backLabel:string;edit:()=>void;busy:boolean;label:(key:string)=>string;
 facts:React.ReactNode;reviews:Review[];note:string;write:(note:string)=>void;
 moderate:(decision:string)=>Promise<boolean>;availability:(value:string)=>Promise<boolean>;
};
export default function WorkspaceProperty(p:Props){
 const {home:l,ar,images,busy,label}=p;
 const t=(a:string,b:string)=>ar?a:b;
 const [index,show]=useState(0),[action,choose]=useState(''),[invalid,warn]=useState(false);
 const [failed,fail]=useState(''),[saving,save]=useState(false);
 const viewer=useRef<HTMLDialogElement>(null),confirm=useRef<HTMLDialogElement>(null);
 const touch=useRef<number|null>(null),note=useRef<HTMLTextAreaElement>(null);
 const i=Math.min(index,images.length-1);
 const move=(step:number)=>show((i+step+images.length)%images.length);
 const close=t('إغلاق','Close');
 const approve=t('اعتماد ونشر','Approve & publish'),reject=t('رفض الإعلان','Reject listing'),suspend=t('إيقاف الإعلان','Suspend listing');
 const actions:Record<string,[string,string]>={
  approved:[approve,t('سيتم اعتماد هذا الإعلان ونشره.','This listing will be approved and published.')],
  rejected:[reject,t('لن يظهر الإعلان للعامة. سيتم حفظ السبب في سجل المراجعة.','The listing will stay off the public site and the reason will be saved in review history.')],
  suspended:[suspend,t('لن يظهر الإعلان للعامة حتى تتم الموافقة عليه مجدداً.','The listing will be hidden until it is approved again.')]
 };
 const review=actions[action];
 function ask(value:string){
  if(value==='rejected'&&p.note.trim().length<3){warn(true);note.current?.focus();return}
  choose(value);fail('');confirm.current?.showModal();
 }
 async function apply(){
  save(true);
  try{
   const ok=await (review?p.moderate(action):p.availability(action));
   if(ok){confirm.current?.close();warn(false)}
   else fail(t('تعذر الحفظ. يرجى المحاولة مجدداً.','Could not save. Please try again.'));
  }finally{save(false)}
 }
 const gallery=(large:boolean)=><div dir="ltr" className={'pd-photo'+(large?' pd-large':'')}
  onTouchStart={e=>touch.current=e.touches[0].clientX}
  onTouchEnd={e=>{if(touch.current===null)return;const d=e.changedTouches[0].clientX-touch.current;touch.current=null;if(images.length>1&&Math.abs(d)>45)move(d<0?1:-1)}}
  onKeyDown={e=>{if(images.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}}}>
  {images.length?<><button className="pd-image" aria-label={large?t('إغلاق الصورة المكبّرة','Close enlarged photo'):t('تكبير الصورة','Enlarge photo')} onClick={()=>large?viewer.current?.close():viewer.current?.showModal()}><img src={images[i]} alt={l.title}/></button>
  {images.length>1&&<><button className="pd-prev" aria-label={t('الصورة السابقة','Previous photo')} onClick={()=>move(-1)}><ChevronLeft/></button>
  <button className="pd-next" aria-label={t('الصورة التالية','Next photo')} onClick={()=>move(1)}><ChevronRight/></button></>}
  <span className="pd-count" aria-live="polite"><Images size={16}/>{i+1} / {images.length}</span></>:<><ImageOff/>{t('لا توجد صور','No photos')}</>}
  {large?<button aria-label={close} className="pd-close" onClick={()=>viewer.current?.close()}><X/></button>:<span className="pd-purpose">{l.purpose==='sale'?t('للبيع','For sale'):t('للإيجار','For rent')}</span>}
 </div>;
 const stamp=(s:string)=>new Date(s).toLocaleString(ar?'ar':'en',{dateStyle:'medium',timeStyle:'short'});
 return <div className="pd">
 <button className="pd-back" onClick={p.back}><ArrowLeft size={17}/>{p.backLabel}</button>
 <div className="pd-heading"><div><div className="pd-name"><h1 id="property-page-title" dir="auto">{l.title}</h1><span className={'ap-tag '+l.approval_status}>{label(l.approval_status)}</span></div>
 <p><MapPin size={16}/><bdi>{[l.district,l.city].filter(Boolean).join(ar?'، ':', ')}</bdi></p></div>
 {p.canEdit&&<button className="pd-button" disabled={busy} onClick={p.edit}><Pencil size={16}/>{t('تعديل التفاصيل','Edit details')}</button>}</div>
 <div className="pd-layout"><div>
 {gallery(false)}
 <div className="pd-card"><div className="pd-line"><b dir="ltr">{l.currency==='USD'?'$':''}{l.price.toLocaleString('en-US')}</b><small>{l.currency}{l.purpose==='rent'&&(l.rent_period==='year'?t(' / سنة',' / year'):t(' / شهر',' / month'))}</small></div>
 <dl>{p.facts}</dl><h2>{t('عن العقار','About this property')}</h2><p className="pd-desc" dir="auto">{l.description}</p></div>
 </div><div>
 <div className="pd-card"><h2>{p.manage?t('إدارة الإعلان','Manage listing'):t('وكيل العقار','Listing agent')}</h2>
 <div className="pd-agent"><span>{p.photo?<img alt="" src={p.photo}/>:p.agent.split(' ').slice(0,2).map(w=>w[0]).join('')}</span>
 <div><strong dir="auto">{p.agent}</strong><small>{[p.office,t('وكيل العقار','Listing agent')].filter(Boolean).join(' · ')}</small></div></div>
 {p.manage&&<label className="pd-line">{t('حالة التوفر','Availability')}<select value={l.availability_status} disabled={busy} onChange={e=>ask(e.target.value)}>{['available','sold','rented','unavailable'].map(v=><option value={v} key={v}>{label(v)}</option>)}</select></label>}</div>
 {p.review&&<div className="pd-card pd-review"><h2>{t('قرار المراجعة','Review decision')}</h2>
 <label>{t('ملاحظة المراجعة','Review note')}<textarea ref={note} rows={3} maxLength={3000} value={p.note} onChange={e=>{p.write(e.target.value);warn(false)}} aria-invalid={invalid} placeholder={t('مطلوبة عند رفض الإعلان','Required if you reject this listing')}/></label>
 {invalid&&<p role="alert">{t('أدخل سبب الرفض من ثلاثة أحرف على الأقل','Enter a rejection reason of at least 3 characters.')}</p>}
 <button className="pd-button pd-primary" disabled={busy||l.approval_status==='approved'} onClick={()=>ask('approved')}><Check size={17}/>{approve}</button>
 <button className="pd-button pd-danger" disabled={busy||l.approval_status==='rejected'} onClick={()=>ask('rejected')}>{reject}</button>
 {l.approval_status!=='suspended'&&<button className="pd-pause" disabled={busy} onClick={()=>ask('suspended')}><PauseCircle size={15}/>{suspend}</button>}</div>}
 {p.manage&&<div className="pd-card"><h2 className="pd-line">{t('سجل المراجعة','Review history')}<History/></h2>
 {p.reviews.map(r=><div key={r.id} className="pd-event"><b>{label(r.decision)}</b><small>{stamp(r.created_at)}</small>{r.reason&&<p dir="auto">{r.reason}</p>}</div>)}
 <div className="pd-event"><b>{t('تم إنشاء الإعلان','Listing created')}</b><small>{stamp(l.created_at)}</small></div></div>}
 </div></div>
 <dialog ref={viewer} aria-label={t('صور العقار','Property photos')} className="pd-viewer">{gallery(true)}</dialog>
 <dialog ref={confirm} aria-label={review?.[0]||t('تغيير حالة التوفر','Change availability')} className="pd-confirm" onCancel={e=>{if(saving)e.preventDefault()}} onClick={e=>{if(!saving&&e.target===confirm.current)confirm.current.close()}}>
 <div><h2 id="pd-decision" className="pd-line">{review?.[0]||t('تغيير حالة التوفر','Change availability')}<button aria-label={close} disabled={saving} onClick={()=>confirm.current?.close()}><X/></button></h2>
 <strong dir="auto">{l.title}</strong><p>{review?.[1]||t('تغيير حالة العقار من '+label(l.availability_status)+' إلى '+label(action)+'؟','Change this property from '+label(l.availability_status)+' to '+label(action)+'?')}</p>
 {review&&p.note.trim()&&<blockquote dir="auto">{p.note}</blockquote>}
 {failed&&<p role="alert">{failed}</p>}
 <div className="pd-line"><button className="pd-button" disabled={saving} onClick={()=>confirm.current?.close()}>{t('إلغاء','Cancel')}</button>
 <button className={'pd-button '+(review&&action!=='approved'?'pd-danger':'pd-primary')} disabled={busy||saving} onClick={apply}>{saving?t('جارٍ الحفظ…','Saving…'):review?.[0]||t('حفظ التغيير','Save change')}</button></div></div></dialog>
 </div>
}
