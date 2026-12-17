import AccountField from './AccountField';
import {useState, type FormEventHandler} from 'react';
import {Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound} from 'lucide-react';

export type AuthMode='signin'|'signup'|'reset'|'newpassword'|'confirm';
type Props={
 mode:AuthMode;
 t:(ar:string,en:string)=>string;
 mobile:boolean;
 busy:boolean;
 ready:boolean;
 error:string|[string,string];
 note:string;
 change:(mode:AuthMode)=>void;
 submit:FormEventHandler<HTMLFormElement>;
};

function AuthField({name,label,mobile,login,t,children}:Pick<Props,'mobile'|'t'> & {
 name:'name'|'email'|'password'|'confirm_password';
 label:string;
 login?:boolean;
 children?:React.ReactNode;
}){
 const [visible,setVisible]=useState(false);
 const password=name==='password'||name==='confirm_password';
 const Icon=password?LockKeyhole:name==='email'?Mail:UserRound;
 const toggle=visible?t('إخفاء كلمة المرور','Hide password'):t('إظهار كلمة المرور','Show password');
 const input=<input name={name} required dir={name==='name'?'auto':'ltr'}
  type={password&&!visible?'password':name==='email'?'email':'text'}
  autoComplete={password?(login?'current-password':'new-password'):name}
  minLength={password?8:name==='name'?2:undefined} maxLength={password?128:name==='name'?160:undefined}
  placeholder={name==='email'?'name@example.com':password?(login||mobile?'••••••••':t('٨ أحرف على الأقل','At least 8 characters')):undefined}/>;
 const reveal=<button type="button" aria-label={toggle} aria-pressed={visible} onClick={()=>setVisible(!visible)}>
  {visible?<EyeOff size={17}/>:<Eye size={17}/>}{mobile&&toggle}
 </button>;
 if(mobile)return <><label>{label}{input}</label>{login&&password&&<div className="login-options">{reveal}{children}</div>}</>;
 return <AccountField label={label} icon={Icon} action={password&&reveal}>{input}</AccountField>;
}

export default function CustomerAuthForm({mode,t,mobile,busy,ready,error,note,change,submit}:Props){
 const login=mode==='signin', signup=mode==='signup', updating=mode==='newpassword';
 const copy={
  signin:[t('سجّل الدخول إلى حسابك في مكان.','Sign in to your MAKAN account.'),t('تسجيل الدخول','Sign in')],
  signup:[t('أنشئ حسابك لحفظ العقارات والتواصل مع الوكلاء. حسابات الأعمال تُفعّل من الإدارة.','Save homes and contact agents. An administrator assigns business access.'),t('إنشاء الحساب','Create account')],
  reset:[t('أدخل بريد حسابك لإرسال رابط الاستعادة.','Enter your account email and we’ll send you a reset link.'),t('إرسال رابط الاستعادة','Send reset link')],
  confirm:[t('أدخل بريدك الإلكتروني لإرسال رابط تأكيد جديد.','Enter your email to receive a new confirmation link.'),t('إعادة إرسال رسالة التأكيد','Resend confirmation email')],
  newpassword:[ready?t('اختر كلمة مرور من ٨ أحرف على الأقل وأكّدها.','Choose a password of at least 8 characters, then confirm it.'):t('جاري التحقق من رابط الاستعادة…','Verifying your reset link…'),t('حفظ كلمة المرور','Save password')]
 }[mode];
 const forgot=login&&<button className="text-btn auth-forgot" type="button" onClick={()=>change('reset')}>{t('نسيت كلمة المرور؟','Forgot password?')}</button>;
 const field={mobile,t};
 return <form className="auth-form" onSubmit={submit}>
  <p role={updating?'status':undefined}>{copy[0]}</p>
  {signup&&<AuthField {...field} name="name" label={t('الاسم الكامل','Full name')}/>}
  {!updating&&<AuthField {...field} name="email" label={t('البريد الإلكتروني','Email')}/>}
  {(login||signup||updating)&&<AuthField {...field} name="password" login={login} label={updating?t('كلمة المرور الجديدة','New password'):t('كلمة المرور','Password')}>{forgot}</AuthField>}
  {!mobile&&forgot}
  {updating&&<AuthField {...field} name="confirm_password" label={t('تأكيد كلمة المرور الجديدة','Confirm new password')}/>}
  {error&&<p className="form-error" role="alert">{Array.isArray(error)?t(...error):error}</p>}
  {note&&<p className="message success" role="status">{note}</p>}
  <button type="submit" className="button solid full" disabled={busy||(updating&&!ready)}>{busy&&<LoaderCircle size={16} className="spin"/>}{copy[1]}</button>
  {login&&<button type="button" className="text-btn" onClick={()=>change('confirm')}>{t('إعادة إرسال تأكيد البريد','Resend confirmation email')}</button>}
  {!updating&&<div className="auth-switch">{login?t('ليس لديك حساب؟','New here?'):signup?t('لديك حساب؟','Already have an account?'):null}
   <button type="button" className="text-btn" onClick={()=>change(login?'signup':'signin')}>{login?t('إنشاء حساب','Create an account'):signup?t('تسجيل الدخول','Sign in'):t('العودة لتسجيل الدخول','Back to sign in')}</button>
  </div>}
 </form>;
}
