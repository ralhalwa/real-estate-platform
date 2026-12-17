'use client';
import type {FormEvent} from 'react';
import {LoaderCircle,MessageCircle,Send,UserRound} from 'lucide-react';
import type {Listing,Person,Language} from '@/lib/model';
import {InquirySummary} from './CustomerInquiry';

type Props={
 selected:Listing;profile?:Person|null;lang:Language;image:string;amount:string;
 demo:boolean;busy:boolean;sendError:boolean;clearError:()=>void;
 submitInquiry:(event:FormEvent<HTMLFormElement>)=>Promise<void>;
};
export default function InquiryForm({selected,profile,lang,image,amount,demo,busy,sendError,clearError,submitInquiry}:Props){
 const t=(ar:string,en:string)=>lang==='ar'?ar:en;
 return (
  <form className="customer-inquiry compose-inquiry inquiry-surface" onSubmit={submitInquiry} onChange={clearError}>
   <InquirySummary selected={selected} image={image} amount={amount} lang={lang}/>
   <section className="compose-fields">
    <label htmlFor="compose-message"><MessageCircle/>{t('رسالتك','Your message')}</label>
    <textarea id="compose-message" name="message" dir="auto" rows={4} minLength={5} maxLength={3000} required
     defaultValue={t('مرحباً، أود معرفة المزيد وتحديد موعد للمعاينة.','Hello, I would like to learn more and arrange a viewing.')}/>
   </section>
   <section className="compose-fields">
    <h3><UserRound/>{t('بيانات التواصل','Contact details')}</h3>
    <label>{t('الاسم الكامل','Full name')}
     <input name="name" autoComplete="name" required minLength={2} maxLength={160} defaultValue={profile?.full_name||''}/>
    </label>
    <label>{t('رقم الهاتف','Phone number')}
     <input name="phone" autoComplete="tel" type="tel" dir="ltr" required minLength={5} maxLength={40} defaultValue={profile?.phone||''}/>
    </label>
   </section>
   <div className="compose-submit">
    {selected.approval_status!=='approved'||selected.availability_status!=='available'?
     <p role="alert">{t('هذا العقار غير متاح للاستفسارات حالياً.','This home is no longer accepting inquiries.')}</p>
    :sendError?<p role="alert">{t('تعذّر إرسال الاستفسار. حاول مرة أخرى.','Couldn’t send your inquiry. Please try again.')}</p>
    :<p>{demo?t('معاينة فقط. لن تُرسل الرسالة.','Preview only. No message will be sent.'):t('ستصل رسالتك وبيانات التواصل إلى وكيل العقار.','The listing agent will receive your message and contact details.')}</p>}
    <button type="submit" disabled={busy||selected.approval_status!=='approved'||selected.availability_status!=='available'}>
     {busy?<LoaderCircle size={16} className="spin"/>:<Send size={18}/>}{busy?t('جارٍ الإرسال…','Sending…'):t('إرسال استفسار','Send inquiry')}
    </button>
   </div>
  </form>
 );
}
