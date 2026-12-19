'use client';
import {useLocationNames} from './LocationNames';
import type {ReactNode} from 'react';
import {ArrowLeft,ArrowRight,Building2,Heart,ImageOff,MapPin,MessageCircle} from 'lucide-react';
import type {Language,Listing} from '@/lib/model';
import PropertyGallery from './PropertyGallery';
import MakanAvatar from './MakanAvatar';

export function PropertyLocation({home,lang}:{home:Listing;lang:Language}){
 const names=useLocationNames();
 return <p className="cw-location"><MapPin size={16}/><bdi>{[home.district,names.label(home.city)].filter(Boolean).join(lang==='en'?', ':'، ')}</bdi></p>
}

export function SaveProperty({saved,lang,busy,toggle,showLabel=false}:{
 saved:boolean;lang:Language;busy:boolean;toggle:()=>void;showLabel?:boolean
}){
 const ar=lang==='ar';
 const label=saved?(ar?'إزالة من المحفوظات':'Remove saved property'):(ar?'حفظ العقار':'Save property');
 return <button className="cw-save" type="button" aria-pressed={saved} aria-label={label} disabled={busy} onClick={toggle}>
  <Heart size={20} fill={saved?'currentColor':'none'}/>
  {showLabel&&(saved?(ar?'محفوظ':'Saved'):(ar?'حفظ':'Save'))}
 </button>
}

type Props={
 home:Listing|null;lang:Language;images:string[];price:string;facts:ReactNode;
 contact?:{name:string;photo?:string;office?:string|null}|null;
 back:()=>void;backLabel:string;saved:boolean;toggle:()=>void;busy:boolean;guest:boolean;
 inquire:()=>void;status:(value:string)=>string;
};
export default function CustomerProperty(p:Props){
 const {home,lang,contact}=p,ar=lang==='ar';
 const t=(a:string,b:string)=>ar?a:b;
 const available=home?.approval_status==='approved'&&home.availability_status==='available';
 const Back=ar?ArrowRight:ArrowLeft;
 return <section className="cw cw-wrap cw-detail">
  <div className="cw-line">
   <button onClick={p.back}><Back size={18}/>{p.backLabel}</button>
   {home&&<SaveProperty lang={lang} busy={p.busy} saved={p.saved} toggle={p.toggle} showLabel/>}
  </div>
  {!home?<h1>{t('العقار غير متاح','Property unavailable')}</h1>:<>
   <h1 dir="auto">{home.title}</h1>
   <PropertyLocation home={home} lang={lang}/>
   <div className="cw-detail-layout">
    {p.images.length?<PropertyGallery key={home.id} images={p.images} title={home.title} arabic={ar}/>:<div className="cw-missing"><ImageOff/>{t('لا توجد صور','No photos available')}</div>}
    <aside className="cw-summary">
     <div className="cw-line"><b>{home.purpose==='sale'?t('للبيع','For sale'):t('للإيجار','For rent')}</b><small>{p.status(home.availability_status)}</small></div>
     <strong><bdi>{p.price}</bdi>{home.purpose==='rent'&&<small>{home.rent_period==='year'?t(' / سنة',' / year'):t(' / شهر',' / month')}</small>}</strong>
     {contact?.name&&<div className="cw-agent">
      <MakanAvatar role="agent" name={contact.name} photoUrl={contact.photo} previewLanguage={lang}/>
      <div><small>{t('وكيل العقار','Listing agent')}</small><h3 dir="auto">{contact.name}</h3>
      {contact.office&&<p><Building2 size={15}/><bdi>{contact.office}</bdi></p>}</div>
     </div>}
     {available?<><button className="cw-primary" aria-haspopup="dialog" disabled={p.busy} onClick={p.inquire}>
      <MessageCircle size={19}/>{p.guest?t('سجّل الدخول لإرسال استفسار','Sign in to send an inquiry'):t('إرسال استفسار','Send inquiry')}</button>
      <p>{t('تابع رد الوكيل في صفحة الاستفسارات.','Track the agent’s response in Inquiries.')}</p></>:<p>{t('هذا العقار لا يستقبل استفسارات حالياً.','This home is no longer accepting inquiries.')}</p>}
    </aside>
    <section className="cw-about"><h2>{t('عن العقار','About this property')}</h2>
     <p dir="auto">{home.description}</p><dl>{p.facts}</dl>
    </section>
   </div>
  </>}
 </section>
}
