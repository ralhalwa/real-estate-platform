'use client';
import type {FormEvent} from 'react';
import {LoaderCircle,AlertCircle,ArrowUpLeft} from 'lucide-react';
import type {Listing,Person,Office,OfficeMember,Language} from '@/lib/model';
import {useLocationNames} from './LocationNames';
import {listingChoices,type Area} from '@/lib/governorates';
import PhotoUpload from './PhotoUpload';

type Props={
 edit:Listing|null;busy:boolean;demo:boolean;lang:Language;canAssign:boolean;
 typeLabel:(type:string)=>string;areas:Area[];furnishingLabels:Record<string,string>;
 safeImage:(url:string)=>string;listingAgent:string;listingOffice:string;
 setListingAgent:(id:string)=>void;setListingOffice:(id:string)=>void;
 assignableAgents:Person[];assignmentOffices:Office[];allowedOfficeIds:string[];ownOffices:OfficeMember[];
 listingFormError:string;setListingFormError:(message:string)=>void;agentRequiredMessage:string;
 saveListing:(event:FormEvent<HTMLFormElement>)=>Promise<void>;
};

export default function WorkspaceListingForm(props:Props){
 const names=useLocationNames();
 const {canAssign,
  edit,busy,demo,lang,typeLabel,
  areas,furnishingLabels,safeImage,listingAgent,listingOffice,
  setListingAgent,setListingOffice,assignableAgents,assignmentOffices,allowedOfficeIds,
  ownOffices,listingFormError,setListingFormError,agentRequiredMessage,saveListing}=props;
 const t=(ar:string,en:string)=>lang==='ar'?ar:en;
 return <form className="listing-form" data-workspace onSubmit={saveListing} onChange={()=>{if(listingFormError)setListingFormError('')}} onInvalid={event=>{
 const field=event.target;
 if(!(field instanceof HTMLInputElement||field instanceof HTMLSelectElement||field instanceof HTMLTextAreaElement))return;
 if(field!==event.currentTarget.querySelector('input:invalid, select:invalid, textarea:invalid'))return;
 const label=field.closest('label')?.firstChild?.textContent?.trim();
 setListingFormError(field.name==='agent_user_id'&&agentRequiredMessage?agentRequiredMessage:label?label+' · '+field.validationMessage:field.validationMessage);
 }}>{canAssign&&<fieldset className="assignment-fields"><legend>{t('مسؤولية العقار','Property responsibility')}</legend>
  <label>{t('الوكيل المسؤول','Responsible agent')}<select name="agent_user_id" required value={listingAgent} onChange={e=>{setListingAgent(e.target.value);setListingOffice('')}}><option value="">{t('اختر وكيلاً','Select an agent')}</option>{listingAgent&&!assignableAgents.some(p=>p.id===listingAgent)&&<option value={listingAgent} disabled>{t('المالك الحالي ليس وكيلاً نشطاً؛ اختر وكيلاً','Current owner is not an active agent; choose an agent')}</option>}{assignableAgents.map(p=><option value={p.id} key={p.id}>{p.full_name||p.id}</option>)}</select></label>{!assignableAgents.length&&<p className="form-error">{t('لا يوجد وكلاء نشطون. فعّل دور وكيل لأحد المستخدمين من صفحة المستخدمين أولاً.','No active agents yet. Assign agent access to a user from People first.')}</p>}
  <label>{t('المكتب (اختياري)','Office (optional)')}<select name="office_id" value={listingOffice} onChange={e=>setListingOffice(e.target.value)} disabled={!listingAgent}><option value="">{t('عقار مستقل','Independent listing')}</option>{assignmentOffices.filter(o=>o.account_status==='active'&&allowedOfficeIds.includes(o.id)).map(o=><option value={o.id} key={o.id}>{o.name}</option>)}</select></label><p className="small-note">{t('يظهر العقار في لوحة الوكيل المحدد. يبقى ضمن العقارات العامة بعد اعتماده فقط.','This property appears in the selected agent’s workspace. It becomes publicly visible only after approval.')}</p>{edit&&<p className="small-note">{t('الاستفسارات السابقة تحتفظ بالوكيل المعيّن لها. يمكنك تغيير إسنادها من صفحة الاستفسارات.','Existing inquiries keep their assigned agent. Reassign them separately from Inquiries.')}</p>}
 </fieldset>
 }<p className="small-note">{t('يُرسل الإعلان للمراجعة قبل نشره. تعديل التفاصيل يعيد العقار إلى قائمة المراجعة.','Listings are reviewed before publication. Editing details sends a property back to review.')}</p>
  <label>{t('عنوان الإعلان','Listing title')}<input name="title" required minLength={5} maxLength={160} defaultValue={edit?.title||''}/></label>
 <div className="form-grid">
  <label>{t('المحافظة','Governorate')}<select name="city" required defaultValue={edit?.city||''}><option value="">{t('اختر المحافظة','Select governorate')}</option>{listingChoices(areas,edit?.city).map(c=><option key={c} value={c}>{names.label(c)}</option>)}</select></label>
  <label>{t('الحي أو المنطقة','Neighbourhood')}<input name="district" required minLength={2} maxLength={160} defaultValue={edit?.district||''}/></label>
  <label>{t('نوع العرض','Purpose')}<select name="purpose" defaultValue={edit?.purpose||'sale'}><option value="sale">{t('بيع','Sale')}</option><option value="rent">{t('إيجار','Rent')}</option></select></label>
  <label>{t('نوع العقار','Property type')}<select name="property_type" defaultValue={edit?.property_type||'apartment'}>{['apartment','house','villa','land','commercial'].map(k=><option value={k} key={k}>{typeLabel(k)}</option>)}</select></label>
  <label>{t('السعر','Price')}<input name="price" type="number" required min="1" max="999999999999" step="0.01" defaultValue={edit?.price||''}/></label>
  <label>{t('العملة','Currency')}<select name="currency" defaultValue={edit?.currency||'USD'}><option>USD</option><option>SYP</option></select></label>
  <label>{t('دورة الإيجار (للإيجار فقط)','Rental period (rent only)')}<select name="rent_period" defaultValue={edit?.rent_period||'month'}><option value="month">{t('شهري','Monthly')}</option><option value="year">{t('سنوي','Yearly')}</option></select></label>
  <label>{t('المساحة بالمتر المربع','Area in square metres')}<input name="area_sqm" type="number" required min="1" max="9999999" defaultValue={edit?.area_sqm||''}/></label>
  <label>{t('غرف النوم','Bedrooms')}<input name="bedrooms" type="number" min="0" max="50" defaultValue={edit?.bedrooms??0} required/></label>
  <label>{t('الحمامات','Bathrooms')}<input name="bathrooms" type="number" min="0" max="50" defaultValue={edit?.bathrooms??0} required/></label>
  <label>{t('التأثيث','Furnishing')}<select name="furnishing" defaultValue={edit?.furnishing||''}><option value="">{t('غير محدد','Not specified')}</option>{Object.entries(furnishingLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  <label>{t('متاح من','Available from')}<input name="available_from" type="date" defaultValue={edit?.available_from||''}/></label></div>{!canAssign&&!edit&&ownOffices.length>0&&
  <label>{t('المكتب (اختياري)','Office (optional)')}<select name="office_id"><option value="">{t('عقار مستقل','Independent listing')}</option>{ownOffices.map(m=><option value={m.office_id} key={m.office_id}>{assignmentOffices.find(o=>o.id===m.office_id)?.name||m.office_id}</option>)}</select></label>}
  <label>{t('وصف العقار','Description')}<textarea name="description" rows={4} aria-describedby="listing-description-hint" minLength={20} maxLength={10000} required defaultValue={edit?.description||''}/><small id="listing-description-hint">{t('٢٠ حرفاً على الأقل.','At least 20 characters.')}</small></label>
 <PhotoUpload key={edit?.id||'new'} existing={edit?edit.image_urls.map(safeImage).filter(Boolean):[]} required={!demo} arabic={lang==='ar'} disabled={busy}/>{edit&&<p className="small-note">{t('يمكنك إزالة صور محددة أو إضافة صور جديدة. احتفظ بصورة واحدة على الأقل.','Remove individual photos or add new ones. Keep at least one photo.')}</p>}{demo&&<p className="small-note">{t('في المعاينة، نستخدم صورة توضيحية بدلاً من رفع ملفاتك.','In preview mode, an illustrative image is used instead of uploading files.')}</p>}{(listingFormError||agentRequiredMessage)&&<p className="form-error listing-submit-message" role={listingFormError?'alert':'status'}>
 <AlertCircle size={16} aria-hidden="true"/>{listingFormError||agentRequiredMessage}
 </p>}<button className="button solid full" disabled={busy||(canAssign&&!assignableAgents.length)}>{busy&&<LoaderCircle size={16} className="spin"/>}{busy?t('جارٍ الحفظ…','Saving…'):t('حفظ وإرسال للمراجعة','Save & submit for review')}<ArrowUpLeft size={16}/></button>
 </form>;
}
