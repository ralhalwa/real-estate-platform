'use client';
import {demoListings,demoLeads} from '@/lib/model';
import PhoneAlerts,{usePushInbox} from './PhoneAlerts';
import LiveAlerts,{useLiveAlerts} from './LiveAlerts';
import {useState} from 'react';
import {Bell,CalendarDays,CheckCheck,CheckCircle2,ChevronLeft,House,Settings2,TrendingDown} from 'lucide-react';

export const alerts=[
 {id:'demo-lead',icon:CheckCircle2,ar:'تم قبول استفسارك',en:'Inquiry accepted',time:['منذ ٥ دقائق','5 min ago'],kind:1},
 {id:'demo-3',icon:House,ar:'متاح من جديد',en:'Available again',time:['منذ ساعتين','2 hr ago'],kind:2},
 {id:'demo-staff-lead',icon:CalendarDays,ar:'تم تحديد موعد المعاينة',en:'Viewing scheduled',time:['أمس','Yesterday'],kind:1},
 {id:'demo-2',icon:TrendingDown,ar:'انخفض السعر',en:'Price dropped',time:['منذ يومين','2 days ago'],kind:2}
];
export function useMobileAlerts(owner:string,demo:boolean){
 const [screen,show]=useState<'inbox'|'options'|'direct'|null>(null);
 const live=useLiveAlerts(owner,screen==="inbox");
 usePushInbox(!!live.uid,show);
 const [cache,set]=useState<Record<string,string[]>>({});
 const key='makan:alerts:v1:'+owner;
 let flags=cache[key];
 if(!flags)try{flags=JSON.parse(localStorage.getItem(key)||'[]')}catch{flags=[]}
 if(!Array.isArray(flags))flags=[];
 function save(next:string[]){
  set({...cache,[key]:next});
  try{localStorage.setItem(key,JSON.stringify(next))}catch{}
 }
 const unread=demo?alerts.slice(0,2).filter(a=>!flags.includes(a.id)):[];
 return {screen,show,flags,save,unread,live,count:live.uid?live.unread.length:unread.length};
}

export default function MobileAlerts({state,ar,demo,open,preview}:{
 state:ReturnType<typeof useMobileAlerts>,ar:boolean,demo:boolean,open:(id:string)=>Promise<void>,preview:()=>void
}){
 const {screen,show,flags,save,unread,live,count}=state;
 const t=(a:string,b:string)=>ar?a:b;
 const [tab,select]=useState(0);
 const settings=[t('إشعارات الهاتف','Push notifications'),t('تحديثات الاستفسارات','Inquiry updates'),t('توفر العقارات','Property availability'),t('انخفاض الأسعار','Price drops'),t('مواعيد المعاينة','Viewing updates')];
 if(screen!=='inbox')return <div className="alert-center">
  {screen==='options'&&<button className="alerts-back" onClick={()=>show('inbox')}><ChevronLeft size={18}/>{t('الإشعارات','Notifications')}</button>}
  {live.uid?<PhoneAlerts key={live.uid} uid={live.uid} ar={ar} labels={settings}/>:!demo?<p>{t("سجّل الدخول لتفعيل الإشعارات","Sign in to enable phone alerts.")}</p>:<>
  <div className="alerts-group">{settings.map((label,i)=>{
   const key='pref'+i;
   const on=i===0?flags.includes(key):!flags.includes(key);
   return <button key={key} role="switch" aria-checked={on} onClick={()=>save(flags.includes(key)?flags.filter(f=>f!==key):[...flags,key])}>{label}<span/></button>
  })}</div>
  <p>{t('للمعاينة فقط. سجّل الدخول خارج وضع المعاينة لتفعيل الإشعارات.','Preview only. Sign in outside demo mode to enable phone alerts.')}</p>
 </>}
 </div>;
 const items=demo?alerts.filter(a=>!tab||a.kind===tab):[];
 return <div className="alert-center">
  <div className="alerts-tools">
   <strong>{demo?t('معاينة','Preview'):t('الوارد','Inbox')} · {ar?count+' غير مقروءة':count+' unread'}</strong>
   <button disabled={!count} onClick={()=>live.uid?void live.mark():save([...flags,...unread.map(a=>a.id)])}><CheckCheck size={17}/>{t('قراءة الكل','Mark all as read')}</button>
   <button aria-label={t('إعدادات الإشعارات','Notification settings')} onClick={()=>show('options')}><Settings2 size={20}/></button>
  </div>
  <div className="alerts-tabs">{[t('الكل','All'),t('استفسارات','Inquiries'),t('عقارات','Properties')].map((s,i)=><button key={i} aria-pressed={i===tab} onClick={()=>select(i)}>{s}</button>)}</div>
  {live.uid&&<LiveAlerts state={live} tab={tab} ar={ar} open={open}/> }
  {!live.uid&&!items.length&&<div className="alerts-empty"><Bell/><h3>{t('لا توجد إشعارات','No notifications yet')}</h3><p>{t('ستظهر هنا تحديثات الاستفسارات والعقارات.','Inquiry and property updates will appear here.')}</p><button onClick={preview}>{t('عرض إشعارات تجريبية','Preview sample alerts')}</button></div>}
  {[true,false].map(today=>{
   const group=items.filter(a=>(alerts.indexOf(a)<2)===today);
   return group.length>0&&<section key={String(today)}><h3>{today?t('اليوم','Today'):t('سابقاً','Earlier')}</h3>
    {group.map(a=>{
     const id=demoLeads.find(l=>l.id===a.id)?.listing_id??a.id;
     const home=demoListings.find(h=>h.id===id);
     if(!home)return null;
     const fresh=unread.includes(a);
     return <button className="alert-item" key={a.id} onClick={()=>{if(fresh)save([...flags,a.id]);open(a.id)}}>
      <span className="alert-photo"><img alt="" src={home.image_urls[0]}/><a.icon size={26}/></span>
      <span><strong>{ar?a.ar:a.en}</strong>{home.title}<small>{a.time[ar?0:1]}</small></span>
      {fresh&&<i role="img" aria-label={t('غير مقروء','Unread')}/>}
     </button>
    })}
   </section>
  })}
 </div>
}
