'use client';
import {useState,type FormEvent} from 'react';
import type {Person,Office,OfficeMember,Language} from '@/lib/model';
export default function UserEditor({preview=false,teamMode=false,officeId,person,offices,members,admin,lang,busy,onSave}:{preview?:boolean;teamMode?:boolean;officeId?:string|null;person:Person|null;offices:Office[];members:OfficeMember[];admin:boolean;lang:Language;busy:boolean;onSave:(e:FormEvent<HTMLFormElement>)=>void}){
 const t=(ar:string,en:string)=>lang==='ar'?ar:en;const links=person?members.filter(m=>m.user_id===person.id&&(!officeId||m.office_id===officeId)):[];const available=person&&!admin?offices.filter(o=>links.some(m=>m.office_id===o.id)):offices;
 const [office,choose]=useState(officeId||'');
 const membership=links.find(m=>m.office_id===office);
 const contactOnly=!!person&&admin&&!teamMode;
 const independent=!office&&!teamMode&&admin;
 return <form className="user-editor-form" onSubmit={onSave}>
 <p>{preview&&!person?t('معاينة فقط. لن يتم إرسال بريد إلكتروني.','Preview only. No email will be sent.'):
 contactOnly?t('تعديل معلومات التواصل فقط. تُدار الصلاحيات والعضويات من صفحة المستخدم.','Update contact details here. Manage permissions and memberships on the user’s page.'):
 person?t('حدّث بيانات التواصل وعضوية المكتب.','Update contact details and office membership.'):t('سيتلقى المستخدم دعوة بالبريد لتعيين كلمة مروره.','The user receives an email invitation to set their own password.')}</p>
 <label>{t('الاسم الكامل','Full name')}<input name="full_name" defaultValue={person?.full_name||''} required minLength={2} maxLength={160}/></label>
 {!person&&<label>{t('البريد الإلكتروني','Email')}<input name="email" type="email" required dir="ltr" autoComplete="off"/></label>}
 <label>{t('رقم الهاتف','Phone')}<input name="phone" type="tel" defaultValue={person?.phone||''} maxLength={40}/></label>
 {!contactOnly&&<>
 <label>{t('المكتب','Office')}<select name="office_id" disabled={!!officeId} required={!admin||teamMode} value={office} onChange={e=>choose(e.target.value)}>
 <option value="">{admin&&!teamMode?t('حساب مستقل','Independent account'):t('اختر مكتباً','Select office')}</option>
 {available.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
 <label>{independent?t('نوع الحساب','Account type'):t('الوظيفة','Position')}<select key={office} name="office_role" defaultValue={membership?.office_role||(independent?'standard':'staff')}>
 {independent?<option value="standard">{t('حساب شخصي','Personal account')}</option>:<option value="staff">{t('موظف مكتب','Office staff')}</option>}
 <option value="agent">{t('وكيل','Agent')}</option>
 {admin&&!independent&&<option value="manager">{t('مدير مكتب','Office manager')}</option>}</select></label>
 {person&&<label>{t('حالة العضوية','Membership status')}<select key={office} name="membership_status" defaultValue={membership?.membership_status||'active'}><option value="active">{t('نشطة','Active')}</option><option value="suspended">{t('موقوفة','Suspended')}</option></select></label>}
 </>}
 <button className="button solid full" disabled={busy}>{busy?t('جاري الحفظ…','Saving…'):person?t('حفظ التغييرات','Save changes'):preview?t('معاينة الدعوة','Preview invitation'):t('إنشاء وإرسال دعوة','Create & send invitation')}</button></form>;
}
