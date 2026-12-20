const labels={
 contacted:['Agent made contact','تم التواصل'],interested:['Interest recorded','تم تسجيل الاهتمام'],
 lost:['Inquiry ended','لم يكتمل الاستفسار'],new:['New inquiry','استفسار جديد'],
 demo_reply:['Demo reply from your agent','رد تجريبي من الوكيل'],
 accepted:['Inquiry accepted','تم قبول استفسارك'],rejected:['Inquiry declined','تم رفض استفسارك'],
 scheduled_visit:['Viewing scheduled','تم تحديد موعد المعاينة'],closed:['Inquiry closed','تم إغلاق الاستفسار'],
 available:['A saved property is available again','عقار محفوظ متاح من جديد'],
 price_drop:['Price dropped on a saved property','انخفض سعر عقار محفوظ'],
 sold:['A saved property was sold','تم بيع عقار محفوظ'],rented:['A saved property was rented','تم تأجير عقار محفوظ'],
 unavailable:['A saved property is unavailable','عقار محفوظ لم يعد متاحاً'],
 test:['Phone alerts are enabled','تم تفعيل إشعارات الهاتف']
};
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 const data=event.data?.json()||{};
 const details=typeof data.event==='object'?data.event:null;
 const status=(labels[details?.type||data.event]||['Inquiry updated','تم تحديث الاستفسار'])[data.ar?1:0];
 const body=details?[details.agent,details.property].filter(Boolean).join(' · ')||status:status;
 event.waitUntil(self.registration.showNotification(details?'MAKAN · '+status:'MAKAN',{body,dir:data.ar?'rtl':'ltr',icon:'/makan-192.png?v=2',tag:data.id}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const app=windows.find(w=>new URL(w.url).origin===self.location.origin);
  const id=event.notification.tag;
  if(!app)return self.clients.openWindow('/?inbox=1'+(id?'&alert='+encodeURIComponent(id):''));
  await app.focus();
  app.postMessage(id?{type:'makan-inbox',id}:'makan-inbox');
 })());
});
