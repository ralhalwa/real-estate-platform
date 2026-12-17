'use client';
import {useEffect,useRef,useState} from 'react';
import {CustomerHeading,CustomerDialogHeading} from './CustomerUi';
import AccountField from "./AccountField";
import {Phone,Building2,Camera,Check,CheckCircle2,ChevronRight,Globe,KeyRound,Landmark,LogOut,Mail,Pencil,ShieldCheck,UserRound} from 'lucide-react';
import type {Office,OfficeMember,Person,Language} from '@/lib/model';

type Props={roleLabel:string;customer?:React.ReactNode;
 lang:Language;demo:boolean;person:Person;email:string;photo?:string|null;
 offices:Office[];members:OfficeMember[];busy:boolean;language:(lang:Language)=>void;
 save:(name:string,phone:string)=>Promise<void>;picture:(file:File|null)=>Promise<void>;
 reset:()=>Promise<void>;exit:()=>void;
};
type Mode='edit'|'confirm'|'photo'|'remove'|'reset'|'sent'|'language';
export default function WorkspaceSettings(p:Props){
 const {person,photo,email,demo,busy}=p;
 const ar=p.lang==='ar',t=(a:string,b:string)=>ar?a:b;
 const [mode,setMode]=useState<Mode>('edit'),[name,setName]=useState(''),[phone,setPhone]=useState('');
 const [file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[error,fail]=useState('');
 const [language,choose]=useState(p.lang),[saving,setSaving]=useState(false);
 const modal=useRef<HTMLDialogElement>(null),picker=useRef<HTMLInputElement>(null);
 const locked=busy||saving;
 const fullName=person.full_name||p.roleLabel;
 const initials=fullName.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
 const titles={edit:t('تعديل المعلومات الشخصية','Edit personal information'),confirm:t('حفظ التغييرات؟','Save changes?'),
  photo:t('صورة الملف الشخصي','Profile photo'),remove:t('إزالة الصورة؟','Remove profile photo?'),
  reset:t('إعادة تعيين كلمة المرور','Reset password'),sent:demo?t('معاينة الاستعادة','Reset preview'):t('تحقق من بريدك','Check your inbox'),
  language:t('لغة العرض','Display language')};
 const save=t('حفظ التغييرات','Save changes'),remove=t('إزالة الصورة','Remove photo'),done=t('تم','Done');
 const submitLabel={edit:t('مراجعة التغييرات','Review changes'),confirm:save,photo:t('حفظ الصورة','Save photo'),remove,
  reset:demo?t('معاينة الاستعادة','Preview reset'):t('إرسال رابط الاستعادة','Send reset link'),sent:done,language:save};
 const first=t('الاسم الكامل','Full name'),tel=t('رقم الهاتف','Phone number'),missing=t('غير مضاف','Not provided');
 const noChange=name.trim()===person.full_name&&phone.trim()===(person.phone||'');
 const positions:Record<string,string>={manager:t('مدير المكتب','Office manager'),staff:t('موظف مكتب','Office staff'),agent:t('وكيل المكتب','Office agent')};
 useEffect(()=>{
  if(!file){setPreview('');return}
  const url=URL.createObjectURL(file);setPreview(url);
  return ()=>URL.revokeObjectURL(url)
 },[file]);
 function open(next:Mode){
  setName(person.full_name||'');setPhone(person.phone||'');choose(p.lang);
  setMode(next);setFile(null);fail('');requestAnimationFrame(()=>{if(modal.current&&!modal.current.open)modal.current.showModal()})
 }
 function close(){if(!locked)modal.current?.close()}
 function pick(item?:File){
  if(!item)return;
  if(!item.size||item.size>5242880||!['image/png','image/jpeg','image/webp'].includes(item.type)){
   fail(t('اختر صورة JPG أو PNG أو WebP حتى ٥ ميغابايت.','Choose a JPG, PNG or WebP image up to 5 MB.'));return
  }
  fail('');setFile(item)
 }
 async function submit(){
  if(locked)return;
  fail('');
  if(mode==='edit'){
   if(name.trim().length<2){fail(t('أدخل حرفين على الأقل.','Enter at least two characters.'));return}
   setMode('confirm');return
  }
  setSaving(true);
  try{
   if(mode==='confirm')await p.save(name.trim(),phone.trim());
   if(mode==='photo'&&file)await p.picture(file);
   if(mode==='remove')await p.picture(null);
   if(mode==='reset'){if(!demo)await p.reset();setMode('sent');return}
   if(mode==='language')p.language(language);
   modal.current?.close()
  }catch(e){fail(e instanceof Error?e.message:t('تعذر الحفظ','Could not save changes.'))}
  finally{setSaving(false)}
 }
 function avatar(src?:string|null){return <span className="as-avatar">{src?<img src={src} alt="" onError={()=>{if(file){setFile(null);fail(t('تعذّر عرض الصورة','Unable to preview this image.'))}}}/>:initials}</span>}
 const photoButton=<button className="as-photo" disabled={locked} aria-label={titles.photo} onClick={()=>open('photo')}>{avatar(photo)}<span><Camera size={16}/></span></button>;
 const arrow=<ChevronRight size={17}/>;
 const facts=(n:string,number:string)=><div className="as-facts"><div><small>{first}</small><strong dir="auto">{n}</strong></div><div><small>{tel}</small><strong><bdi>{number||missing}</bdi></strong></div></div>;
 return <div className="pd as-page">
 {p.customer?<><CustomerHeading title={t('حسابي','Account')} description={t('إدارة ملفك الشخصي والأمان وتفضيلات العرض.','Manage your profile, security and preferences.')}/>
 <div className="cw-account-grid"><div className="pd-card cw-identity">
 {photoButton}
 <h2 dir="auto">{fullName}</h2><p dir="ltr">{email}</p>
 <button className="ao-add" onClick={()=>open('edit')}>{t('تعديل الملف','Edit profile')}<Pencil size={17}/></button>
 {p.customer}</div>
 <div className="pd-card cw-preferences">{([
 ['edit',UserRound,t('المعلومات الشخصية','Personal information'),t('الاسم والبريد ورقم الهاتف','Name, email and phone number')],
 ['reset',ShieldCheck,t('الأمان','Security'),t('إعادة تعيين كلمة المرور','Reset your password')],
 ['language',Globe,t('اللغة','Language'),ar?'العربية':'English']
 ] as const).map(([action,Icon,title,sub])=><button className="as-action" key={action} disabled={locked||(action==='reset'&&!email)} onClick={()=>open(action)}><span><Icon/></span><span><strong>{title}</strong><small>{sub}</small></span><ChevronRight/></button>)}
 <button className="as-action as-exit" disabled={locked} onClick={p.exit}><span><LogOut/></span><strong>{demo?t('إنهاء المعاينة','Exit preview'):t('خروج','Sign out')}</strong></button>
 </div></div></>:<>
 <div className="ao-heading"><div><h1>{t('الإعدادات','Settings')}</h1><p>{t('إدارة ملفك الشخصي والأمان وتفضيلات العرض.','Manage your profile, security and display preferences.')}</p></div></div>
 <div className="pd-layout"><div>
 <div className="pd-card">
 <div className="as-identity">{photoButton}
 <div><h2 dir="auto">{fullName}</h2><p>{p.roleLabel}</p></div>
 <span className={'ap-tag '+(person.account_status==='active'?'approved':'suspended')}>{person.account_status==='active'?t('نشط','Active'):t('موقوف','Suspended')}</span></div>
 <div className="pd-line"><h2><UserRound size={18}/>{t('المعلومات الشخصية','Personal information')}</h2>
 <button className="pd-button" disabled={locked} onClick={()=>open('edit')}><Pencil size={15}/>{t('تعديل','Edit')}</button></div>
 {facts(fullName,person.phone)}
 <div className="as-facts"><div><small>{t('البريد الإلكتروني','Email address')}</small><strong><bdi>{email||missing}</bdi></strong></div>
 <div><small>{t('تاريخ التسجيل','Member since')}</small><strong>{new Date(person.created_at).toLocaleDateString(ar?'ar':'en-GB',{dateStyle:'medium'})}</strong></div></div>
 </div>
 <div className="pd-card"><h2><Landmark size={18}/>{t('المكتب والفريق','Office & team')}</h2>
 {p.members.map(m=>{
 const office=p.offices.find(o=>o.id===m.office_id);
 return <div className="as-office" key={m.office_id}><Building2 size={18}/><div><strong>{office?.name||t('مكتب معيّن','Assigned office')} {office?.verification_status==='verified'&&<CheckCircle2 size={14}/>}</strong>
 <small>{positions[m.office_role]}{m.membership_status!=='active'&&t(' · عضوية غير نشطة',' · Inactive membership')}{office&&office.account_status!=='active'&&t(' · مكتب موقوف',' · Office suspended')}</small></div></div>
 })}
 {!p.members.length&&<p className="pd-desc">{t('ليس لديك عضوية مكتب حالياً.','You’re not a member of an office yet.')}</p>}</div>
 </div><div>
 <div className="pd-card"><h2><ShieldCheck size={19}/>{t('الأمان','Security')}</h2>
 <button className="as-action" onClick={()=>open('reset')} disabled={locked||!email}><span><KeyRound size={18}/></span><span><strong>{titles.reset}</strong><small>{t('استلم رابط الاستعادة عبر البريد الإلكتروني.','Get a reset link by email.')}</small></span>{arrow}</button>
 <button className="as-action as-exit" disabled={locked} onClick={p.exit}><span><LogOut size={18}/></span><span><strong>{demo?t('إنهاء المعاينة','Exit preview'):t('تسجيل الخروج','Sign out')}</strong><small>{demo?t('العودة إلى صفحة تسجيل الدخول.','Leave the sample workspace.'):t('إنهاء جلسة مكان.','End your MAKAN session.')}</small></span>{arrow}</button></div>
 <div className="pd-card"><h2><Globe size={18}/>{t('التفضيلات','Preferences')}</h2><button className="as-action" onClick={()=>open('language')}><span><Globe size={18}/></span><span><strong>{titles.language}</strong><small>{ar?'العربية':'English'}</small></span>{arrow}</button></div>
 </div></div>
 </>}
 <dialog ref={modal} aria-label={titles[mode]} className="pd-confirm" onClose={()=>{setFile(null);fail('')}} onCancel={e=>{if(locked)e.preventDefault()}} onClick={e=>{if(e.target===modal.current)close()}}>
 <form onSubmit={e=>{e.preventDefault();void submit()}}>
 <CustomerDialogHeading title={titles[mode]} closeLabel={t('إغلاق','Close')} close={close} locked={locked}/>
 {mode==='edit'&&<><AccountField label={first} icon={UserRound}><input required name="name" maxLength={160} autoComplete="name" value={name} onChange={e=>{setName(e.target.value);fail('')}}/></AccountField>
 {p.customer&&<AccountField label={t('البريد الإلكتروني','Email address')} icon={Mail}><input readOnly dir="ltr" type="text" value={email||missing}/></AccountField>}
 <AccountField label={tel} icon={Phone}><input type="tel" dir="ltr" autoComplete="tel" name="phone" maxLength={40} value={phone} onChange={e=>setPhone(e.target.value)}/></AccountField></>}
 {mode==='confirm'&&<><p>{t('ستُحفظ هذه المعلومات في حسابك.','These details will appear on your MAKAN profile.')}</p>{facts(name.trim(),phone.trim())}</>}
 {mode==='photo'&&<div className="as-picker">
 {avatar(preview||photo)}<input hidden ref={picker} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{pick(e.target.files?.[0]);e.target.value=''}}/>
 <button type="button" className="pd-button" disabled={locked} onClick={()=>picker.current?.click()}><Camera size={16}/>{photo||file?t('تغيير الصورة','Change photo'):t('اختيار صورة','Choose photo')}</button>
 <small>{t('JPG أو PNG أو WebP حتى ٥ ميغابايت','JPG, PNG or WebP · Up to 5 MB')}</small>
 {photo&&<button type="button" className="as-remove" disabled={locked} onClick={()=>{fail('');setMode('remove')}}>{remove}</button>}</div>}
 {mode==='remove'&&<p>{t('ستظهر الأحرف الأولى من اسمك بدلاً من الصورة.','Your initials will replace your profile photo.')}</p>}
 {mode==='language'&&<label>{t('اللغة','Language')}<select value={language} onChange={e=>choose(e.target.value as Language)}><option value="en">English</option><option value="ar">العربية</option></select></label>}
 {mode==='reset'&&<><p>{demo?t('معاينة فقط. لن يتم إرسال بريد إلكتروني.','Preview only. No email will be sent.'):t('سنرسل رابطاً لاختيار كلمة مرور جديدة إلى بريد حسابك.','We’ll send a link to your account email so you can choose a new password.')}</p><div className="as-email"><Mail size={17}/><bdi>{email}</bdi></div></>}
 {mode==='sent'&&<p role="status">{demo?t('في الحساب الفعلي، افتح رابط البريد لاختيار كلمة مرور جديدة. لم يتم إرسال بريد.','On a live account, open the email link to choose a new password. No email was sent in preview.'):t('تحقق من بريدك واتبع رابط استعادة كلمة المرور.','Check your inbox and follow the password reset link.')}</p>}
 {error&&<p role="alert">{error}</p>}
 <div className="pd-line">
 {mode!=='sent'&&<button type="button" className="pd-button" disabled={locked} onClick={()=>{fail('');if(mode==='confirm')setMode('edit');else if(mode==='remove')setMode('photo');else close()}}>{mode==='confirm'?t('رجوع','Back'):t('إلغاء','Cancel')}</button>}
 <button className={'pd-button '+(mode==='remove'?'pd-danger':'pd-primary')} disabled={locked||(mode==='edit'&&noChange)||(mode==='photo'&&!file)||(mode==='language'&&language===p.lang)}>{mode==='confirm'&&<Check size={16}/>}{locked?t('لحظة…','Please wait…'):submitLabel[mode]}</button>
 </div></form></dialog>
 </div>
}
