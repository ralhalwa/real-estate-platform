'use client';
import {useLocationNames} from './LocationNames';
import {ArrowUpRight,Building2,Clock3,MapPin,Phone} from 'lucide-react';
import type {Language,Listing,Lead} from '@/lib/model';
import MakanAvatar from './MakanAvatar';
import InquiryProperty from './InquiryProperty';

export function inquiryStatus(value:string,lang:Language,label:(s:string)=>string){
 return value==='new'?(lang==='ar'?'بانتظار الرد':'Awaiting reply'):label(value);
}

type SummaryProps={selected:Listing;lang:Language;image:string;amount:string};
export function InquirySummary({selected,image,amount,lang}:SummaryProps){
 const names=useLocationNames();
 const t=(ar:string,en:string)=>lang==='ar'?ar:en;
 return (
   <section className="compose-home">
    <div className="inquiry-thumb">
     <Building2 size={22}/>
     {image&&<img src={image} alt="" onError={e=>{e.currentTarget.hidden=true}}/>}
    </div>
    <div>
     <h3 dir="auto">{selected.title}</h3>
     <p><MapPin size={14}/>{[selected.district,names.label(selected.city)].filter(Boolean).join(' · ')}</p>
     <strong><bdi>{amount}</bdi></strong>
     <small>{selected.purpose==='sale'?t('للبيع','For sale'):selected.rent_period==='year'?t('سنوياً','per year'):t('شهرياً','per month')}</small>
    </div>
   </section>
 );
}

type Props={
 leadDetail:Lead;listing?:Listing;mobile:boolean;profilePhoto?:string;
 image:string;amount:string;lang:Language;statusLabel:(s:string)=>string;onOpen:()=>void;
};
export default function CustomerInquiry({leadDetail,listing,mobile,profilePhoto,image,amount,lang,statusLabel,onOpen}:Props){
 const t=(ar:string,en:string)=>lang==='ar'?ar:en;
 const reply=leadDetail.demo_reply;
 return <div className={mobile?'customer-inquiry':'customer-inquiry inquiry-surface cw-sent'}>
  {mobile?<InquiryProperty listing={listing} lang={lang} onOpen={onOpen}/>:
   listing?<InquirySummary selected={listing} lang={lang} image={image} amount={amount}/>:
   <p role="status">{t('تفاصيل العقار غير متاحة حالياً.','Property details are no longer available.')}</p>}
   <section className="sent-message">
    <header>
     <h3>{t('رسالتك','Your message')}</h3>
     <span data-status={leadDetail.status} data-closed={['closed','lost','rejected'].includes(leadDetail.status)}>{inquiryStatus(reply&&leadDetail.status==='new'?'contacted':leadDetail.status,lang,statusLabel)}</span>
    </header>
    <time dateTime={leadDetail.created_at}><Clock3 size={14}/>{new Intl.DateTimeFormat(lang==='ar'?'ar-SY':'en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(leadDetail.created_at))}</time>
    <p dir="auto">{leadDetail.message}</p>
   </section>
   {reply&&<section className="sent-message demo-reply">
    <header><h3 dir="auto">{reply.agent}</h3><span>{t('رد تجريبي','Demo reply')}</span></header>
    <time dateTime={reply.created_at}><Clock3 size={14}/>{new Intl.DateTimeFormat(lang==='ar'?'ar-SY':'en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(reply.created_at))}</time>
    <p dir="auto">{reply.message}</p>
   </section>}
   <section className="sent-contact">
    <h3>{t('بيانات التواصل المرسلة','Contact details shared')}</h3>
    <div>
     <MakanAvatar name={leadDetail.customer_name} photoUrl={profilePhoto} previewLanguage={lang}/>
     <div><strong dir="auto">{leadDetail.customer_name}</strong>
      {leadDetail.customer_phone?<a href={'tel:'+leadDetail.customer_phone.replace(/[^+\d]/g,'')}><Phone size={14}/><bdi dir="ltr">{leadDetail.customer_phone}</bdi></a>:<small>{t('لم يُقدّم رقم هاتف','No phone number provided')}</small>}
     </div>
    </div>
   </section>
  {!mobile&&listing&&<div className="compose-submit">
   <button type="button" onClick={onOpen}>{t('عرض تفاصيل العقار','View full property')}<ArrowUpRight size={18}/></button>
  </div>}
 </div>
}
