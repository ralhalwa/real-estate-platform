'use client';
import {useEffect,useEffectEvent,useState} from 'react';
import {supabase} from '@/lib/supabase';

const available=()=>typeof window!=='undefined'&&window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const localKey='makan:push-owner';
async function current(){
 if(!available())return null;
 const registration=await navigator.serviceWorker.getRegistration('/');
 return await registration?.pushManager.getSubscription()||null;
}
async function remove(sub:PushSubscription){
 const endpoint=sub.endpoint;
 const {error}=await supabase.rpc('remove_makan_push',{p_endpoint:endpoint});
 if(!await sub.unsubscribe()&&error)throw error;
 localStorage.removeItem(localKey);
}
export async function forgetPhone(){
 const sub=await current();
 if(sub)await remove(sub);
}
export function usePushInbox(uid:string|null,open:(id:string|null)=>void){
 const handle=useEffectEvent(open);
 useEffect(()=>{
  if(!uid||!available())return;
  void navigator.serviceWorker.getRegistration('/').then(reg=>reg?.update()).catch(()=>{});
  const url=new URL(location.href);
  if(url.searchParams.get('inbox')==='1'){
   handle(url.searchParams.get('alert'));
   url.searchParams.delete('inbox');
   url.searchParams.delete('alert');
   history.replaceState(history.state,'',url);
  }
  function receive(e:MessageEvent){
   if(e.origin!==location.origin)return;
   if(e.data==='makan-inbox')handle(null);
   else if(e.data?.type==='makan-inbox')handle(e.data.id);
  }
  navigator.serviceWorker.addEventListener('message',receive);
  return ()=>navigator.serviceWorker.removeEventListener('message',receive);
 },[uid]);
}
export default function PhoneAlerts({uid,ar,labels}:{uid:string;ar:boolean;labels:string[]}){
 const t=(a:string,b:string)=>ar?a:b;
 const [busy,setBusy]=useState(true);
 const [sub,setSub]=useState<PushSubscription|null>(null);
 const [disabled,setDisabled]=useState<number[]>([]);
 const [failed,fail]=useState(false);
 const [denied,deny]=useState(false);
 useEffect(()=>{
  let disposed=false;
  async function init(){
   if(!available())return;
   deny(Notification.permission==='denied');
   await navigator.serviceWorker.register('/makan-push.js');
   const existing=await current();
   if(!existing||disposed)return;
   const {data,error}=await supabase.rpc('makan_push_settings',{p_endpoint:existing.endpoint});
   if(disposed)return;
   if(error)throw error;
   if(data){setSub(existing);setDisabled(data);localStorage.setItem(localKey,uid)}
   else await existing.unsubscribe();
  }
  init().catch(()=>{if(!disposed)fail(true)}).finally(()=>{if(!disposed)setBusy(false)});
  return ()=>{disposed=true};
 },[uid]);
 async function change(i:number){
  setBusy(true);fail(false);
  let created:PushSubscription|null=null;
  try{
   if(!i&&sub){await remove(sub);setSub(null);return}
   if(!sub){
    const permission=await Notification.requestPermission();
    deny(permission==='denied');
    if(permission!=='granted')return;
    const reg=await navigator.serviceWorker.ready;
    const response=await fetch('/push-key.txt');
    if(!response.ok)throw Error();
    const key=(await response.text()).trim().replace(/-/g,'+').replace(/_/g,'/');
    created=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(key),c=>c.charCodeAt(0))});
   }
   const device=sub||created;
   if(!device)return;
   const next=i?(disabled.includes(i)?disabled.filter(n=>n!==i):[...disabled,i]):disabled;
   const {error}=await supabase.rpc('register_makan_push',{p_sub:device.toJSON(),p_ar:ar,p_disabled:next});
   if(error)throw error;
   localStorage.setItem(localKey,uid);
   setSub(device);setDisabled(next);
  }catch{if(created)await created.unsubscribe().catch(()=>false);fail(true)}
  finally{setBusy(false)}
 }
 if(!available())return <p>{t('على آيفون، افتح الرابط في سفاري ثم اختر مشاركة ← إضافة إلى الشاشة الرئيسية وافتح مكان من الأيقونة. على أندرويد استخدم كروم.','On iPhone, open the MAKAN link in Safari, choose Share → Add to Home Screen, then launch MAKAN from its icon. On Android, use Chrome.')}</p>;
 return <>
  <div className="alerts-group">{labels.map((label,i)=><button key={i} role="switch" aria-checked={!!sub&&!disabled.includes(i)} disabled={busy||(!sub&&i!==0)} onClick={()=>void change(i)}>{label}<span/></button>)}</div>
  <p role="status">{failed?t('تعذر حفظ الإعدادات. أعد المحاولة.','Could not save device settings. Please try again.'):denied?t('فعّل الإشعارات في إعدادات الجهاز.','Allow notifications in your device settings.'):sub?t('مفعّلة على هذا الجهاز. لا تتأثر إشعارات التطبيق.','Enabled on this device. Your inbox still shows all updates.'):t('فعّل الإشعارات لاستلام تنبيه تجريبي على هذا الجهاز.','Turn on push notifications to receive a test alert on this device.')}</p>
 </>
}
