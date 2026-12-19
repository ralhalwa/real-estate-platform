const labels={
 demo_reply:['Demo reply from your agent','رد تجريبي من الوكيل'],
 accepted:['Inquiry accepted','تم قبول استفسارك'],rejected:['Inquiry declined','تم رفض استفسارك'],
 scheduled_visit:['Viewing scheduled','تم تحديد موعد المعاينة'],closed:['Inquiry closed','تم إغلاق الاستفسار'],
 available:['A saved property is available again','عقار محفوظ متاح من جديد'],
 price_drop:['Price dropped on a saved property','انخفض سعر عقار محفوظ'],
 sold:['A saved property was sold','تم بيع عقار محفوظ'],rented:['A saved property was rented','تم تأجير عقار محفوظ'],
 unavailable:['A saved property is unavailable','عقار محفوظ لم يعد متاحاً'],
 test:['Phone alerts are enabled','تم تفعيل إشعارات الهاتف']
};
self.addEventListener('push',event=>{
 const data=event.data?.json()||{};
 const body=(labels[data.event]||['Inquiry updated','تم تحديث الاستفسار'])[data.ar?1:0];
 event.waitUntil(self.registration.showNotification('MAKAN',{body,dir:data.ar?'rtl':'ltr',icon:'/makan-192.png',tag:data.id}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const app=windows.find(w=>new URL(w.url).origin===self.location.origin);
  if(!app)return self.clients.openWindow('/?inbox=1');
  await app.focus();
  app.postMessage('makan-inbox');
 })());
});
