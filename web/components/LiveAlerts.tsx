'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {House,MessageCircle,CalendarDays,TrendingDown} from 'lucide-react';
import {supabase} from '@/lib/supabase';
import {mobileCustomer} from '@/lib/mobile-customer';

type Alert={
 agent_name:string|null;id:string;listing_id:string;lead_id:string|null;created_at:string;is_read:boolean;event:string;
 listings:{title:string;image_urls:string[]}|null
};
const titles:Record<string,[string,string]>={
 demo_reply:['رد تجريبي من الوكيل','Demo reply from your agent'],
 accepted:['تم قبول استفسارك','Inquiry accepted'],rejected:['تم رفض استفسارك','Inquiry declined'],
 new:['استفسار جديد','New inquiry'],contacted:['تم التواصل','Agent made contact'],
 interested:['تم تسجيل الاهتمام','Interest recorded'],scheduled_visit:['تم تحديد موعد المعاينة','Viewing scheduled'],
 closed:['تم إغلاق الاستفسار','Inquiry closed'],lost:['لم يكتمل الاستفسار','Inquiry ended'],
 available:['متاح من جديد','Available again'],unavailable:['لم يعد متاحاً','No longer available'],
 rented:['تم تأجير العقار','Property rented'],sold:['تم بيع العقار','Property sold'],price_drop:['انخفض السعر','Price dropped']
};

export function useLiveAlerts(owner:string,visible:boolean){
 const uid=mobileCustomer&&owner!=='demo'&&owner!=='guest'?owner:null;
 const [snapshot,set]=useState<{uid:string;rows:Alert[];failed:boolean}>();
 const seq=useRef(0);
 const refresh=useCallback(async()=>{
  if(!uid)return;
  const request=++seq.current,rows:Alert[]=[];
  for(;;){
   const {data,error}=await supabase.from('notifications')
    .select('agent_name,id,listing_id,lead_id,created_at,is_read,event,listings(title,image_urls)')
    .eq('user_id',uid).order('created_at',{ascending:false}).order('id',{ascending:false})
    .range(rows.length,rows.length+199).returns<Alert[]>();
   if(request!==seq.current)return;
   if(error){set(prev=>({uid,rows:prev?.uid===uid?prev.rows:[],failed:true}));return}
   rows.push(...data);
   if(data.length<200)break;
  }
  set({uid,rows,failed:false});
 },[uid]);
 useEffect(()=>{
  if(!uid)return;
  const sync=()=>{if(!document.hidden)void refresh()};
  sync();
  const channel=supabase.channel('inbox:'+uid)
   .on('postgres_changes',{event:'*',schema:'public',table:'notifications',filter:'user_id=eq.'+uid},sync)
   .subscribe(status=>{if(status==='SUBSCRIBED')sync()});
  const timer=setInterval(sync,90000);
  document.addEventListener('visibilitychange',sync);
  return ()=>{seq.current++;clearInterval(timer);document.removeEventListener('visibilitychange',sync);void supabase.removeChannel(channel)};
 },[uid,refresh]);
 useEffect(()=>{if(visible)void refresh()},[visible,refresh]);
 const current=uid&&snapshot?.uid===uid?snapshot:null;
 const rows=current?.rows||[];
 async function mark(id?:string){
  if(!uid||(!id&&!rows.length))return true;
  let query=supabase.from('notifications').update({is_read:true}).eq('user_id',uid).eq('is_read',false);
  query=id?query.eq('id',id):query.lte('created_at',rows[0].created_at);
  const {error}=await query;
  if(error){set(prev=>prev?.uid===uid?{...prev,failed:true}:prev);return false}
  void refresh();
  return true;
 }
 return {uid,rows,unread:rows.filter(a=>!a.is_read),loading:!!uid&&!current,failed:current?.failed,refresh,mark};
}

export default function LiveAlerts({state,tab,ar,open}:{state:ReturnType<typeof useLiveAlerts>;tab:number;ar:boolean;open:(id:string)=>Promise<void>}){
 const t=(a:string,b:string)=>ar?a:b;
 const [pending,busy]=useState(false);
 const rows=state.rows.filter(a=>!tab||tab===(a.lead_id?1:2));
 const today=new Date().toDateString();
 const locale=ar?'ar':'en';
 return <>
 {state.failed&&<button role="alert" onClick={()=>void state.refresh()}>{t('تعذرت المزامنة. أعد المحاولة','Sync failed. Tap to retry')}</button>}
 {state.loading&&<p role="status">{t('جارٍ التحميل…','Loading…')}</p>}
 {!state.loading&&!state.failed&&!rows.length&&<div className="alerts-empty"><MessageCircle/><h3>{t('لا توجد إشعارات','No notifications yet')}</h3><p>{t('ستظهر هنا تحديثات استفساراتك وعقاراتك المحفوظة.','Updates about your inquiries and saved homes will appear here.')}</p></div>}
 {[true,false].map(recent=>{
  const group=rows.filter(a=>(new Date(a.created_at).toDateString()===today)===recent);
  return !!group.length&&<section key={String(recent)}><h3>{recent?t('اليوم','Today'):t('سابقاً','Earlier')}</h3>
  {group.map(a=>{
   const photo=a.listings?.image_urls?.[0];
   const Icon=a.event==='price_drop'?TrendingDown:a.event==='scheduled_visit'?CalendarDays:a.lead_id?MessageCircle:House;
   return <button key={a.id} className="alert-item" disabled={pending} onClick={async()=>{
    busy(true);
    try{if(!a.is_read)void state.mark(a.id);await open(a.lead_id||a.listing_id)}finally{busy(false)}
   }}>
    <span className="alert-photo"><img src={photo?.startsWith('https://')?photo:'/makan-motif.svg'} alt=""/><Icon size={26}/></span>
    <span><strong>{titles[a.event]?.[ar?0:1]||t('تحديث','Update')}</strong>{a.agent_name&&<bdi>{a.agent_name}</bdi>}<bdi>{a.listings?.title||t('العقار غير متاح','Property unavailable')}</bdi>
     <small>{new Date(a.created_at).toLocaleString(locale,{dateStyle:'medium',timeStyle:'short'})}</small></span>
    {!a.is_read&&<i role="img" aria-label={t('غير مقروء','Unread')}/>}
   </button>
  })}</section>
 })}
 </>
}
