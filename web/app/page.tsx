'use client';
import {useState,useEffect,useCallback,useRef,useId,type FormEvent} from 'react';
import type {User} from '@supabase/supabase-js';
import CustomerLegal, {LegalSections} from '@/components/CustomerLegal';
import CustomerAuthForm, {type AuthMode} from '@/components/CustomerAuthForm';
import CustomerProperty from '@/components/CustomerProperty';
import InquiryForm from '@/components/InquiryForm';
import {SiteHeader,SiteFooter,CustomerCatalog,CustomerInquiries} from '@/components/CustomerWebsite';
import MobileFilters,{defaults} from '@/components/MobileFilters';
import MobileCollection from "@/components/MobileCollection";
import {forgetPhone,usePushInbox} from "@/components/PhoneAlerts";
import WorkspaceInquiries from "@/components/WorkspaceInquiries";
import WorkspaceProperty from "@/components/WorkspaceProperty";
import WorkspaceProperties,{initialInventory} from "@/components/WorkspaceProperties";
import WorkspaceDashboard from "@/components/WorkspaceDashboard";
import {adminPreview} from "@/lib/admin-preview";
import MobileAlerts,{useMobileAlerts} from "@/components/MobileAlerts";
import {Bell,Camera,Send,KeyRound,EyeOff,Compass,ChevronRight,Share2,MessageCircle,ArrowUpLeft,ArrowUpRight,ArrowLeft,ArrowRight,Search,MapPin,BedDouble,Bath,Maximize,Armchair,CalendarDays,Clock3,Heart,Check,CheckCheck,ChevronDown,Plus,X,Menu,LogOut,LayoutGrid,Building2,Users,Inbox,Settings,Globe,RefreshCw,ShieldCheck,Upload,CheckCircle2,AlertCircle,SlidersHorizontal,Mail,Phone,ArrowDown,Home,Eye,FileText,Download,LoaderCircle,UserRound} from 'lucide-react';
import {supabase,authReturn,resolveMobileAuthReturn} from '@/lib/supabase';
import {mobileCustomer,listenForMobileAuth,customerAuthOrigin} from '@/lib/mobile-customer';
import {fetchWorkspace,workspaceRequests} from '@/lib/workspace-loader';
import {accountChanged} from '@/lib/request-cache.mjs';
import {authRedirect,cleanAuthReturn,resolveRecovery,resolveConfirmation,resolveInvitation} from '@/lib/auth-return.mjs';
import MakanAvatar from '@/components/MakanAvatar';
import UserEditor from '@/components/UserEditor';
import PeoplePanel from '@/components/PeoplePanel';
import WorkspaceSettings from '@/components/WorkspaceSettings';
import AdminLocations from '@/components/AdminLocations';
import {OfficeImagePicker} from '@/components/OfficeImage';
import {LocationContext} from '@/components/LocationNames';
import {locationNames,type Area} from '@/lib/governorates';
import WorkspaceOffices from "@/components/WorkspaceOffices";
import CustomerInquiry from '@/components/CustomerInquiry';
import PropertyGallery from '@/components/PropertyGallery';
import WorkspaceListingForm from '@/components/WorkspaceListingForm';
import {signInDestination} from '@/lib/sign-in-destination.mjs';
import {personalCollections,togglePreviewFavorite} from '@/lib/personal-collections.mjs';
import {canWorkInquiry,inquiryAssignmentOptions} from '@/lib/inquiry-scope.mjs';
import AccountAffiliations from '@/components/AccountAffiliations';
import {listingsForWorkspace,eligibleAgents,agentOfficeIds} from '@/lib/workspace-scope.mjs';
import {cities,demoListings,demoLeads,canManage,isSchemaMissing,type Listing,type Furnishing,type Lead,type Person,type Office,type OfficeMember,type Review,type Language} from '@/lib/model';

type View='home'|'dashboard'|'privacy'|'terms';
type Panel='explore'|'favorites'|'overview'|'listings'|'leads'|'people'|'offices'|'locations'|'settings';
type WorkspaceConfirmation={title:string;description:string;label:string;danger?:boolean;run:()=>Promise<void>};

const cloneDemo=()=>structuredClone(demoListings);
const demoPeople:Person[]=[{id:'demo-agent',full_name:'سارة أحمد',phone:'',account_status:'active',created_at:'2026-10-25T08:00:00Z'},{id:'demo-agent-2',full_name:'عمر خالد',phone:'',account_status:'active',created_at:'2026-10-25T08:00:00Z'}];
const leadStatuses=['new','accepted','rejected','contacted','interested','scheduled_visit','closed','lost'];
function MobileBrandCover(){return <div className="member-cover" aria-hidden="true"/>}
function MakanLogo(){return <img className="makan-logo" src="/makan-logo.svg" alt="MAKAN Property Solutions" width="137" height="54"/>}
function Modal({title,children,onClose,wide=false,authDialog=false,closeLabel='Close'}:{title:string;children:React.ReactNode;onClose:()=>void;wide?:boolean;authDialog?:boolean;closeLabel?:string}){
 const ref=useRef<HTMLDialogElement>(null);
 const titleId=useId();
 useEffect(()=>{
  ref.current?.showModal();
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  return()=>{document.body.style.overflow=previousOverflow};
 },[]);
 return <dialog ref={ref} aria-labelledby={titleId} className={'dialog'+(wide?' wide':'')+(authDialog?' makan-auth':'')} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div className={'dialog-head'+(authDialog?' makan-pattern':'')}>
   <div>{authDialog&&<MakanLogo/>}<h2 id={titleId}>{title}</h2></div>
   <button className="icon-btn" aria-label={closeLabel} onClick={onClose}><X size={20}/></button>
  </div>
  {children}
 </dialog>
}
function price(l:Listing,lang:Language){return new Intl.NumberFormat(lang==='ar'?'ar-SY':'en-US',{maximumFractionDigits:0}).format(l.price)+' '+(l.currency==='USD'?'$':lang==='ar'?'ل.س':'SYP')}
function date(s:string,lang:Language){return new Intl.DateTimeFormat(lang==='ar'?'ar-SY':'en-GB',{day:'numeric',month:'short'}).format(new Date(s))}
function safeImage(url:string|undefined){if(!url)return '';try{const u=new URL(url,'https://local.invalid');return u.protocol==='https:'||u.origin==='https://local.invalid'?url:''}catch{return ''}}

export default function Makan(){
 const [lang,setLang]=useState<Language>('ar');const t=(ar:string,en:string)=>lang==='ar'?ar:en;
 const [teamAction,setTeamAction]=useState(false);const [teamOfficeId,setTeamOfficeId]=useState<string|null>(null);const [userEditor,setUserEditor]=useState<Person|null|false>(false);const [removeUser,setRemoveUser]=useState<Person|null>(null);const [userActionError,setUserActionError]=useState('');
 const [workspaceView,setWorkspaceView]=useState<'personal'|'office'>('personal');const [view,setView]=useState<View>(mobileCustomer?'dashboard':'home');const [requestedPanel,setPanel]=useState<Panel>('overview');const [mobileNav,setMobileNav]=useState(false);const [workspaceCollapsed,setWorkspaceCollapsed]=useState(false);
 const toggleWorkspaceSidebar=()=>setWorkspaceCollapsed(value=>!value);
 const pendingCustomerPanel=useRef<Panel|null>(null);
 const [usersVisit,setUsersVisit]=useState(0);
 const [directoryMatch,setDirectoryMatch]=useState('');
 const identityRef=useRef<string|null|undefined>(undefined);const loadSequence=useRef(0);const [dataReady,setDataReady]=useState(false);
 const [user,setUser]=useState<User|null>(null);const [authReady,setAuthReady]=useState(false);const [roles,setRoles]=useState<string[]>([]);const [members,setMembers]=useState<OfficeMember[]>([]);const [profile,setProfile]=useState<Person|null>(null);
 const [live,setLive]=useState<Listing[]>([]);const [demo,setDemo]=useState(false);const [samples,setSamples]=useState<Listing[]>(cloneDemo);const [leads,setLeads]=useState<Lead[]>([]);const [sampleLeads,setSampleLeads]=useState<Lead[]>(structuredClone(demoLeads));const [people,setPeople]=useState<Person[]>([]);const [offices,setOffices]=useState<Office[]>([]);const [allRoles,setAllRoles]=useState<{user_id:string;role:string}[]>([]);const [allMembers,setAllMembers]=useState<OfficeMember[]>([]);const [locations,setLocations]=useState<Area[]>([]);
 const [sampleAreas,setSampleAreas]=useState<Area[]>(()=>cities.map(name=>({id:name,name,enabled:true,location_type:'governorate'})));
 const areas=demo?sampleAreas:locations;
 const names=locationNames(areas,lang);
 const [previewReviews,setPreviewReviews]=useState<Review[]>([]);const [reviews,setReviews]=useState<Review[]>([]);
 const [confirmation,setConfirmation]=useState<WorkspaceConfirmation|null>(null);
 const [schemaMissing,setSchemaMissing]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
 const [auth,setAuth]=useState<AuthMode|null>(null);const [recoveryReady,setRecoveryReady]=useState(false);const [authError,setAuthError]=useState<string|[string,string]>('');const [authNote,setAuthNote]=useState('');const [propertyPageId,setPropertyPageId]=useState<string|null>(null);const [edit,setEdit]=useState<Listing|null|false>(false);const [listingAgent,setListingAgent]=useState('');const [listingOffice,setListingOffice]=useState('');const [reviewNote,setReviewNote]=useState('');const [saved,setSaved]=useState<string[]>([]);const [sampleSaved,setSampleSaved]=useState<Record<string,string[]>>({});const [inquiryTab,setInquiryTab]=useState<'received'|'sent'>('received');const [leadDetail,setLeadDetail]=useState<Lead|null>(null);const [notes,setNotes]=useState<{id:string;note:string;created_at:string}[]>([]);
 const [purpose,setPurpose]=useState('all');const [city,setCity]=useState('all');const [kind,setKind]=useState('all');const [query,setQuery]=useState('');const [maxPrice,setMaxPrice]=useState('');const [currency,setCurrency]=useState('all');const [sort,setSort]=useState('newest');const [inventory,setInventory]=useState(initialInventory);const [status,setStatus]=useState('all');const [onlySaved,setOnlySaved]=useState(false);const [filtersOpen,setFiltersOpen]=useState(false);const [demoRole,setDemoRole]=useState('admin');
 const admin=!mobileCustomer&&(demo?demoRole==='admin':roles.includes('admin'));const staff=!mobileCustomer&&(demo?demoRole!=='customer':canManage(roles,members));const active=profile?.account_status!=='suspended';const officeManager=!mobileCustomer&&(demo?demoRole==='office':members.some(m=>m.office_role==='manager'&&m.membership_status==='active'));
 const furnishingLabels:Record<Furnishing,string>={furnished:t('مفروش','Furnished'),partly_furnished:t('مفروش جزئياً','Partly furnished'),unfurnished:t('غير مفروش','Unfurnished')};
 const listingDate=(value?:string|null)=>{
  if(!value)return t('غير محدد','Not specified');
  const parsed=new Date(value);
  if(Number.isNaN(parsed.valueOf()))return t('غير محدد','Not specified');
  return new Intl.DateTimeFormat(lang==='ar'?'ar-SY':'en-GB',{dateStyle:'medium',timeZone:value.length===10?'UTC':'Asia/Damascus'}).format(parsed);
 };
 const notify=(s:string)=>setNotice(s);
 const [signingInId,setSigningInId]=useState<string|null>(null);
 const [personalPanel,setPersonalPanel]=useState<Panel|null>(null);
 function showPersonalTab(tab:Panel,id?:string){
  setPersonalPanel(tab);setPropertyPageId(id||null);setView('dashboard');setLeadDetail(null);
  window.location.hash='personal/'+tab+(id?'/property/'+id:'');
  window.scrollTo({top:0,behavior:'instant'});
 }
 const go=(v:View)=>{setPersonalPanel(null);setView(v);setMobileNav(false);setPropertyPageId(null);window.location.hash=v==='home'?'':v;window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})};
 useEffect(()=>{
  if(localStorage.getItem('bayt-language')==='en')setLang('en');
  const onHash=()=>{
   const hash=window.location.hash.slice(1);
   const personal=!mobileCustomer&&/^personal\/(explore|favorites|leads|settings)(?:\/property\/([a-z0-9-]+))?$/i.exec(hash);
   setPersonalPanel(personal?personal[1].toLowerCase() as Panel:null);
   if(personal){setView('dashboard');setPropertyPageId(personal[2]||null);return}
   const propertyRoute=/^dashboard\/property\/([a-z0-9-]+)$/i.exec(hash);
   setPropertyPageId(propertyRoute?.[1]||null);
   if(propertyRoute){
    setView('dashboard');
   }else if(hash==='browse'||hash==='about'){
    const destination=hash==='browse'?'dashboard':'home';
    window.history.replaceState(window.history.state,'',destination==='dashboard'?'#dashboard':window.location.pathname+window.location.search);
    setView(destination);
   }else if(hash==='dashboard'||hash==='privacy'||hash==='terms')setView(hash);
   else if(!hash||hash==='home')setView(mobileCustomer?'dashboard':'home');
  };
  onHash();
  window.addEventListener('hashchange',onHash);
  return()=>window.removeEventListener('hashchange',onHash);
 },[]);
 useEffect(()=>listenForMobileAuth(),[]);
 useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';localStorage.setItem('bayt-language',lang)},[lang]);
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),6500);return()=>clearTimeout(id)},[notice]);
 useEffect(()=>{const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
  const nextId=session?.user.id||null;
  if(accountChanged(identityRef.current,nextId)){
   setDirectoryMatch('');
   if(!nextId)setSigningInId(null);
   const initialRestore=identityRef.current===undefined;identityRef.current=nextId;loadSequence.current++;if(!initialRestore)workspaceRequests.clear();
   setUser(session?.user||null);setOfficeForm(null);setUserEditor(false);setRemoveUser(null);setConfirmation(null);setTeamAction(false);setTeamOfficeId(null);setWorkspaceView('personal');setRoles([]);setMembers([]);setProfile(null);setLive([]);setLeads([]);setPeople([]);setOffices([]);setAllRoles([]);setAllMembers([]);setLocations([]);setSaved([]);setDataReady(false);setPanel(nextId&&pendingCustomerPanel.current||'overview');if(nextId)pendingCustomerPanel.current=null;setEdit(false);setLeadDetail(null);setNotes([]);
  }else if(event==='USER_UPDATED'){setUser(session?.user||null)}
  if(process.env.NODE_ENV==='development'&&!mobileCustomer&&event==='INITIAL_SESSION'&&!session&&['admin','agent','office','staff','customer'].includes(new URLSearchParams(location.search).get('preview')||'')){
   const params=new URLSearchParams(location.search);
   const role=params.get('preview')!,target=params.get('panel');
   if(role==='customer'){
    setSamples(cloneDemo());setSampleSaved({'demo-customer':['demo-1','demo-3','demo-4']});
    setSampleLeads(demoLeads);
    setDemoRole(role);setDemo(true);setView(location.hash.startsWith('#dashboard/property/')?'dashboard':'home');setPanel('explore');
   }else{
   const fixture=adminPreview();
   setSamples(fixture.homes);setSampleLeads(fixture.leads);setDemoRole(role);setDemo(true);setView(target||location.hash.startsWith('#dashboard')||location.hash.startsWith('#personal/')?'dashboard':'home');
   setPanel(target&&['listings','leads','offices','people','locations','settings'].includes(target)?target as Panel:'overview');
   }
   setLang(new URLSearchParams(location.search).get('lang')==='ar'?'ar':'en');
  }
  setAuthReady(true);
  if(event==='PASSWORD_RECOVERY'&&session&&!authReturn.hasError){setDemo(false);setAuthError('');setAuthNote('');setRecoveryReady(true);setAuth('newpassword')}
 });return()=>subscription.unsubscribe()},[]);
 // The recovery event can happen before React subscribes on a cold page load.
 useEffect(()=>{
  if(!authReturn.recoveryRequested&&!authReturn.inviteRequested&&!authReturn.signupRequested&&!authReturn.hasError)return;
  let cancelled=false;
  const recoveryText=(ar:string,en:string):[string,string]=>[ar,en];
  setDemo(false);setRecoveryReady(false);setAuthError('');setAuthNote('');
  if(!authReturn.recoveryRequested&&!authReturn.inviteRequested){
   setAuth(authReturn.signupRequested?'confirm':'signin');
   void (mobileCustomer?resolveMobileAuthReturn():resolveConfirmation(supabase.auth,authReturn)).then(result=>{
    if(cancelled)return;
    window.history.replaceState(window.history.state,'',cleanAuthReturn(window.location.href));
    if(result.ready){setAuth(null);go('dashboard');notify(document.documentElement.lang==='en'?'Your email has been confirmed successfully.':'تم تأكيد بريدك الإلكتروني بنجاح.')}
    else setAuthError(authReturn.signupRequested?recoveryText('تعذّر تأكيد البريد. قد يكون الرابط مستخدماً أو منتهي الصلاحية. جرّب تسجيل الدخول أو أعد إرسال رسالة التأكيد.','Could not confirm your email. The link may already be used or expired. Try signing in or resend the confirmation email.'):recoveryText('تعذّر التحقق من رابط البريد. جرّب تسجيل الدخول أو اطلب رابطاً جديداً.','Could not verify this email link. Try signing in or request a new link.'));
   }).catch(()=>{if(!cancelled){window.history.replaceState(window.history.state,'',cleanAuthReturn(window.location.href));setAuthError(recoveryText('تعذّر التحقق من تأكيد البريد. حاول تسجيل الدخول.','Could not verify email confirmation. Try signing in.'))}});
   return()=>{cancelled=true};
  }
  setAuth((authReturn.recoveryRequested||authReturn.inviteRequested)&&!authReturn.hasError?'newpassword':'reset');
  void (mobileCustomer?resolveMobileAuthReturn():authReturn.inviteRequested?resolveInvitation(supabase.auth,authReturn):resolveRecovery(supabase.auth,authReturn)).then(result=>{
   if(cancelled)return;
   window.history.replaceState(window.history.state,'',cleanAuthReturn(window.location.href));
   setRecoveryReady(result.ready);
   if(result.ready&&(authReturn.recoveryRequested||authReturn.inviteRequested)){setAuth('newpassword')}
   else{setAuth('reset');setAuthError(recoveryText('رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رسالة جديدة واستخدم أحدث رابط.','This reset link is invalid or has expired. Request a new email and use its latest link.'))}
  }).catch(()=>{
   if(cancelled)return;
   window.history.replaceState(window.history.state,'',cleanAuthReturn(window.location.href));
   setAuth('reset');setAuthError(recoveryText('تعذّر التحقق من رابط الاستعادة. اطلب رسالة جديدة وحاول مرة أخرى.','Could not verify the reset link. Request a new email and try again.'));
  });
  return()=>{cancelled=true};
 // Callback intent is captured once, before the auth client reads the URL.
 },[]);
 const load=useCallback(async(force=true)=>{
  const id=user?.id||null;const key=id||'public';const sequence=++loadSequence.current;
  setLoading(true);setError('');
  try{
   if(force)workspaceRequests.invalidate(key);
   const snapshot=await workspaceRequests.fetch(key,()=>fetchWorkspace(supabase,id,mobileCustomer));
   if(sequence!==loadSequence.current||identityRef.current!==id)return;
   setSchemaMissing(false);setLive(snapshot.listings);setProfile(snapshot.profile);setRoles(snapshot.roles);setMembers(snapshot.members);setSaved(snapshot.favorites);setLeads(snapshot.leads);setPeople(snapshot.people);setOffices(snapshot.offices);setAllRoles(snapshot.allRoles);setAllMembers(snapshot.allMembers);setLocations(snapshot.locations);setDataReady(true);return snapshot;
  }catch(e){
   if(sequence!==loadSequence.current||identityRef.current!==id)return;
   if(isSchemaMissing(e as {code?:string})){setSchemaMissing(true);setLive([]);setLeads([]);setPeople([]);setOffices([]);setAllMembers([]);setAllRoles([])}
   else setError((e as Error).message||'Connection failed');
  }finally{if(sequence===loadSequence.current&&identityRef.current===id)setLoading(false)}
 },[user?.id]);
 const avatarPath=profile?.avatar_path;
 const photoViewer=demo?undefined:user?.id;
 const [workspacePhotos,setWorkspacePhotos]=useState<{viewer:string;urls:Record<string,string>}|null>(null);
 const photoUrls=photoViewer&&workspacePhotos?.viewer===photoViewer?workspacePhotos.urls:undefined;
 const profilePhoto=photoViewer?photoUrls?.[photoViewer]:undefined;
 useEffect(()=>{
  if(!photoViewer)return;
  let disposed=false;
  const urls=new Map<string,string>();
  const paths=new Map<string,string>();
  for(const person of people){
   if(person.avatar_path)paths.set(person.id,person.avatar_path);
  }
  if(avatarPath)paths.set(photoViewer,avatarPath);
  const customerIds=[...new Set(leads.map(lead=>lead.customer_user_id))]
   .filter(id=>id!==photoViewer&&!paths.has(id));
  async function downloadPhotos(){
   if(customerIds.length){
    const {data}=await supabase.rpc('workspace_profile_photos',{user_ids:customerIds});
    if(disposed)return;
    for(const photo of data||[])paths.set(photo.user_id,photo.avatar_path);
   }
   const photos=supabase.storage.from('profile-photos');
   await Promise.all([...paths].map(async ([id,path])=>{
    const {data,error}=await photos.download(path);
    if(!disposed&&!error&&data)urls.set(id,URL.createObjectURL(data));
   }));
   if(!disposed&&photoViewer)setWorkspacePhotos({viewer:photoViewer,urls:Object.fromEntries(urls)});
  }
  void downloadPhotos();
  return()=>{
   disposed=true;
   for(const url of urls.values())URL.revokeObjectURL(url);
  };
 },[photoViewer,avatarPath,people,leads]);
 useEffect(()=>{if(authReady)void load(false);const refresh=()=>{if(authReady&&document.visibilityState==='visible')void load(false)};window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{loadSequence.current++;window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}},[authReady,load]);
 const guest=!user&&!demo;
 // Resolve a fresh login once, after memberships load. Restored sessions keep their URL.
 const pendingSignIn=!!signingInId&&signingInId===user?.id;
 useEffect(()=>{
  if(!pendingSignIn||!dataReady)return;
  setSigningInId(null);
  const destination=signInDestination(staff,mobileCustomer,!!propertyPageId);
  if(destination)go(destination);
 },[pendingSignIn,dataReady,staff,propertyPageId]);
 const customerSite=mobileCustomer||guest||pendingSignIn||view!=='dashboard'||!!personalPanel||((demo||!!user&&dataReady)&&!staff);
 const panel=!guest&&personalPanel?personalPanel:(guest&&!(mobileCustomer&&['settings','favorites','leads'].includes(requestedPanel)))||customerSite&&requestedPanel==='overview'?'explore':requestedPanel;
 const workspaceMode=view==='dashboard'&&!pendingSignIn&&!personalPanel&&staff&&(!!user||demo);
 const customerPage=view==='dashboard'&&customerSite;
 const [reveal,setReveal]=useState(false);
 function showAuth(mode:AuthMode='signin',note=''){setReveal(false);setAuthError('');setAuthNote(note);setAuth(mode)}
 async function handleAuth(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setAuthError('');setAuthNote('');const form=new FormData(e.currentTarget);const email=String(form.get('email')||'');const password=String(form.get('password')||'');try{if(auth==='signin'){const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;setSigningInId(data.user.id);setAuth(null);setDemo(false);notify(t('تم تسجيل الدخول بنجاح','Signed in successfully'))}else if(auth==='signup'){const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:String(form.get('name')||'')},emailRedirectTo:authRedirect(customerAuthOrigin(),'signup')}});if(error)throw error;if(data.session){setAuth(null);setDemo(false)}else setAuthNote(t('تحقق من بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول.','Check your email to confirm your account, then sign in.'))}else if(auth==='confirm'){const {error}=await supabase.auth.resend({type:'signup',email:email.trim(),options:{emailRedirectTo:authRedirect(customerAuthOrigin(),'signup')}});if(error)throw error;setAuthNote(t('إذا كان الحساب يحتاج للتأكيد، فستصلك رسالة جديدة. استخدم أحدث رابط.','If this account needs confirmation, a new email will be sent. Use the newest link.'))}else if(auth==='reset'){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:authRedirect(customerAuthOrigin(),'recovery')});if(error)throw error;setAuthNote(t('إذا كان الحساب موجوداً، فستصلك رسالة لاستعادة كلمة المرور.','If an account exists, you will receive a password reset email.'))}else{if(!recoveryReady)throw Error(t('افتح رابط الاستعادة من بريدك الإلكتروني أولاً.','Open the recovery link from your email first.'));if(password!==String(form.get('confirm_password')||''))throw Error(t('كلمتا المرور غير متطابقتين.','The passwords do not match.'));const {error}=await supabase.auth.updateUser({password});if(error)throw error;setRecoveryReady(false);setAuth(null);setDemo(false);go('dashboard');notify(t('تم تحديث كلمة المرور بنجاح','Your password has been updated successfully'))}}catch(e){setAuthError(mobileCustomer&&/failed to fetch|networkerror|load failed/i.test((e as Error).message)?['تعذر الاتصال بمكان. حاول مجدداً.','Couldn’t connect to MAKAN. Please try again.']:/rate.limit|too many|after.*seconds/i.test((e as Error).message)?['تم إرسال طلبات كثيرة. انتظر قليلاً ثم حاول مجدداً.','Too many email requests. Please wait before trying again.']:(e as Error).message)}finally{setBusy(false)}}
 async function signOut(){if(mobileCustomer)await forgetPhone().catch(()=>{});const {error}=await supabase.auth.signOut();if(error){notify(error.message);return}setRoles([]);setMembers([]);setProfile(null);setPanel('overview');setDemo(false);go(mobileCustomer?'dashboard':'home')}
 const isAgent=!mobileCustomer&&(demo?demoRole==='agent'||demoRole==='office':roles.includes('agent'));
 const listingAccess=admin||isAgent||officeManager;
 const profileAccess=admin?'admin':officeManager?'manager':isAgent?'agent':members.some(m=>m.office_role==='staff'&&m.membership_status==='active')||demo&&demoRole==='staff'?'staff':'standard';
 const profileAccessLabel=profileAccess==='admin'?t('مدير المنصة','Administrator'):profileAccess==='manager'?t('مدير المكتب','Office manager'):profileAccess==='agent'?t('وكيل عقاري','Agent'):profileAccess==='staff'?t('موظف مكتب','Office staff'):t('حساب شخصي','Personal account');
 const effectiveWorkspace=admin?'combined':officeManager?(isAgent?workspaceView:'office'):'personal';
 const marketplaceData=demo?samples:live;
 const [previewMembers,setPreviewMembers]=useState<OfficeMember[]>(()=>[{office_id:'demo-office',user_id:'demo-manager',office_role:'manager',membership_status:'active'},{office_id:'demo-office',user_id:'demo-staff',office_role:'staff',membership_status:'active'},{office_id:'demo-office',user_id:'demo-agent',office_role:'agent',membership_status:'active'},{office_id:'demo-office',user_id:'demo-agent-2',office_role:'agent',membership_status:'active'}]);
 const [previewOffices,setPreviewOffices]=useState<Office[]>([
  {id:'demo-office',name:'Al Dar Realty',verification_status:'verified',account_status:'active'},
  {id:'demo-second',name:'Jasmine Properties',verification_status:'pending',account_status:'active'}
 ]);
 const [previewRoles,setPreviewRoles]=useState(()=>[...demoPeople.map(u=>({user_id:u.id,role:'agent'})),{user_id:'demo-admin',role:'admin'}]);
 const [previewPeople,setPreviewPeople]=useState<Person[]>([...demoPeople,
  {id:'demo-admin',full_name:'Reem Hussain',phone:'',account_status:'active',created_at:'2026-08-14T09:00:00Z'},
  {id:'demo-inactive',full_name:'Nadia Abbas',phone:'',account_status:'suspended',created_at:'2026-09-18T09:00:00Z'},...['Noor Ali','Reem Hassan','Kareem Saleh'].map((full_name,i)=>({
  id:['demo-manager','demo-staff','demo-available'][i],full_name,phone:'',account_status:'active',created_at:'2026-10-25T08:00:00Z'
 }))]);
 const [officeForm,setOfficeForm]=useState<'new'|'link'|Office|null>(null);
 const workspaceMemberships:OfficeMember[]=demo?previewMembers:members;
 const workspaceData=listingsForWorkspace(marketplaceData,{userId:demo?(demoRole==='office'?'demo-manager':demoRole==='staff'?'demo-staff':'demo-agent'):user?.id||null,roles:demo?(demoRole==='admin'?['admin']:demoRole==='agent'||demoRole==='office'?['agent']:[]):roles,memberships:demo?(demoRole==='office'?workspaceMemberships.filter(m=>m.user_id==='demo-manager'):[]):workspaceMemberships,mode:effectiveWorkspace}) as Listing[];
 const data=view==='dashboard'?workspaceData:marketplaceData;
 const propertyPage=view==='dashboard'&&!!propertyPageId;
 const selected=propertyPage?marketplaceData.find(listing=>listing.id===propertyPageId&&(!personalPanel||listing.approval_status==='approved'))||null:null;
 const listingAgentId=selected?.agent_user_id;
 const selectedListingId=selected?.id;
 const selectedListingUpdatedAt=selected?.updated_at;
 const listingViewerId=demo?undefined:user?.id;
 const [listingContact,setListingContact]=useState<{
  listingId:string;viewerId:string;agentId:string;updatedAt?:string|null;
  name:string;office:string|null;photo?:string;
 }|null>(null);
 useEffect(()=>{
  if(!selectedListingId||!listingAgentId||!listingViewerId)return;
  let disposed=false;
  let photo:string|undefined;
  async function loadContact(listingId:string,agentId:string,viewerId:string){
   const {data,error}=await supabase.rpc('listing_agent_profile',{listing_id:listingId}).maybeSingle<{
    full_name:string;avatar_path:string|null;office_name:string|null;
   }>();
   if(disposed||error||!data)return;
   const contact={listingId,viewerId,agentId,updatedAt:selectedListingUpdatedAt,name:data.full_name,office:data.office_name};
   setListingContact(contact);
   if(!data.avatar_path)return;
   const image=await supabase.storage.from('profile-photos').download(data.avatar_path);
   if(disposed||image.error||!image.data)return;
   photo=URL.createObjectURL(image.data);
   setListingContact({...contact,photo});
  }
  void loadContact(selectedListingId,listingAgentId,listingViewerId);
  return()=>{disposed=true;if(photo)URL.revokeObjectURL(photo)};
 },[selectedListingId,listingAgentId,selectedListingUpdatedAt,listingViewerId]);
 const reviewListingId=workspaceMode&&propertyPage?selected?.id:undefined;
 const reviewListingUpdatedAt=reviewListingId?selected?.updated_at:undefined;
 useEffect(()=>{
  setReviewNote('');
 },[reviewListingId]);
 useEffect(()=>{
  setReviews([]);
  if(!reviewListingId||demo||!user?.id)return;
  let current=true;
  void supabase.from('listing_reviews').select('*').eq('listing_id',reviewListingId).order('created_at',{ascending:false})
   .then(({data,error})=>{if(current&&!error)setReviews(data||[])});
  return()=>{current=false};
 },[reviewListingId,reviewListingUpdatedAt,demo,user?.id]);

 const currentLeads=demo?(demoRole==='agent'?sampleLeads.filter(l=>l.assigned_agent_user_id==='demo-agent'||l.customer_user_id==='demo-agent'):sampleLeads):leads;const currentPeople=demo?(admin||officeManager?previewPeople:demoPeople):people;
 const previewAccountId=demoRole==='customer'?'demo-customer':demoRole==='office'?'demo-manager':demoRole==='staff'?'demo-staff':demoRole==='admin'?'demo-admin':'demo-agent';
 const inquiryUserId=demo?previewAccountId:user?.id||null;
 const favorites=demo?(sampleSaved[previewAccountId]??[]):saved;
 const inquiryScope={userId:inquiryUserId,admin,active,roles:demo?(isAgent?['agent']:[]):roles,listings:marketplaceData,members:workspaceMemberships,offices:demo?[{id:'demo-office',account_status:'active'}]:offices};
 const canWork=(lead:Lead)=>canWorkInquiry(lead,inquiryScope);
 const receivedInquiries=currentLeads.filter(l=>canWork(l)&&(effectiveWorkspace!=='personal'||admin||l.assigned_agent_user_id===inquiryUserId));
 const inbox=useMobileAlerts(demo?'demo':user?.id||'guest',demo);
 async function openAlertTarget(id:string){
   const snapshot=demo?null:await load();
   if(!demo&&identityRef.current!==user?.id)return;
   if(!demo&&!snapshot){inbox.show('inbox');return}
   const lead=(snapshot?.leads||sentInquiries).find((l:Lead)=>l.id===id&&l.customer_user_id===inquiryUserId);
   const home=(snapshot?.listings||samples).find((l:Listing)=>l.id===id&&l.approval_status==='approved');
   inbox.show(null);
   if(lead)void openLead(lead,true);
   else if(home)openListing(home);
   else notify(t('هذا العنصر لم يعد متاحاً','This item is no longer available.'));
  }
 usePushInbox(inbox.live.uid,async id=>{
  const uid=inbox.live.uid;
  if(!uid||!id){inbox.show('inbox');return}
  const {data}=await supabase.from('notifications').select('lead_id')
   .eq('user_id',uid).eq('id',id).maybeSingle();
  if(identityRef.current!==uid)return;
  if(!data?.lead_id){inbox.show('inbox');return}
  void inbox.live.mark(id);
  await openAlertTarget(data.lead_id);
 });

 const {savedProperties,sentInquiries}:{savedProperties:Listing[];sentInquiries:Lead[]}=personalCollections(inquiryUserId,marketplaceData,favorites,currentLeads);
 const sentView=customerSite||!staff||inquiryTab==='sent';
 const visibleInquiries=sentView?sentInquiries:receivedInquiries;
 const canEditInquiry=!!leadDetail&&!sentView&&canWork(leadDetail);
 const leadProperty=leadDetail?marketplaceData.find(l=>l.id===leadDetail.listing_id):undefined;
 const reassignmentOptions=leadDetail?inquiryAssignmentOptions(leadDetail,{listings:marketplaceData,people:currentPeople,roles:demo?previewRoles:allRoles,members:demo?workspaceMemberships:allMembers}) as Person[]:[];
 const managesOffice=(id?:string|null)=>!!id&&officeManager&&workspaceMemberships.some(m=>m.user_id===inquiryUserId&&m.office_id===id&&m.office_role==='manager'&&m.membership_status==='active');
 const canReviewSelected=admin||managesOffice(selected?.office_id);
 const canManageListing=(l:Listing)=>admin||managesOffice(l.office_id)||(isAgent&&l.agent_user_id===inquiryUserId);
 const canEditListing=(l:Listing)=>canManageListing(l)&&(l.approval_status!=='suspended'||admin||managesOffice(l.office_id));
 const canReassign=canEditInquiry&&!!leadProperty?.office_id&&(admin||managesOffice(leadProperty.office_id))&&reassignmentOptions.length>0;
 const available=marketplaceData.filter(l=>l.approval_status==='approved'&&l.availability_status==='available');
 const assignmentRoles=demo?previewRoles:allRoles;
 const assignableAgents=eligibleAgents(currentPeople,assignmentRoles) as Person[];
 const assignmentMembers=demo?workspaceMemberships:allMembers;
 const assignmentOffices:Office[]=demo?admin?previewOffices:[{id:'demo-office',name:'مكتب الدار العقاري',verification_status:'verified',account_status:'active'}]:offices;
 const allowedOfficeIds=agentOfficeIds(listingAgent,assignmentMembers) as string[];
 const [listingFormError,setListingFormError]=useState('');
 const agentRequiredMessage=admin&&!assignableAgents.some(person=>person.id===listingAgent)
  ? assignableAgents.length
   ? t('اختر وكيلاً مسؤولاً من أعلى النموذج لإرسال العقار للمراجعة.','Choose a responsible agent at the top of the form before submitting.')
   : t('لا يوجد وكيل نشط متاح. فعّل صلاحية الوكيل لحساب نشط من صفحة المستخدمين.','No active agents are available. Enable Agent access for an active account in People.')
  : '';
 function openEditor(listing:Listing|null){if(listing?!canEditListing(listing):!admin&&!isAgent)return;setListingFormError('');setListingAgent(listing?.agent_user_id||(admin?'':demo?'demo-agent':user?.id||''));setListingOffice(listing?.office_id||'');setEdit(listing)}

 const [roomFilters,setRoomFilters]=useState({minPrice:'',beds:0,baths:0});
 const mobileFilters={...roomFilters,query,city,purpose,kind,currency,maxPrice,sort};
 const advancedFilterCount=[kind!=='all',currency!=='all',maxPrice,roomFilters.minPrice,roomFilters.beds,roomFilters.baths,sort!=='newest'].filter(Boolean).length;
 function applyMobileFilters(f:typeof defaults){
  setQuery(f.query);setCity(f.city);setPurpose(f.purpose);setKind(f.kind);setCurrency(f.currency);
  setMaxPrice(f.maxPrice);setSort(f.sort);setRoomFilters({minPrice:f.minPrice,beds:f.beds,baths:f.baths});
  setFiltersOpen(false);
 }
 const filtered=(dashboard=false,{query,city,purpose,kind,currency,minPrice,maxPrice,beds,baths,sort}=mobileFilters)=>{let rows=(dashboard?data:(onlySaved||view==='dashboard'&&panel==='favorites')?savedProperties:available).filter(l=>(!query||(l.title+' '+names.englishName(l.city)+' '+l.city+' '+l.district).toLowerCase().includes(query.toLowerCase()))&&(city==='all'||l.city===city)&&(purpose==='all'||l.purpose===purpose)&&(kind==='all'||l.property_type===kind)&&(currency==='all'||l.currency===currency)&&(!minPrice||l.price>=Number(minPrice))&&(!beds||l.bedrooms>=beds)&&(!baths||l.bathrooms>=baths)&&(!maxPrice||l.price<=Number(maxPrice))&&(!dashboard||status==='all'||l.approval_status===status)&&(!(onlySaved||view==='dashboard'&&panel==='favorites')||favorites.includes(l.id)));if(dashboard&&demo&&demoRole==='agent')rows=rows.filter(l=>l.agent_user_id==='demo-agent');rows.sort((a,b)=>sort==='price-low'?a.price-b.price:sort==='price-high'?b.price-a.price:new Date(b.created_at).getTime()-new Date(a.created_at).getTime());return rows};
 const statusLabel=(s:string)=>({accepted:t('مقبول','Accepted'),pending:t('قيد المراجعة','Pending review'),approved:t('منشور','Published'),rejected:t('مرفوض','Rejected'),draft:t('مسودة','Draft'),suspended:t('موقوف','Suspended'),new:t('جديد','New'),contacted:t('تم التواصل','Contacted'),interested:t('مهتم','Interested'),scheduled_visit:t('موعد معاينة','Viewing scheduled'),closed:t('مغلق','Closed'),lost:t('غير مكتمل','Lost'),available:t('متاح','Available'),sold:t('مباع','Sold'),rented:t('مؤجر','Rented'),unavailable:t('غير متاح','Unavailable')}[s]||s);
 const typeLabel=(s:string)=>({apartment:t('شقة','Apartment'),house:t('بيت','House'),villa:t('فيلا','Villa'),land:t('أرض','Land'),commercial:t('تجاري','Commercial')}[s]||s);
 async function favorite(l:Listing){if(demo){setSampleSaved(v=>togglePreviewFavorite(v,previewAccountId,l.id));return}if(!user){showAuth('signin',t('سجّل الدخول لحفظ هذا العقار.','Sign in to save this property.'));return}setBusy(true);const {error}=saved.includes(l.id)?await supabase.from('favorites').delete().eq('user_id',user.id).eq('listing_id',l.id):await supabase.from('favorites').insert({user_id:user.id,listing_id:l.id});if(error)notify(error.message);else setSaved(v=>v.includes(l.id)?v.filter(id=>id!==l.id):[...v,l.id]);setBusy(false)}
 function preview(role='admin'){
  if(mobileCustomer&&role==='customer'){
   setSamples(cloneDemo());setSampleLeads(demoLeads);
   setSampleSaved({'demo-customer':['demo-1','demo-3','demo-4']});
  }
 setDemo(true);setDemoRole(role);setPanel('overview');setOnlySaved(false);setQuery('');setCity('all');setStatus('all');go('dashboard')}
 function liveMode(){if(propertyPage)go('dashboard');setDemo(false);setPanel('overview');setOnlySaved(false);setQuery('');setStatus('all');void load()}
 const [fromHomepage,setFromHomepage]=useState(false);
 function openListing(listing:Listing){
  setFromHomepage(view==='home'&&customerSite);
  if(staff&&customerSite){showPersonalTab(personalPanel||'explore',listing.id);return}
  setView('dashboard');
  setPropertyPageId(listing.id);
  setMobileNav(false);

  window.location.hash='dashboard/property/'+listing.id;
  window.scrollTo({top:0,behavior:'instant'});
 }
 const propertyBackPanel:Panel=panel==='favorites'||panel==='leads'||panel==='explore'||panel==='listings'
  ? panel
  : workspaceMode?(listingAccess?'listings':'leads'):'explore';
 function returnFromProperty(){
  if(fromHomepage&&customerSite&&!mobileCustomer){setFromHomepage(false);go('home');return}
  setPropertyPageId(null);
  if(personalPanel){showPersonalTab(propertyBackPanel);return}
  setPanel(propertyBackPanel);
  window.location.hash='dashboard';
  window.scrollTo({top:0,behavior:'instant'});
 }
 async function moderate(decision:string){if(!selected||!canReviewSelected)return false;if(decision==='rejected'&&reviewNote.trim().length<3){notify(t('أضف سبب الرفض أولاً','Add a rejection reason first'));return false}setBusy(true);try{if(demo){setPreviewReviews(old=>[{id:crypto.randomUUID(),reviewer_user_id:'demo-admin',listing_id:selected.id,created_at:new Date().toISOString(),decision,reason:reviewNote},...old]);setSamples(v=>v.map(l=>l.id===selected.id?{...l,approval_status:decision as Listing['approval_status'],updated_at:new Date().toISOString(),published_at:l.published_at||(decision==='approved'?new Date().toISOString():null)}:l))}else{const {error}=await supabase.rpc('review_listing',{p_listing_id:selected.id,p_decision:decision,p_reason:reviewNote});if(error)throw error;await load()}setReviewNote('');notify(t('تم حفظ قرار المراجعة','Review decision saved'));return true}catch(e){notify((e as Error).message);return false}finally{setBusy(false)}}
 async function availability(listing:Listing,value:string){
  if(!canManageListing(listing))return false;
  const availability_status=value as Listing['availability_status'];
  setBusy(true);
  try{
   if(demo){
    setSamples(current=>current.map(item=>item.id===listing.id?{...item,availability_status}:item));
   }else{
    const {error}=await supabase.from('listings').update({availability_status}).eq('id',listing.id);
    if(error)throw error;
    await load();
   }
   return true;
  }catch(error){notify((error as Error).message);return false}
  finally{setBusy(false)}
 }
 async function saveListing(e:FormEvent<HTMLFormElement>){e.preventDefault();setListingFormError('');const f=new FormData(e.currentTarget);const editing=edit||null;setBusy(true);try{const assignedAgent=admin?listingAgent:(editing?.agent_user_id||inquiryUserId!);const assignedOffice=admin?(listingOffice||null):(editing?.office_id||String(f.get('office_id')||'')||null);if(admin&&!assignableAgents.some(p=>p.id===assignedAgent))throw Error(t('اختر وكيلاً نشطاً مسؤولاً عن العقار.','Choose an active agent responsible for this property.'));if(admin&&assignedOffice&&!allowedOfficeIds.includes(assignedOffice))throw Error(t('الوكيل ليس عضواً نشطاً في هذا المكتب.','The agent must be an active member of this office.'));const files=f.getAll('images').filter(x=>x instanceof File&&x.size>0) as File[];if(files.some(f=>f.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)))throw Error(t('الصور يجب أن تكون JPG أو PNG أو WebP وأقل من 5 ميغابايت','Images must be JPG, PNG or WebP and under 5 MB'));const retained=JSON.parse(String(f.get('retained_images')||'[]')) as string[];if(!Array.isArray(retained)||retained.some(url=>typeof url!=='string'||!editing?.image_urls.includes(url)))throw Error(t('صور العقار غير صالحة','Invalid retained property photos'));if(files.length+retained.length>8)throw Error(t('الحد الأقصى 8 صور','Maximum 8 images'));let urls=[...retained];if(files.length){if(demo){urls.push('/images/interior.jpg')}else{for(const file of files){const ext=file.type==='image/jpeg'?'jpg':file.type==='image/png'?'png':'webp';const path=`${user!.id}/${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from('listing-images').upload(path,file,{upsert:false});if(error)throw Error(t('تعذّر رفع الصورة. تحقّق من الاتصال وحاول مرة أخرى.','A property photo could not be uploaded. Check your connection and try again.'));urls.push(supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl)}}}if(demo&&!editing&&!urls.length)urls=['/images/interior.jpg'];if(!urls.length)throw Error(t('أضف صورة واحدة على الأقل','Add at least one image'));
 const payload={title:String(f.get('title')),description:String(f.get('description')),city:String(f.get('city')),district:String(f.get('district')),purpose:String(f.get('purpose')) as Listing['purpose'],property_type:String(f.get('property_type')),price:Number(f.get('price')),currency:String(f.get('currency')),rent_period:f.get('purpose')==='rent'?String(f.get('rent_period')||'month'):null,bedrooms:Number(f.get('bedrooms')),bathrooms:Number(f.get('bathrooms')),area_sqm:Number(f.get('area_sqm')),furnishing:(String(f.get('furnishing')||'')||null) as Furnishing|null,available_from:String(f.get('available_from')||'')||null,image_urls:urls,approval_status:'pending' as const,availability_status:editing?.availability_status||'available' as const};
 if(demo){const l={...payload,id:editing?.id||'demo-'+crypto.randomUUID(),created_at:editing?.created_at||new Date().toISOString(),updated_at:new Date().toISOString(),published_at:editing?.published_at,agent_user_id:assignedAgent,office_id:assignedOffice};setSamples(v=>editing?v.map(x=>x.id===l.id?l:x):[l,...v])}else{const result=editing?await supabase.from('listings').update({...payload,...(admin?{agent_user_id:assignedAgent,office_id:assignedOffice}:{})}).eq('id',editing.id):await supabase.from('listings').insert({...payload,agent_user_id:assignedAgent,office_id:assignedOffice});if(result.error){
 const message=result.error.code==='42501'
  ? t('لا يملك حسابك صلاحية حفظ هذا العقار. راجع صلاحياتك مع مدير المنصة.','Your account does not have permission to save this property. Ask a platform administrator to check your access.')
  : t('تعذّر حفظ العقار. راجع بيانات النموذج وحاول مرة أخرى.','The property could not be saved. Review the form and try again.');
 throw Error(message);
 }await load()}setEdit(false);setPanel('listings');notify(t('تم إرسال العقار للمراجعة','Property submitted for review'))}catch(e){setListingFormError(e instanceof Error?e.message:t('تعذّر إرسال العقار. حاول مرة أخرى.','The property could not be submitted. Try again.'))}finally{setBusy(false)}}
 const [composeId,setComposeId]=useState<string|null>(null);
 const [sendError,setSendError]=useState(false);
 useEffect(()=>{setComposeId(null);setSendError(false)},[propertyPageId,user?.id,demo]);
 async function submitInquiry(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!selected||busy||selected.availability_status!=='available'||selected.approval_status!=='approved')return;
 setSendError(false);
 const f=new FormData(e.currentTarget);if(guest){showAuth('signin',t('سجّل الدخول لإرسال استفسار عن هذا العقار.','Sign in to send an inquiry about this property.'));return}setBusy(true);try{const payload={listing_id:selected.id,customer_user_id:inquiryUserId||'demo-customer',assigned_agent_user_id:selected.agent_user_id,customer_name:String(f.get('name')),customer_phone:String(f.get('phone')),message:String(f.get('message')),status:'new'};if(demo)setSampleLeads(v=>[{...payload,id:crypto.randomUUID(),created_at:new Date().toISOString()},...v]);else{const {error}=await supabase.from('leads').insert(payload);if(error)throw error}setComposeId(null);notify(demo?t('تمت إضافة استفسار تجريبي إلى لوحة العملاء','Demo inquiry added to dashboard leads'):t('وصل استفسارك إلى الوكيل','Your inquiry has been sent to the agent'));if(!demo)await load()}catch{setSendError(true)}finally{setBusy(false)}}
 const [notesState,setNotesState]=useState("");
 const noteRequest=useRef(0);
 const demoNotes=useRef(new Map<string,typeof notes>());
 async function openLead(l:Lead,sent=sentView){
  const request=++noteRequest.current;
  setLeadDetail(l);setNotes([]);setNotesState("");
  if(workspaceMode)window.scrollTo({top:0,behavior:'instant'});
  if(sent||!canWork(l))return;
  if(demo){setNotes(demoNotes.current.get(l.id)||[]);return}
  setNotesState('loading');
  const {data,error}=await supabase.from('lead_notes').select('*').eq('lead_id',l.id).order('created_at',{ascending:false});
  if(request!==noteRequest.current)return;
  setNotesState(error?'error':'');
  if(error)notify(error.message);else setNotes(data||[]);
 }
 async function saveWorkspaceInquiry(edit:{id:string}|{status:string;note:string}){
  if(!staff||busy||!leadDetail||!canEditInquiry)return;
  const lead=leadDetail;
  const assigning='id' in edit;
  if(assigning&&(!canReassign||!reassignmentOptions.some(person=>person.id===edit.id)))return;
  setBusy(true);
  try{
   const updated=assigning?{...lead,assigned_agent_user_id:edit.id}:{...lead,status:edit.status};
   if(demo){
    setSampleLeads(rows=>rows.map(row=>row.id===lead.id?updated:row));
    if(!assigning&&edit.note)demoNotes.current.set(lead.id,[{id:crypto.randomUUID(),note:edit.note,created_at:new Date().toISOString()},...notes]);
   }else{
    const {error}=assigning
     ?await supabase.rpc('assign_lead',{p_lead_id:lead.id,p_agent_user_id:edit.id})
     :await supabase.rpc('update_lead',{p_lead_id:lead.id,p_status:edit.status,p_note:edit.note});
    if(error)throw new Error(error.message);
    await load();
   }
   await openLead(updated,false);
   notify(assigning?t('تم إسناد الاستفسار','Inquiry reassigned'):t('تم تحديث الاستفسار','Inquiry updated'));
  }finally{setBusy(false)}
 }
 function confirmWorkspaceChange(action:Omit<WorkspaceConfirmation,'run'>,mutate:()=>PromiseLike<{error:{message:string}|null}>,success:string){
  if(demo||busy)return;
  setConfirmation({...action,run:async()=>{
   setBusy(true);
   try {
    const {error}=await mutate();
    if(error){notify(error.message);return}
    await load();
    notify(success);
   }catch(error){notify(error instanceof Error?error.message:t('تعذّر تنفيذ التغيير','Could not apply the change'))}
   finally{setBusy(false)}
  }});
 }
 function requestRoleChange(id:string,role:string,enabled:boolean){
  const person=currentPeople.find(p=>p.id===id)?.full_name||t('هذا المستخدم','this user');
  const administrator=role==='admin';
  const roleLabel=administrator?t('صلاحية الإدارة','administrator access'):t('صلاحية الوكيل','agent access');
  const label=enabled?t('منح الصلاحية','Grant access'):t('إزالة الصلاحية','Remove access');
  const scope=administrator?t('إدارة المنصة والمستخدمين والموافقات','manage the platform, users, and approvals'):t('إرسال العقارات وإدارة الاستفسارات المعيّنة','submit properties and manage assigned inquiries');
  const action={
   title:t(label+'؟',label+'?'),label,danger:!enabled,
   description:enabled?t(`سيتم منح ${person} ${roleLabel} التي تتيح ${scope}.`,`This will grant ${person} ${roleLabel} to ${scope}.`):t(`ستُزال ${roleLabel} من حساب ${person}.`,`This will remove ${roleLabel} from ${person}’s account.`)
  };
  if(!admin||busy||(administrator&&id===(demo?'demo-admin':user?.id)))return;
  if(demo){
   setConfirmation({...action,run:async()=>setPreviewRoles(rows=>enabled?[...rows,{user_id:id,role}]:rows.filter(r=>r.user_id!==id||r.role!==role))});
   return;
  }
  confirmWorkspaceChange(action,()=>supabase.rpc('admin_set_role',{p_user_id:id,p_role:role,p_enabled:enabled}),t('تم تحديث الصلاحيات','Permissions updated'));
 }
 function requestAccountStatus(person:Person){
  const suspending=person.account_status==='active';
  const label=suspending?t('إيقاف الحساب','Suspend account'):t('تفعيل الحساب','Reactivate account');
  const name=person.full_name||t('هذا المستخدم','this user');
  const action={
   title:t(label+'؟',label+'?'),label,danger:suspending,
   description:suspending?t(`سيتم إيقاف حساب ${name} ومنع الوصول إلى مساحة العمل.`,`This will suspend ${name}’s account and block access to the workspace.`):t(`سيتم تفعيل حساب ${name} واستعادة الوصول وفق صلاحياته الحالية.`,`This will reactivate ${name}’s account and restore access according to their existing permissions.`)
  };
  if(!admin||busy||person.id===(demo?'demo-admin':user?.id))return;
  if(demo){
   setConfirmation({...action,run:async()=>setPreviewPeople(rows=>rows.map(u=>u.id===person.id?{...u,account_status:suspending?'suspended':'active'}:u))});
   return;
  }
  confirmWorkspaceChange(action,()=>supabase.rpc('admin_set_account_status',{p_user_id:person.id,p_status:suspending?'suspended':'active'}),suspending?t('تم إيقاف الحساب','Account suspended'):t('تم تفعيل الحساب','Account reactivated'));
 }
 function requestOfficeVerification(office:Office){
  const removing=office.verification_status==='verified';
  const label=removing?t('إلغاء التوثيق','Remove verification'):t('توثيق المكتب','Verify office');
  const action={title:t(label+'؟',label+'?'),label,danger:removing,
   description:removing?t(`ستُزال شارة التوثيق من مكتب ${office.name} وتعود حالته إلى قيد المراجعة.`,`This will remove the verified badge from ${office.name} and return it to pending verification.`):t(`ستظهر شارة التوثيق بجانب مكتب ${office.name}.`,`${office.name} will display a verified badge.`)
  };
  if(demo){
   setConfirmation({...action,run:async()=>setPreviewOffices(rows=>rows.map(o=>o.id===office.id?{...o,verification_status:removing?'pending':'verified'}:o))});
   return;
  }
  confirmWorkspaceChange(action,()=>supabase.from('offices').update({verification_status:removing?'pending':'verified'}).eq('id',office.id),removing?t('تم إلغاء التوثيق','Verification removed'):t('تم توثيق المكتب','Office verified'));
 }
 async function uploadProfilePhoto(file:File){
  if(demo||busy||!user||!profile)return;
  const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
  if(!extension||!file.size||file.size>5*1024*1024){
   notify(t('اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميغابايت.','Choose a JPG, PNG or WebP image up to 5 MB.'));
   return;
  }
  const id=user.id;
  const previous=profile.avatar_path;
  const path=id+'/'+crypto.randomUUID()+'.'+extension;
  const photos=supabase.storage.from('profile-photos');
  setBusy(true);
  try{
   const upload=await photos.upload(path,file);
   if(upload.error)throw upload.error;

   const update=supabase.from('profiles').update({avatar_path:path}).eq('id',id);
   const {data,error}=await (previous?update.eq('avatar_path',previous):update.is('avatar_path',null)).select('id').maybeSingle();
   if(error||!data){
    // Verify the current pointer before cleanup in case the update reached the server.
    const current=await supabase.from('profiles').select('avatar_path').eq('id',id).single();
    if(current.error||current.data.avatar_path!==path){
     if(!current.error)await photos.remove([path]);
     throw error||Error('Profile photo changed');
    }
   }

   if(previous)await photos.remove([previous]);
   if(identityRef.current===id){
    setProfile(current=>current?.id===id?{...current,avatar_path:path}:current);
    await load();
    notify(t('تم حفظ صورة الملف الشخصي','Profile photo saved'));
    return true;
   }
  }catch{
   if(identityRef.current===id){
    await load();
    notify(t('تعذّر رفع صورة الملف الشخصي. حاول مرة أخرى.','Could not upload your profile photo. Try again.'));
   }
  }finally{setBusy(false)}
 }
 const [samplePhotos,setSamplePhotos]=useState<Record<string,string>>({});
 const [sampleCustomer,setSampleCustomer]=useState<Person>({id:'demo-customer',full_name:'Noor Ali',phone:'',account_status:'active',created_at:'2026-10-01'});
 const dashboardPerson=demo?demoRole==='customer'?sampleCustomer:previewPeople.find(u=>u.id===previewAccountId):profile;
 const workspacePhoto=demo?samplePhotos[dashboardPerson?.id||'']:profilePhoto;
 async function saveWorkspaceProfile(full_name:string,phone:string){
  if(demo){
   if(demoRole==='customer')setSampleCustomer(u=>({...u,full_name,phone}));else setPreviewPeople(rows=>rows.map(u=>u.id===dashboardPerson?.id?{...u,full_name,phone}:u));
  }else{
   if(!user||!profile||user.id!==profile.id)throw Error(t('أعد تسجيل الدخول','Sign in again.'));
   const {error}=await supabase.from('profiles').update({full_name,phone}).eq('id',user.id).select('id').single();
   if(error)throw new Error(error.message);
   if(identityRef.current!==user.id)return;
   setProfile({...profile,full_name,phone});
   await load();
  }
  notify(t('تم حفظ بيانات الحساب','Account details saved'));
 }
 async function saveWorkspacePicture(file:File|null){
  if(demo){
   const src=file?await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error(t('تعذّر قراءة الصورة','Cannot read photo.')));reader.readAsDataURL(file)
   }):'';
   if(dashboardPerson)setSamplePhotos(prev=>({...prev,[dashboardPerson.id]:src}));return;
  }
  if(!user||!profile||user.id!==profile.id)throw Error(t('أعد تسجيل الدخول','Sign in again.'));
  if(file){
   if(!await uploadProfilePhoto(file))throw Error(t('تعذّر حفظ الصورة','Could not save the photo.'));
   return;
  }
  const path=profile.avatar_path;
  if(!path)return;
  const {error}=await supabase.from('profiles').update({avatar_path:null}).eq('id',user.id).eq('avatar_path',path).select('id').single();
  if(error)throw new Error(error.message);
  const removed=await supabase.storage.from('profile-photos').remove([path]);
  if(identityRef.current!==user.id)return;
  setProfile({...profile,avatar_path:null});
  await load();
  notify(removed.error?t('أزيلت الصورة من الحساب وتعذر حذف الملف.','Photo unlinked, but the file could not be deleted.'):t('تمت إزالة الصورة','Profile photo removed'));
 }
 async function requestWorkspaceReset(){
  if(demo||!user?.email)return;
  const {error}=await supabase.auth.resetPasswordForEmail(user.email,{redirectTo:authRedirect(customerAuthOrigin(),'recovery')});
  if(error)throw new Error(error.message);
 }
 function requestWorkspaceExit(){
  setConfirmation({
   title:demo?t('إنهاء المعاينة؟','Exit preview?'):t('تسجيل الخروج؟','Sign out?'),
   label:demo?t('إنهاء المعاينة','Exit preview'):t('تسجيل الخروج','Sign out'),danger:true,
   description:website
    ?demo?t('ستغادر معاينة حساب العميل.','You’ll leave the customer preview.'):t('سجّل الدخول مجدداً للوصول إلى محفوظاتك واستفساراتك.','Sign in again to access your saved homes and inquiries.')
    :demo?t('ستغادر مساحة العمل التجريبية.','You’ll leave the sample workspace.'):t('ستحتاج إلى تسجيل الدخول مجدداً للوصول إلى لوحة التحكم.','You’ll need to sign in again to access the dashboard.'),
   run:async()=>{if(demo)liveMode();else await signOut()}
  });
 }
 const [personalEdit,setPersonalEdit]=useState<{name:string;phone:string}|null>(null);
 useEffect(()=>{setPersonalEdit(null)},[user?.id,demo,panel,view]);
 const photoPicker=useRef<HTMLInputElement>(null);
 function requestProfileSave(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(demo){notify(t('هذا ملف توضيحي فقط','This is a sample profile'));return}
  if(!user)return;
  const fields=new FormData(event.currentTarget);
  const full_name=String(fields.get('name')),phone=String(fields.get('phone'));
  if(full_name===(profile?.full_name||'')&&phone===(profile?.phone||''))return;
  confirmWorkspaceChange({
   title:t('حفظ بيانات الحساب؟','Save account details?'),
   label:t('حفظ التغييرات','Save changes'),
   description:t('سيتم تحديث الاسم ورقم الهاتف في حسابك في مكان.','This will update the name and phone number on your MAKAN account.')
  },()=>supabase.from('profiles').update({full_name,phone}).eq('id',user.id),t('تم حفظ بيانات الحساب','Account details saved'));
 }
 function previewMembership(member:OfficeMember){
  setPreviewMembers(rows=>[...rows.filter(m=>m.user_id!==member.user_id||m.office_id!==member.office_id),member]);
 }
 async function saveAdminOffice(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const fields=new FormData(e.currentTarget);
  const name=String(fields.get('name')).trim();
  const file=fields.get('office_image');
  const image=file instanceof File&&file.size?file:null;
  const existing=officeForm&&typeof officeForm==='object'?officeForm:null;
  const id=existing?.id||crypto.randomUUID();
  if(existing&&!image){setUserActionError(t('اختر صورة للمكتب','Choose an office image'));return}
  if(!existing&&name.length<2){setUserActionError(t('أدخل اسم المكتب','Enter an office name'));return}
  setBusy(true);
  try{
   if(demo){
    const previewImage=image?await new Promise<string>((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Image unavailable'));reader.readAsDataURL(image)
    }):undefined;
    setPreviewOffices(rows=>existing?rows.map(o=>o.id===id?{...o,previewImage}:o):[...rows,{id,name,previewImage,verification_status:'pending',account_status:'active'}]);
   }
   else{
    const bucket=supabase.storage.from('office-images');
    const path=id+'/logo'+(existing?'-'+crypto.randomUUID():'');
    if(image){
     const {error}=await bucket.upload(path,image,{contentType:image.type});
     if(error)throw error;
    }
    const {error}=existing
     ?await supabase.from('offices').update({image_path:path}).eq('id',id).select('id').single()
     :await supabase.from('offices').insert({id,name,verification_status:'pending',...(image?{image_path:path}:{})});
    if(error){if(image)await bucket.remove([path]);throw error}
    if(existing?.image_path)await bucket.remove([existing.image_path]);
    await load();
   }
   setOfficeForm(null);if(!existing)setDirectoryMatch('');notify(existing?t('تم تحديث صورة المكتب','Office image updated'):t('تم إنشاء المكتب','Office created'));
  }catch(e){setUserActionError((e as Error).message)}finally{setBusy(false)}
 }
 async function saveUserAccount(e:FormEvent<HTMLFormElement>){e.preventDefault();if(userEditor===false)return;const f=new FormData(e.currentTarget);
 if(demo){
  if(!admin&&(!teamAction||!officeManager))return;
  const id=userEditor?.id||crypto.randomUUID(),office=teamOfficeId||String(f.get('office_id')||'');
  if(teamAction&&!office)return;
  const person={id,full_name:String(f.get('full_name')).trim(),phone:String(f.get('phone')||''),created_at:userEditor?.created_at||new Date().toISOString(),account_status:userEditor?.account_status||'active'};
  setPreviewPeople(rows=>userEditor?rows.map(row=>row.id===id?{...row,...person}:row):[person,...rows]);
  if(!userEditor&&f.get('office_role')==='agent')setPreviewRoles(rows=>[...rows,{user_id:id,role:'agent'}]);
  if(office)previewMembership({user_id:id,office_id:office,office_role:String(f.get('office_role')),membership_status:String(f.get('membership_status')||'active')});
  setUserEditor(false);notify(userEditor?t('تم تحديث المستخدم','Preview user updated'):t('معاينة فقط، لم تُرسل دعوة','Preview only. No invitation was sent.'));return;
 }
 setBusy(true);setUserActionError('');try{
 const office=teamOfficeId||String(f.get('office_id')||'')||null;
 if(teamAction&&!office)throw Error(t('اختر مكتباً لهذا العضو.','Select an office for this team member.'));
 if(!admin&&!managesOffice(office))throw Error(t('اختر مكتباً تديره.','Choose an office you manage.'));
 if(userEditor){
  if(String(f.get('full_name')).trim()!==userEditor.full_name||String(f.get('phone')||'').trim()!==userEditor.phone){const {error}=await supabase.rpc('manage_user_profile',{p_user_id:userEditor.id,p_name:String(f.get('full_name')),p_phone:String(f.get('phone')||''),p_office_id:office});if(error)throw error;}
  if(office){const {error:membershipError}=await supabase.rpc('manage_office_member',{p_user_id:userEditor.id,p_office_id:office,p_role:String(f.get('office_role')),p_status:String(f.get('membership_status')||'active')});if(membershipError)throw Error(t('حُفظت بيانات التواصل، لكن لم تُحفظ العضوية: ','Contact details saved, but membership was not updated: ')+membershipError.message)}
 }else{
  const {data,error}=await supabase.functions.invoke('manage-user-invite',{body:{name:String(f.get('full_name')),email:String(f.get('email')),phone:String(f.get('phone')||''),office_id:office,role:String(f.get('office_role'))}});if(error){const response=(error as {context?:Response}).context;let detail='';try{detail=(await response?.json())?.error||''}catch{}throw Error(detail||t('تعذّر إرسال الدعوة. تأكد من نشر manage-user-invite وإعداد البريد.','Could not send invitation. Ensure manage-user-invite is deployed and email delivery is configured.'))}if(data?.error)throw Error(data.error);
 }
 await load();setUserEditor(false);notify(t('تم حفظ المستخدم','User saved'));
 }catch(e){setUserActionError((e as Error).message)}finally{setBusy(false)}}
 async function removeUserAccount(office:string|null){if(!removeUser||(!teamAction&&removeUser.id===(demo?'demo-admin':user?.id)))return;
 if(demo){
  if(admin&&!teamAction){
   if(marketplaceData.some(h=>h.agent_user_id===removeUser.id)||currentLeads.some(l=>l.assigned_agent_user_id===removeUser.id&&!['lost','closed','rejected'].includes(l.status))){
    setUserActionError(t('أعد إسناد العقارات والاستفسارات أولاً.','Reassign properties and open inquiries first.'));return;
   }
   setPreviewPeople(rows=>rows.filter(u=>u.id!==removeUser.id));
   setPreviewMembers(rows=>rows.filter(m=>m.user_id!==removeUser.id));
   setPreviewRoles(rows=>rows.filter(r=>r.user_id!==removeUser.id));
  }
  if((admin||managesOffice(office))&&teamAction&&office)setPreviewMembers(rows=>rows.map(m=>m.user_id===removeUser.id&&m.office_id===office?{...m,membership_status:'suspended'}:m));
  setRemoveUser(null);return;
 }
 setBusy(true);setUserActionError('');try{
 const result=admin&&!teamAction?await supabase.rpc('archive_user',{p_user_id:removeUser.id}):await supabase.rpc('manage_office_member',{p_user_id:removeUser.id,p_office_id:office,p_role:allMembers.find(m=>m.user_id===removeUser.id&&m.office_id===office)?.office_role||'staff',p_status:'suspended'});if(result.error)throw result.error;
 await load();setRemoveUser(null);notify(admin&&!teamAction?t('تم حذف الحساب من المستخدمين النشطين','Account archived'):t('تم إيقاف عضوية المكتب','Office membership removed'));
 }catch(e){setUserActionError((e as Error).message)}finally{setBusy(false)}}
 function addMember(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(demo&&!admin){notify(t('الوضع التجريبي لا يغير العضويات الحقيقية','Demo mode does not change live memberships'));return}
  const fields=new FormData(event.currentTarget);
  const officeId=String(fields.get('office_id')),personId=String(fields.get('user_id')),role=String(fields.get('office_role'));
  if(role==='agent'&&!demo&&!allRoles.some(r=>r.user_id===personId&&r.role==='agent')){
   setUserActionError(t('اختر موظف مكتب لهذا الحساب، أو فعّل صلاحية وكيل من صفحة المستخدمين أولاً.','Choose Office staff for this account, or enable Agent access in People first.'));
   return;
  }
  const office=assignmentOffices.find(o=>o.id===officeId)?.name||t('المكتب المحدد','the selected office');
  const person=currentPeople.find(p=>p.id===personId)?.full_name||t('الحساب المحدد','the selected account');
  const roleLabel=role==='manager'?t('مدير المكتب','office manager'):role==='agent'?t('وكيل المكتب','office agent'):t('موظف المكتب','office staff');
  const action={
   title:t('حفظ عضوية المكتب؟','Save office membership?'),
   label:t('حفظ العضوية','Save membership'),
   description:t(`سيُفعّل وصول ${person} إلى ${office} بصفة ${roleLabel}.`,`${person} will have active access to ${office} as ${roleLabel}.`)
  };
  setOfficeForm(null);
  if(demo){
   setConfirmation({...action,run:async()=>previewMembership({user_id:personId,office_id:officeId,office_role:role,membership_status:'active'})});return;
  }
  confirmWorkspaceChange(action,async()=>{
   const {error}=await supabase.rpc('manage_office_member',{p_office_id:officeId,p_user_id:personId,p_role:role,p_status:'active'});
   return {error:error?.code==='23514'?{message:t('شغّل 003_office_staff.sql في Supabase لتفعيل موظفي المكتب.','Run 003_office_staff.sql in Supabase to enable Office staff.')}:error};
  },t('تم حفظ عضوية المكتب','Office membership saved'));
 }
 async function removeLocation(area:Area){
  if(!admin||busy)return;
  setBusy(true);
  try{
   if(!demo){
    const {error}=await supabase.from('locations').delete().eq('id',area.id).eq('name',area.name).select('id').single();
    if(error)throw new Error(error.code==='23503'?t('الموقع مرتبط بعقارات أو مواقع أخرى.','This location is still in use.'):error.message);
    workspaceRequests.invalidate(user?.id||'public');
   }
   const update=demo?setSampleAreas:setLocations;
   update(rows=>rows.filter(item=>item.id!==area.id));
   if(city===area.name)setCity('all');
   notify(t('تم حذف الموقع','Location deleted'));
  }finally{setBusy(false)}
 }
 async function saveLocation(name:string,name_en:string,enabled:boolean,area?:Area){
  if(!admin||busy)return;
  setBusy(true);
  try{
   let saved:Area;
   if(demo)saved=area?{...area,name,name_en,enabled}:{id:crypto.randomUUID(),name,name_en,enabled,location_type:'governorate'};
   else{
    const result=area?await supabase.from('locations').update({name,name_en,enabled}).eq('id',area.id).eq('name',area.name).select().single()
     :await supabase.from('locations').insert({name,name_en,enabled,location_type:'governorate'}).select().single();
    if(result.error)throw new Error(result.error.message);
    saved=result.data;
    workspaceRequests.invalidate(user?.id||'public');
   }
   const update=demo?setSampleAreas:setLocations;
   update(rows=>area?rows.map(item=>item.id===area.id?saved:item):[...rows,saved]);
   if(area&&area.name!==saved.name){
    const updateListings=demo?setSamples:setLive;
    updateListings(rows=>rows.map(l=>l.city===area.name?{...l,city:saved.name}:l));
    if(city===area.name)setCity(saved.name);
   }
   notify(area?t('تم تحديث الموقع','Location updated'):t('تمت إضافة المحافظة','Governorate added'));
  }finally{setBusy(false)}
 }
 function exportLeads(rows:Lead[]=visibleInquiries){const csv='\uFEFF'+[ ['Name','Phone','Property','Status','Date'],...rows.map(l=>[l.customer_name,l.customer_phone,marketplaceData.find(p=>p.id===l.listing_id)?.title||l.listing_id,l.status,l.created_at])].map(r=>r.map(v=>`"${String(v).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')}"`).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='bayt-leads.csv';a.click();URL.revokeObjectURL(url)}
 function Card({l,illustrative=false,management=false}:{l:Listing;illustrative?:boolean;management?:boolean}){
  const savedProperty=favorites.includes(l.id);
  const image=safeImage(l.image_urls[0]);
  const showProperty=()=>{
   if(illustrative&&!demo){setDemo(true);setSamples(cloneDemo())}
   void openListing(l)
  };
  return <article className="property-card makan-property">
   <div className="property-image">
    <button className="image-link" onClick={showProperty} aria-label={l.title}>
     <span className="makan-photo-placeholder" aria-hidden="true">{t('لا تتوفر صورة','Photo unavailable')}</span>
     {image&&<img key={image} src={image} alt="" loading="lazy" onError={event=>{event.currentTarget.hidden=true}}/>}
    </button>
    {management?<span className={'makan-card-status badge '+l.approval_status}><i/>{statusLabel(l.approval_status)}</span>:<span className="image-tag">{l.availability_status!=='available'?statusLabel(l.availability_status):l.purpose==='sale'?t('للبيع','For sale'):t('للإيجار','For rent')}</span>}
    {!management&&!illustrative&&<button className={'save-btn '+(savedProperty?'saved':'')} aria-label={savedProperty?t('إزالة من المحفوظات','Remove saved property'):t('حفظ العقار','Save property')} aria-pressed={savedProperty} disabled={busy} onClick={()=>void favorite(l)}><Heart size={18}/></button>}
   </div>
   <div className="property-content">
    <div className="makan-property-type">{typeLabel(l.property_type)}{(illustrative||demo)&&<small>{t('نموذج توضيحي','Illustrative example')}</small>}</div>
    <h3><button className="property-title" onClick={showProperty}>{l.title}</button></h3>
    <p className="location"><MapPin size={14}/><span>{l.district?l.district+' · ':''}{names.label(l.city)}</span></p>
    <div className="property-facts">
     {l.bedrooms>0&&<span><BedDouble size={16}/>{l.bedrooms} {t('غرف','beds')}</span>}
     {l.bathrooms>0&&<span><Bath size={16}/>{l.bathrooms} {t('حمّام','bath')}</span>}
     <span><Maximize size={15}/>{l.area_sqm} {t('م²','m²')}</span>
    </div>
    <div className="makan-property-end">
     <div className="property-price"><bdi>{price(l,lang)}</bdi>{l.purpose==='rent'&&<small>{l.rent_period==='year'?t('/ سنة','/ year'):t('/ شهر','/ month')}</small>}{management&&l.availability_status!=='available'&&<small>{statusLabel(l.availability_status)}</small>}</div>
     <button className="makan-property-arrow" onClick={showProperty} aria-label={(management&&(admin||officeManager)?t('مراجعة العقار: ','Review property: '):t('عرض العقار: ','View property: '))+l.title}>{lang==='ar'?<ArrowLeft size={18}/>:<ArrowRight size={18}/>}</button>
    </div>
   </div>
  </article>
 }

 const Busy=()=>busy?<LoaderCircle size={16} className="spin"/>:null;
 useEffect(()=>{if(panel==='people'&&!admin)setPanel(officeManager?'offices':'overview')},[panel,admin,officeManager]);
 function changePanel(p:Panel){if(p==='people'){setUsersVisit(n=>n+1);window.scrollTo({top:0,behavior:'instant'})}if(!mobileCustomer)setLeadDetail(null);if(p==='listings')setInventory(initialInventory);setDirectoryMatch('');if(mobileCustomer||!staff){setRoomFilters({minPrice:'',beds:0,baths:0});setSort('newest');setFiltersOpen(false)}if(propertyPage){setPropertyPageId(null);window.location.hash='dashboard'}if(staff||p!==panel||propertyPage)window.scrollTo({top:0,behavior:'instant'});setPanel(p);setQuery('');setStatus('all');setCity('all');setPurpose('all');setOnlySaved(p==='favorites');setKind('all');setMaxPrice('');setCurrency('all')}
 function openCustomerPage(destination:Panel){
  setMobileNav(false);
  if(guest&&destination!=='explore'&&!(mobileCustomer&&['settings','favorites','leads'].includes(destination))){
   pendingCustomerPanel.current=destination;
   const note=destination==='favorites'?t('سجّل الدخول لعرض عقاراتك المفضلة.','Sign in to view your saved properties.')
    :destination==='leads'?t('سجّل الدخول لعرض استفساراتك.','Sign in to view your inquiries.'):'';
   showAuth('signin',note);
   return;
  }
  if(staff&&customerSite){
   applyMobileFilters(defaults);setOnlySaved(false);
   showPersonalTab(destination);return;
  }
  if(view!=='dashboard')go('dashboard');
  changePanel(destination);
 }
 function renderOverview(){
  const inbox=staff?receivedInquiries:sentInquiries;
  const openInbox=()=>{setInquiryTab(staff?'received':'sent');changePanel('leads')};
  const stats=staff?[
   {label:t('الاستفسارات المعيّنة','Assigned inquiries'),value:inbox.length,icon:Inbox,tone:'sage',open:openInbox}
  ]:[
   {label:t('العقارات المحفوظة','Saved homes'),value:savedProperties.length,icon:Heart,tone:'rose',open:()=>changePanel('favorites')},
   {label:t('استفساراتي','My inquiries'),value:inbox.length,icon:Inbox,tone:'sage',open:openInbox},
   {label:t('العقارات المتاحة','Available homes'),value:available.length,icon:Building2,tone:'blue',open:()=>changePanel('explore')}
  ];
  const DirectionArrow=lang==='ar'?ArrowLeft:ArrowRight;
  const firstName=demo?t('نور','Noor'):profile?.full_name?.trim().split(/\s+/u)[0];
  return <div className="workspace-overview">
   <section className="workspace-page-header overview-masthead makan-pattern">
    <h1>{firstName?t('أهلاً، ','Welcome, ')+firstName:t('أهلاً بك','Welcome')}</h1>
    <p>{new Intl.DateTimeFormat(lang==='ar'?'ar-SY':'en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Damascus'}).format(new Date())}</p>
   </section>
   <div className="overview-metrics">
    {stats.map(({label,value,icon:Icon,tone,open})=><button key={label} data-tone={tone} onClick={open}>
     <span className="overview-metric-icon"><Icon size={19}/></span>
     <span className="overview-metric-copy"><strong>{value}</strong><span>{label}</span></span>
     <DirectionArrow className="overview-arrow" size={16}/>
    </button>)}
   </div>
   <div className="overview-activity">
    <section className="overview-panel">
     <header><h2>{staff?t('أحدث الاستفسارات','Recent inquiries'):t('استفساراتي','My inquiries')}</h2>
      <button className="text-btn" onClick={openInbox}>{t('عرض الكل','View all')}<DirectionArrow size={14}/></button></header>
     {inbox.length?<div>{inbox.slice(0,4).map(lead=><button className="overview-activity-row" key={lead.id} onClick={()=>{setInquiryTab(staff?'received':'sent');void openLead(lead,!staff)}}>
      <MakanAvatar photoUrl={photoUrls?.[lead.customer_user_id]} name={lead.customer_name}/>
      <span className="overview-row-copy"><strong dir="auto">{lead.customer_name}</strong><small>{marketplaceData.find(l=>l.id===lead.listing_id)?.title||t('استفسار عقاري','Property inquiry')}</small></span>
      <span className={'badge '+lead.status}>{statusLabel(lead.status)}</span>
      <DirectionArrow className="overview-arrow" size={16}/>
     </button>)}</div>:<p className="overview-empty"><Inbox size={19}/>{t('لا توجد استفسارات بعد','No inquiries yet')}</p>}
    </section>
   </div>
   {!staff&&available.length>0&&<section className="dashboard-section">
    <div className="section-heading compact-heading"><h2>{t('عقارات متاحة','Available homes')}</h2><button className="text-btn" onClick={()=>changePanel('explore')}>{t('عرض الكل','View all')}<DirectionArrow size={14}/></button></div>
    <div className="property-grid makan-card-grid">{available.slice(0,3).map(l=><Card key={l.id} l={l}/>)}</div>
   </section>}
  </div>
 }

 function Empty({title,text,action}:{title:string;text:string;action?:React.ReactNode}){return <div className="empty-state"><span className="empty-icon"><Home size={25}/></span><h3>{title}</h3><p>{text}</p>{action}</div>}
 const propertyPageTitle=workspaceMode&&canReviewSelected?t('مراجعة العقار','Property review'):t('تفاصيل العقار','Property details');
 const propertyBackLabel=fromHomepage&&customerSite&&!mobileCustomer?t('العودة للرئيسية','Back to home'):propertyBackPanel==='leads'?t('العودة إلى الاستفسارات','Back to inquiries'):propertyBackPanel==='favorites'?t('العودة إلى المحفوظات','Back to saved properties'):t('العودة إلى العقارات','Back to properties');
 const propertyBackButton=<button type="button" className="button small property-page-back" onClick={returnFromProperty}
  aria-label={propertyBackLabel} title={propertyBackLabel}>
  {lang==='ar'?<ArrowRight size={15}/>:<ArrowLeft size={15}/>}
  <span>{propertyBackLabel}</span>
 </button>;
 const demoListingAgent=demo&&demoPeople.find(person=>person.id===listingAgentId);
 const contact=demoListingAgent?{name:demoListingAgent.full_name,office:selected?.office_id?assignmentOffices.find(office=>office.id===selected.office_id)?.name:null,photo:undefined}
  :listingContact&&listingContact.viewerId===listingViewerId&&listingContact.listingId===selectedListingId&&listingContact.agentId===listingAgentId&&listingContact.updatedAt===selectedListingUpdatedAt?listingContact:null;
 const listingAgentCard=contact?.name&&<section className="listing-agent-card" aria-label={t('وكيل العقار','Listing agent')}>
  <MakanAvatar className="listing-agent-avatar" role="agent" name={contact.name} photoUrl={contact.photo} previewLanguage={lang}/>
  <div>
   <p>{t('وكيل العقار','Listing agent')}</p>
   <h2 dir="auto">{contact.name}</h2>
   {contact.office&&<span dir="auto"><Building2 size={14} aria-hidden="true"/>{contact.office}</span>}
  </div>
 </section>;
 const propertyFacts=selected&&[
  {icon:Clock3,label:t('تاريخ النشر','Listed'),value:selected.published_at?listingDate(selected.published_at):selected.approval_status==='approved'?t('غير مسجل','Not recorded'):t('لم يُنشر بعد','Not yet published')},
  {icon:Clock3,label:t('آخر تحديث','Updated'),value:listingDate(selected.updated_at||selected.created_at)},
  {icon:Home,label:t('نوع العقار','Property type'),value:typeLabel(selected.property_type)},
  {icon:BedDouble,label:t('غرف النوم','Bedrooms'),value:selected.bedrooms},
  {icon:Bath,label:t('الحمامات','Bathrooms'),value:selected.bathrooms},
  {icon:Maximize,label:t('المساحة','Area'),value:selected.area_sqm+' '+t('م²','sqm')},
  {icon:Armchair,label:t('التأثيث','Furnishing'),value:selected.furnishing?furnishingLabels[selected.furnishing]:t('غير محدد','Not specified')},
  {icon:CalendarDays,label:t('متاح من','Available from'),value:listingDate(selected.available_from)},
 ].map(({icon:Icon,label,value})=><div key={label}><dt><Icon size={16}/>{label}</dt><dd>{value}</dd></div>);
 const listingDetail=mobileCustomer&&selected&&<div className="listing-detail"><div className="detail-heading"><div><span className={'badge '+selected.approval_status}>{statusLabel(selected.approval_status)}</span><h1 id="property-page-title" dir="auto">{selected.title}</h1><p className="location"><MapPin size={15}/>{names.label(selected.city)}، {selected.district}</p></div></div><PropertyGallery key={selected.id} images={selected.image_urls.map(safeImage).filter(Boolean)} title={selected.title} arabic={lang==='ar'}/>{mobileCustomer&&<strong className="home-kind">{typeLabel(selected.property_type)} / {selected.purpose==='sale'?t('للبيع','For sale'):t('للإيجار','For rent')}</strong>}<div className="detail-price"><bdi>{price(selected,lang)}</bdi><small>{selected.purpose==='rent'?(selected.rent_period==='year'?t('سنوياً','per year'):t('شهرياً','per month')):t('للبيع','For sale')}</small></div><div className="property-page-columns"><section className="property-page-overview"><h2>{t('عن العقار','About this property')}</h2><dl className="makan-listing-facts">
 {propertyFacts}
 </dl><p className="detail-description" dir="auto">{selected.description}</p></section><aside className="property-page-actions">
 {listingAgentCard}
 {selected.availability_status!=='available'?<p>{statusLabel(selected.availability_status)}</p>:guest?<div className="inquiry-form">
  <h3>{t('استفسر عن العقار','Ask about this property')}</h3>
  <p>{t('سجّل الدخول لمراسلة الوكيل ومتابعة استفسارك.','Sign in to message the agent and follow your inquiry.')}</p>
  <button type="button" className="button solid guest-inquiry-button" onClick={()=>showAuth('signin',t('سجّل الدخول لإرسال استفسار عن هذا العقار.','Sign in to send an inquiry about this property.'))}>
   <Inbox size={16}/>{t('سجّل الدخول لإرسال استفسار','Sign in to send an inquiry')}
  </button>
 </div>:null}</aside></div></div>;
 const mobileTabs=[
  {destination:'explore',label:t('استكشف','Explore'),icon:Compass},
  {destination:'favorites',label:t('المفضلة','Saved'),icon:Heart},
  {destination:'leads',label:t('استفساراتي','Inquiries'),icon:Inbox},
  {destination:'settings',label:t('حسابي','Account'),icon:UserRound},
 ] as const;
 const policyDraft=t('مسودة للمراجعة قبل الإطلاق العام. لم تُعتمد الشروط القانونية النهائية بعد.','Draft for review before public launch. Final legal terms have not been approved.');
 const privacySections=[[t('ما يجمعه الحساب','Account information'),t('يُحفظ الاسم والبريد الإلكتروني ورقم الهاتف الذي تضيفه، مع العقارات المحفوظة والاستفسارات المرسلة.','We store your name, email, phone number if provided, saved properties and submitted inquiries.')],
  [t('مشاركة الاستفسارات','Sharing inquiries'),t('عند إرسال استفسار، تُشارك معلومات التواصل والرسالة مع الوكيل المسؤول ومدير مكتبه ومدير المنصة حسب الصلاحيات.','When you submit an inquiry, its contact details and message are shared with the responsible agent, their office manager and platform administrators according to their permissions.')],
  [t('الحساب والطلبـات','Account requests'),t('يمكن تعديل الاسم ورقم الهاتف من صفحة حسابي. يجب تحديد جهة التواصل المسؤولة عن طلبات حذف البيانات قبل الإطلاق العام.','You can edit your name and phone in My account. A responsible contact for data deletion requests must be established before public launch.')]];
 const termsSections=[[t('دور المنصة','Role of the platform'),t('مكان يسهّل عرض العقارات والتواصل بشأنها. يجب التحقق من الملكية والمستندات وتفاصيل أي اتفاق بشكل مستقل.','MAKAN facilitates property discovery and communication. Ownership, documents and the details of any agreement must be independently verified.')],
  [t('دقة الإعلانات','Listing accuracy'),t('المعلن مسؤول عن دقة بيانات العقار وحقوق الصور. مراجعة الإعلان ليست ضماناً للملكية أو الحالة القانونية للعقار.','Advertisers are responsible for accurate property information and image rights. Listing review is not a guarantee of ownership or legal status.')],
  [t('المعاينة','Preview content'),t('المحتوى التجريبي والصور التصورية معروضة لتقييم التصميم فقط وليست عروض بيع أو إيجار فعلية.','Demo content and concept images are for design evaluation and are not actual offers to sell or rent.')]];
 const legalTitle=view==='privacy'?t('الخصوصية والبيانات','Privacy & data'):t('شروط استخدام المنصة','Platform terms');
 const legalSections=view==='privacy'?privacySections:termsSections;
 const accountLinks=mobileCustomer&&panel==='settings'&&<>
   <button onClick={()=>setLang(lang==='ar'?'en':'ar')}><Globe/>{t('اللغة','Language')}<small>{t('العربية','English')}</small><ChevronRight/></button>
   <button onClick={()=>go('privacy')}><ShieldCheck/>{t('سياسة الخصوصية','Privacy policy')}<ChevronRight/></button>
   <button onClick={()=>go('terms')}><FileText/>{t('شروط الاستخدام','Terms of use')}<ChevronRight/></button>
 </>;
 const scopeSwitch=!admin&&officeManager&&isAgent&&<div className="workspace-view-switch" role="group" aria-label={t('نطاق مساحة العمل','Workspace scope')}><button aria-pressed={workspaceView==='personal'} onClick={()=>{setWorkspaceView('personal');changePanel('overview');setLeadDetail(null)}}>{t('مساحتي','My workspace')}</button><button aria-pressed={workspaceView==='office'} onClick={()=>{setWorkspaceView('office');changePanel('overview');setLeadDetail(null)}}>{t('مساحة المكتب','Office workspace')}</button></div>;
 const dashboardAccess={directory:admin,teams:admin||officeManager,review:admin||effectiveWorkspace==='office',listings:listingAccess,create:admin||isAgent};
 const ownOffices=workspaceMemberships.filter(m=>m.user_id===inquiryUserId&&m.membership_status==='active');
 const teamOffices=assignmentOffices.filter(o=>admin||managesOffice(o.id));
 const website=!mobileCustomer&&customerSite;
 const site={
  workspace:staff?()=>{setLeadDetail(null);setComposeId(null);changePanel('overview');go('dashboard')}:undefined,
  lang,active:view==='home'?'home':customerPage?panel:'',name:guest?'':dashboardPerson?.full_name||user?.email?.split('@')[0]||t('حسابي','Account'),photo:workspacePhoto,
  visit:(dest:'home'|'explore'|'favorites'|'leads'|'settings')=>dest==='home'?go('home'):openCustomerPage(dest),
  language:()=>setLang(lang==='ar'?'en':'ar'),legal:(dest:'privacy'|'terms')=>go(dest)
 };
 const customerInquiries=(recent:boolean)=><CustomerInquiries recent={recent} lang={lang} leads={sentInquiries} homes={marketplaceData}
  open={l=>void openLead(l,true)} image={safeImage} status={statusLabel} explore={()=>openCustomerPage('explore')}/>;
 const customerPrice=(l:Listing)=>lang==='en'&&l.currency==='USD'?'$'+Number(l.price).toLocaleString('en-US'):price(l,lang);
 const catalog=(home:boolean)=><CustomerCatalog key={home?'home':panel} home={home} lang={lang} saved={!home&&panel==='favorites'}
  filters={mobileFilters} apply={f=>{if(home)openCustomerPage('explore');applyMobileFilters(f)}} locations={available.map(l=>l.city)}
  rows={home?available.slice(0,2):filtered()} busy={busy} favorites={favorites} open={openListing} save={favorite}
  typeLabel={typeLabel} image={safeImage} price={customerPrice} status={statusLabel} visit={site.visit}
  loading={!demo&&loading} error={demo?'':error} retry={()=>void load()} recent={customerInquiries(true)}/>;
 const accountSettings=dashboardPerson?<WorkspaceSettings roleLabel={profileAccessLabel} key={dashboardPerson.id} person={dashboardPerson} lang={lang} language={setLang} demo={demo}
  email={demo?'preview@example.com':user?.email||''} photo={workspacePhoto} offices={assignmentOffices}
  members={(demo?previewMembers:members).filter(m=>m.user_id===dashboardPerson.id)} busy={busy}
  customer={website?<><div className="cw-count"><button onClick={()=>site.visit('favorites')}><Heart size={17}/>{t('المحفوظات','Saved')} <strong>{savedProperties.length}</strong></button><button onClick={()=>site.visit('leads')}><MessageCircle size={17}/>{t('الاستفسارات','Inquiries')} <strong>{sentInquiries.length}</strong></button></div>{!demo&&members.length>0&&<AccountAffiliations lang={lang} members={members} offices={assignmentOffices}/>}</>:undefined}
  save={saveWorkspaceProfile} picture={saveWorkspacePicture} reset={requestWorkspaceReset} exit={requestWorkspaceExit}/>:
  <button className="ao-add" onClick={()=>void load()}>{t('إعادة تحميل الحساب','Reload profile')}</button>;
 const starting=(!authReady||(!dataReady&&!schemaMissing&&!error&&!demo));
 const [launchPhase,setLaunchPhase]=useState<'hold'|'ready'|'done'>(mobileCustomer?'hold':'done');
 useEffect(()=>{
  if(launchPhase!=='hold')return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   setLaunchPhase('done');
   return;
  }
  const timer=window.setTimeout(()=>setLaunchPhase('ready'),2000);
  return ()=>window.clearTimeout(timer);
 },[launchPhase]);
 const launching=mobileCustomer&&view==='dashboard'&&(starting||launchPhase==='hold');
 return <>
 {mobileCustomer&&view==='dashboard'&&(launching||launchPhase==='ready')&&
  <div className="customer-launch" data-leaving={!launching} role="status" aria-label={t('جارٍ فتح مكان','Opening MAKAN')}
   onAnimationEnd={event=>{if(event.animationName==='makan-reveal')setLaunchPhase('done')}}>
   <img src="/makan-logo.svg" alt="MAKAN Property Solutions" width="218" height="86" fetchPriority="high"/>
  </div>}
 {!launching&&<LocationContext.Provider value={names}>
 <a className="skip-link" href="#content">{t('انتقل إلى المحتوى','Skip to content')}</a>
 {mobileCustomer&&!propertyPage&&<header className="customer-app-header">
  <button className="brand-link" onClick={()=>openCustomerPage('explore')} aria-label={t('استكشف العقارات','Explore properties')}><MakanLogo/></button>
  <button className="alerts-bell" onClick={()=>inbox.show('inbox')} aria-label={t('الإشعارات','Notifications')+' ('+inbox.count+')'}><Bell size={21}/>{inbox.count>0&&<span>{inbox.count}</span>}</button>
  <button className="language-btn" onClick={()=>setLang(lang==='ar'?'en':'ar')} aria-label={t('Switch to English','التبديل إلى العربية')}><Globe size={17}/>{lang==='ar'?'EN':'عربي'}</button>
 </header>}
 {website?<SiteHeader {...site}/>:!mobileCustomer&&!workspaceMode&&<header className="site-header modern-home-header makan-header">
  <div className="container header-inner">
   <button className="brand-link" onClick={()=>go('home')} aria-label={t('مكان الرئيسية','MAKAN home')}><MakanLogo/></button>
   <nav className={mobileNav?'open':''} aria-label={t('القائمة الرئيسية','Main navigation')}>
    {customerSite?([
     ['explore',t('ابحث عن عقار','Find a home')],
     ['favorites',t('المفضلة','Favorites')],
     ['leads',t('استفساراتي','My inquiries')],
    ] as const).map(([destination,label])=><button key={destination} className={customerPage&&panel===destination?'active':''} aria-current={customerPage&&panel===destination?'page':undefined} onClick={()=>openCustomerPage(destination)}>{label}</button>):
     <button className={view==='dashboard'?'active':''} onClick={()=>go('dashboard')}>{t('مساحة الأعمال','Workspace')}</button>}
    <button className="mobile-auth-nav" onClick={()=>{setMobileNav(false);if(user||demo)openCustomerPage('settings');else showAuth()}}>{user||demo?t('حسابي','My account'):t('تسجيل الدخول','Sign in')}</button>
   </nav>
   <div className="header-actions">
    <button className="language-btn" onClick={()=>setLang(lang==='ar'?'en':'ar')} aria-label={t('Switch to English','التبديل إلى العربية')}><Globe size={15}/>{lang==='ar'?'EN':'عربي'}</button>
    {user||demo?<button className="makan-header-account" aria-label={t('حسابي','My account')} onClick={()=>openCustomerPage('settings')}><MakanAvatar photoUrl={profilePhoto} role={profileAccess==='standard'?'customer':profileAccess} name={demo?t('نور علي','Noor Ali'):profile?.full_name||user?.email}/></button>:<button className="button small account-button" onClick={()=>showAuth()}>{t('تسجيل الدخول','Sign in')}</button>}
    <button className="icon-btn mobile-menu" aria-label={t('القائمة','Menu')} aria-expanded={mobileNav} onClick={()=>setMobileNav(v=>!v)}>{mobileNav?<X/>:<Menu/>}</button>
   </div>
  </div>
 </header>}
 {demo&&website&&<button className="cw-preview-exit" onClick={liveMode}>{t('معاينة · إنهاء','Preview · Exit')}</button>}
 {demo&&!workspaceMode&&!website&&<div className={'demo-banner '+(workspaceMode?'workspace-demo-banner':'')}><div className="container"><span><Eye size={15}/>{t('وضع المعاينة · البيانات والصور توضيحية ولا تُحفظ في الحساب الحقيقي.','Preview mode · Illustrative data and images. Changes do not affect live records.')}</span>{!mobileCustomer&&<select aria-label={t('معاينة الدور','Preview role')} value={demoRole} onChange={e=>{setDemoRole(e.target.value);changePanel('overview')}}><option value="admin">{t('مدير المنصة','Administrator')}</option><option value="agent">{t('الوكيل','Agent')}</option><option value="office">{t('مدير المكتب','Office manager')}</option><option value="staff">{t('موظف مكتب','Office staff')}</option><option value="customer">{t('عميل','Customer')}</option></select>}<button onClick={liveMode}>{t('العودة للنسخة الحقيقية','Exit preview')}<X size={14}/></button></div></div>}
 <main id="content" className={website||(!mobileCustomer&&(view==='privacy'||view==='terms'))?'cw-main':workspaceMode?'workspace-home':customerPage?'workspace-page makan-surface makan-customer-site':view==='home'?'makan-home-page':'makan-surface'}>
 {view==='home'&&website?catalog(true):view==='home'&&<div className="makan-home">
  <section className="makan-landing-hero makan-container" aria-labelledby="makan-title">
   <img src="/images/courtyard.jpg" alt="" fetchPriority="high"/>
   <div className="makan-landing-copy">
    <p className="makan-landing-kicker">{t('جذورنا في سوريا','ROOTED IN SYRIA')}</p>
    <h1 id="makan-title">{t('لكل بداية مكان','Every beginning has a place')}</h1>
    <p>{t('مكان يجمع الباحثين عن عقار والوكلاء والمكاتب العقارية في سوريا ضمن مساحة عمل واحدة.','MAKAN brings home seekers, agents, and real estate offices together in one workspace for Syria.')}</p>
    <button className="button makan-landing-action" type="button" onClick={()=>customerSite?openCustomerPage('explore'):go('dashboard')}>{customerSite?t('تصفّح العقارات','Browse properties'):t('افتح مساحة العمل','Open Workspace')}{lang==='ar'?<ArrowLeft size={18}/>:<ArrowRight size={18}/>}</button>
   </div>
   <span className="makan-landing-caption">{t('فناء دمشقي · صورة تصورية','Damascene courtyard · Concept imagery')}</span>
  </section>
  <section className="makan-landing-capabilities makan-container" aria-label={t('ما يمكنك فعله في مكان','What you can do in MAKAN')}>
   {[
    {icon:Search,title:t('استكشف العقارات','Discover properties'),description:t('تصفّح العقارات واحفظ ما يلفت اهتمامك.','Browse properties and save the ones you like.')},
    {icon:Inbox,title:t('تواصل مع الوكلاء','Connect with agents'),description:t('أرسل استفسارك وتابع محادثاتك في مكان واحد.','Send an inquiry and keep your conversations together.')},
    {icon:Building2,title:t('أدر أعمالك العقارية','Manage your listings'),description:t('مساحة للوكلاء والمكاتب لإدارة العقارات والاستفسارات.','A workspace for agents and offices to manage listings and inquiries.')},
   ].map(({icon:Icon,title,description})=><div key={title}>
    <span aria-hidden="true"><Icon size={21}/></span><div><h2>{title}</h2><p>{description}</p></div>
   </div>)}
  </section>
 </div>}
 {view==='dashboard'&&<>
 {starting?<div className="workspace-boot">{workspaceMode&&<div className="boot-sidebar"><MakanLogo/><span>{t('مساحة العمل','Workspace')}</span></div>}<div className="boot-content" role="status"><span className="boot-line"/><h1>{t('مساحة مكان للأعمال','Your MAKAN workspace')}</h1><p>{t('جاري تجهيز بيانات حسابك…','Preparing your account…')}</p><div className="boot-stats"><i/><i/><i/></div></div></div>:!active&&!demo?<section className="container page-section"><Empty title={t('الحساب موقوف','Account suspended')} text={t('تواصل مع مدير المنصة لمراجعة حالة حسابك.','Contact the platform administrator to review your account status.')} action={<button className="button" onClick={()=>void signOut()}>{t('تسجيل الخروج','Sign out')}</button>}/></section>:schemaMissing&&!demo?<section className="container page-section"><div className="setup-card"><ShieldCheck size={30}/><span className="eyebrow">{t('إعداد مساحة العمل','WORKSPACE SETUP')}</span><h1>{t('الخطوة القادمة: تفعيل قاعدة البيانات','Next step: activate the database')}</h1><p>{t('تم ربط المشروع، لكن جداول مكان لم تُنشأ بعد. على مالك المشروع تشغيل ملف إعداد قاعدة البيانات، ثم منح حساب الإدارة صلاحياته.','The project is connected, but MAKAN’s tables are not installed. The project owner needs to run the database migration and assign the first administrator.')}</p><ol><li>{t('شغّل 001_initial.sql في SQL Editor.','Run 001_initial.sql in the SQL Editor.')}</li><li>{t('عدّل بريدك في 002_bootstrap_admin.sql وشغّله.','Set your email in 002_bootstrap_admin.sql and run it.')}</li><li>{t('اضغط على التحقق من الإعداد.','Check the setup below.')}</li></ol><div className="hero-cta"><button className="button solid" onClick={()=>void load()} disabled={loading}>{loading?<LoaderCircle className="spin" size={16}/>:<RefreshCw size={16}/>} {t('التحقق من الإعداد','Check setup')}</button></div><p className="small-note">{t('الملفات موجودة في مجلد supabase ضمن المشروع.','The scripts are in the project’s supabase folder.')}</p></div></section>:workspaceMode?<WorkspaceDashboard access={dashboardAccess} scope={scopeSwitch}
  roleLabel={demo?profileAccessLabel+t(' · معاينة',' · Preview'):profileAccessLabel} active={panel==='listings'&&status==='pending'?'pending':propertyPage?(listingAccess?'listings':'leads'):panel} key={panel} collapsed={workspaceCollapsed} toggleSidebar={toggleWorkspaceSidebar}
  ar={lang==='ar'} demo={demo} name={demo?dashboardPerson?.full_name||t('ريم حسين','Reem Hussain'):profile?.full_name?.trim()||user?.email?.split('@')[0]||profileAccessLabel}
  photo={workspacePhoto} homes={data} inquiryHomes={marketplaceData} leads={receivedInquiries} people={currentPeople} offices={teamOffices}
  loading={loading} error={error} reload={()=>void load()} exit={requestWorkspaceExit} home={()=>go('home')}
  language={()=>setLang(lang==='ar'?'en':'ar')} add={dashboardAccess.create?()=>openEditor(null):undefined} open={openListing}
  inquiry={lead=>{changePanel('leads');setInquiryTab('received');void openLead(lead,false)}}
  image={safeImage} navigate={(dest,match)=>{
   if(dest==='leads')setInquiryTab('received');
   changePanel(dest==='pending'?'listings':dest);
   if(dest==='listings'&&match)setStatus(match);else if(match)setDirectoryMatch(match);
   if(dest==='pending')setStatus('pending');
  }}
 >{propertyPage&&!selected?<div className="pd"><div className="pd-card ap-empty" role="status"><Building2/>
    <h2>{t('العقار غير متاح','Property unavailable')}</h2>
    <button className="pd-button" onClick={returnFromProperty}>{propertyBackLabel}</button></div></div>
   :propertyPage&&selected?<WorkspaceProperty manage={canManageListing(selected)} review={canReviewSelected} canEdit={canEditListing(selected)} key={selected.id} home={selected} ar={lang==='ar'} images={selected.image_urls.map(safeImage).filter(Boolean)}
    agent={contact?.name||currentPeople.find(person=>person.id===selected.agent_user_id)?.full_name||t('غير معيّن','Unassigned')}
    photo={contact?.photo} office={contact?.office||assignmentOffices.find(o=>o.id===selected.office_id)?.name}
    back={returnFromProperty} backLabel={propertyBackLabel} edit={()=>openEditor(selected)} busy={busy} label={statusLabel}
    facts={propertyFacts} reviews={demo?previewReviews.filter(r=>r.listing_id===selected.id):reviews.filter(r=>r.listing_id===selected.id)}
    note={reviewNote} write={setReviewNote} moderate={moderate} availability={value=>availability(selected,value)}/>
   :panel==='settings'?accountSettings
   :panel==='locations'&&dashboardAccess.directory?<AdminLocations ar={lang==='ar'} areas={areas} homes={marketplaceData} busy={busy} save={saveLocation} remove={removeLocation}/>
   :panel==='people'&&dashboardAccess.directory?<PeoplePanel key={usersVisit} initialSearch={directoryMatch} photoUrls={photoUrls}
    onCreate={()=>{setTeamAction(false);setTeamOfficeId(null);setUserActionError('');setUserEditor(null)}}
    onEdit={(person,office)=>{setTeamAction(office!==undefined);setTeamOfficeId(office||null);setUserActionError('');setUserEditor(person)}}
    onRemove={person=>{setTeamAction(false);setTeamOfficeId(null);setUserActionError('');setRemoveUser(person)}}
    people={currentPeople} memberships={assignmentMembers} roles={assignmentRoles} offices={assignmentOffices} homes={marketplaceData}
    leads={currentLeads} lang={lang} userId={demo?'demo-admin':user?.id||null} busy={busy} demo={demo}
    onRole={requestRoleChange} onStatus={requestAccountStatus}/>
   :panel==='offices'&&dashboardAccess.teams?<WorkspaceOffices directory={dashboardAccess.directory} ar={lang==='ar'} offices={teamOffices} members={demo?previewMembers:allMembers}
   people={demo?previewPeople:currentPeople} homes={marketplaceData} photos={photoUrls||{}} busy={busy} userId={dashboardPerson?.id}
   selected={directoryMatch} select={setDirectoryMatch} logo={o=>{setUserActionError('');setOfficeForm(o)}} verify={requestOfficeVerification}
   create={()=>{setUserActionError('');setOfficeForm('new')}}
   link={id=>{setUserActionError('');setTeamOfficeId(id||null);setOfficeForm('link')}}
   edit={(person,id)=>{setTeamAction(true);setTeamOfficeId(id||null);setUserActionError('');setUserEditor(person)}}
   remove={(person,id)=>{setTeamAction(true);setTeamOfficeId(id);setUserActionError('');setRemoveUser(person)}}/>
   :panel==='leads'?<WorkspaceInquiries ar={lang==='ar'} sent={sentView} received={receivedInquiries} outgoing={sentInquiries} homes={marketplaceData}
   people={currentPeople} photos={photoUrls||{}} image={safeImage} statuses={leadStatuses} label={statusLabel}
   change={setInquiryTab} open={l=>void openLead(l)} back={()=>{setLeadDetail(null);window.scrollTo(0,0)}}
   property={openListing} lead={leadDetail} editable={canEditInquiry} busy={busy} options={canReassign?reassignmentOptions:[]}
   notes={notes} notesState={notesState} download={rows=>exportLeads(rows)} assign={id=>saveWorkspaceInquiry({id})} save={(status,note)=>saveWorkspaceInquiry({status,note})}/>
   :panel==='listings'&&listingAccess&&<WorkspaceProperties create={dashboardAccess.create} review={dashboardAccess.review} canEdit={canEditListing} ar={lang==='ar'} homes={data} offices={assignmentOffices}
   filters={inventory} update={setInventory} status={status} setStatus={setStatus} image={safeImage}
   label={statusLabel} kind={typeLabel} open={openListing} edit={openEditor}/>}</WorkspaceDashboard>:website&&propertyPage?
 <CustomerProperty home={selected} lang={lang} contact={contact} facts={propertyFacts}
  images={selected?.image_urls.map(safeImage).filter(Boolean)||[]} price={selected?customerPrice(selected):''}
  back={returnFromProperty} backLabel={propertyBackLabel} saved={!!selected&&favorites.includes(selected.id)}
  toggle={()=>{if(selected)void favorite(selected)}} busy={busy} guest={guest} status={statusLabel}
  inquire={()=>{if(guest)showAuth('signin',t('سجّل الدخول لمراسلة الوكيل.','Sign in to message the agent.'));else if(selected)setComposeId(selected.id)}}/>
 :!mobileCustomer&&!propertyPage&&(panel==='explore'||panel==='favorites')?catalog(false):<div className={!mobileCustomer&&!propertyPage?'cw-site-content':'makan-container makan-customer-content'}><div className={!mobileCustomer&&!propertyPage?'cw-inner':'dashboard-main'}>{
 error&&!demo&&!(mobileCustomer&&guest&&panel==='settings')&&
 <div className="message error" role="alert">
  <AlertCircle size={17}/>
  {/failed to fetch|networkerror|load failed|connection failed/i.test(error)
   ?t('تعذّر الاتصال بمكان. حاول مرة أخرى.','Couldn’t connect to MAKAN. Please try again.')
   :error}
  <button className="text-btn" disabled={loading} onClick={()=>void load()}>{t('إعادة المحاولة','Retry')}</button>
 </div>
}
 {propertyPage?<><div className="property-page-controls">{propertyBackButton}
  {mobileCustomer&&selected&&<div className="home-tools">
   <button aria-label={t('مشاركة','Share')} onClick={async()=>{
    const text=[selected.title,names.label(selected.city),price(selected,lang)].join(' · ');
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);notify(t('تم نسخ التفاصيل','Details copied'))}}
    catch(e){if((e as Error).name!=='AbortError')notify(t('تعذرت المشاركة','Unable to share'))}
   }}><Share2 size={19}/></button>
   <button aria-label={t('حفظ العقار','Save property')} aria-pressed={favorites.includes(selected.id)} disabled={busy} onClick={()=>void favorite(selected)}><Heart size={20} fill={favorites.includes(selected.id)?'currentColor':'none'}/></button>
  </div>}
 </div>
 <section className="property-page" aria-labelledby="property-page-title">
  {listingDetail||<><h1 id="property-page-title">{t('العقار غير متاح','Property unavailable')}</h1><p>{t('قد يكون العقار قد أزيل أو لم يعد بإمكانك الوصول إليه.','This property may have been removed or you may no longer have access.')}</p></>}
 {mobileCustomer&&selected?.availability_status==='available'&&<div className="mobile-inquire"><button onClick={()=>guest?showAuth('signin'):setComposeId(selected.id)}><MessageCircle size={20}/>{t('إرسال استفسار','Send inquiry')}</button></div>}
 </section></>:<>
 {mobileCustomer&&(panel==='favorites'||panel==='leads')&&<MobileCollection key={panel}
  saved={panel==='favorites'} guest={guest} lang={lang} homes={savedProperties} messages={sentInquiries}
  listings={marketplaceData} signIn={()=>{pendingCustomerPanel.current=panel;showAuth()}}
  explore={()=>openCustomerPage('explore')} open={lead=>void openLead(lead,true)}
  status={statusLabel} image={safeImage} renderHome={l=><Card key={l.id} l={l}/>}/>}
 {mobileCustomer&&!staff&&panel==='explore'&&<section className="customer-properties"><div className="app-home-search">
  <h1>{t('اعثر على منزلك','Find your home')}</h1>
  <label className="region-picker"><MapPin size={16}/><select aria-label={t('المحافظة','Governorate')} value={city} onChange={e=>setCity(e.target.value)}>
   <option value="all">{t('كل المحافظات','All governorates')}</option>{names.choices.map(c=><option key={c} value={c}>{names.label(c)}</option>)}
  </select><ChevronDown size={16}/></label>
  <div className="home-query">
   <label><Search size={20}/><input placeholder={t('عقار أو حي','Property or neighbourhood')} aria-label={t('بحث','Search')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <button className="filter-trigger" aria-label={t('تصفية','Filters')} aria-haspopup="dialog" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(true)}><SlidersHorizontal size={22}/>{advancedFilterCount>0&&<span>{advancedFilterCount}</span>}</button>
  </div>
  <div className="home-purpose">{[['all',t('الكل','All homes')],['sale',t('شراء','Buy')],['rent',t('إيجار','Rent')]].map(([value,label])=><button key={value} aria-pressed={purpose===value} onClick={()=>setPurpose(value)}>{label}</button>)}</div>
 </div>
 {filtersOpen&&<Modal title={t('تصفية العقارات','Filters')} closeLabel={t('إغلاق','Close')} onClose={()=>setFiltersOpen(false)}>
  <MobileFilters initial={mobileFilters} count={f=>filtered(false,f).length} lang={lang} typeLabel={typeLabel} apply={applyMobileFilters}/>
 </Modal>}
 <div className="results-line">{mobileCustomer&&<h2>{query||advancedFilterCount||purpose!=='all'||city!=='all'?t('نتائج البحث','Search results'):t('عقارات متاحة','Available homes')}</h2>}<span>{filtered().length} {t('عقار','properties')}</span></div>{mobileCustomer&&guest&&panel==='explore'&&!available.length&&!error&&!loading?<div className="sample-invite">
  <img src="/images/courtyard.jpg" alt=""/>
  <p>{t('لا توجد عقارات منشورة حالياً.','No live listings yet.')}</p>
  <button className="button solid" onClick={()=>{changePanel('explore');preview('customer')}}>{t('تصفّح عقارات تجريبية','Explore sample homes')}</button>
 </div>:filtered().length?<div className="property-grid makan-card-grid">{filtered().map(l=><Card key={l.id} l={l}/>)}</div>:<Empty title={t('لا توجد عقارات مطابقة','No matching properties')} text={t('جرّب تغيير البحث أو تصفّح جميع العقارات.','Try changing your filters or browse all properties.')} action={<button className="button" onClick={()=>changePanel('explore')}>{t('جميع العقارات','All properties')}</button>}/>}</section>}
 {panel==='overview'&&renderOverview()}
 {panel==='leads'&&!mobileCustomer&&customerInquiries(false)}


 {panel==='settings'&&mobileCustomer&&guest&&<section className="customer-app-guest">
  <h1>{t('حسابي','My account')}</h1>
  <div className="account-welcome">
  <h2>{t('مرحباً بك في مكان','Welcome to MAKAN')}</h2>
  <p>{t('سجّل الدخول لحفظ العقارات ومتابعة استفساراتك.','Sign in to save homes and keep track of your inquiries.')}</p>
  <div className="customer-app-account-actions">
   <button className="button solid" onClick={()=>{pendingCustomerPanel.current='settings';showAuth()}}>{t('تسجيل الدخول','Sign in')}</button>
   <button className="button" onClick={()=>showAuth('signup')}>{t('إنشاء حساب','Create account')}</button>
  </div></div>
  <h3>{t('التفضيلات والمساعدة','Preferences & support')}</h3>
  <div className="account-menu">
   {accountLinks}
   <button onClick={()=>preview('customer')}><Eye/>{t('معاينة التطبيق','Preview the app')}<ChevronRight/></button>
  </div>
 </section>}
 {panel==='settings'&&mobileCustomer&&!guest&&<section className="member-account">
  <h1>{t('حسابي','My account')}</h1>
  <div className="member-card">
   <MobileBrandCover/>
   <MakanAvatar className="member-avatar" previewLanguage={lang} photoUrl={profilePhoto}
    name={demo?t('نور علي','Noor Ali'):profile?.full_name||user?.email}/>
   <h2 dir="auto">{demo?t('نور علي','Noor Ali'):profile?.full_name||t('حساب مكان','MAKAN account')}</h2>
   <p dir="ltr">{demo?'preview@example.com':user?.email}</p>
   <div className="member-status">{profile?.account_status==='active'&&!demo&&<CheckCircle2 size={14} aria-label={t('حساب نشط','Account active')}/>}{demo?t('معاينة','Preview'):profileAccessLabel}</div>
   <div className="member-shortcuts">
    <button onClick={()=>openCustomerPage('favorites')}><Heart/>{t('المحفوظات','Saved homes')}<strong>{savedProperties.length}</strong></button>
    <button onClick={()=>openCustomerPage('leads')}><MessageCircle/>{t('استفساراتي','Inquiries')}<strong>{sentInquiries.length}</strong></button>
   </div>
  </div>
  <h3>{t('إعدادات الحساب','Account settings')}</h3>
  <div className="account-menu">
   <button onClick={()=>{
    setNotice('');
    setPersonalEdit({name:demo?t('نور علي','Noor Ali'):profile?.full_name||'',phone:profile?.phone||''});
   }}><UserRound/>{t('البيانات الشخصية','Personal information')}<ChevronRight/></button>
   <button onClick={()=>inbox.show('direct')}><Bell/>{t('الإشعارات','Notifications')}<ChevronRight/></button>
   {!demo&&<button onClick={()=>showAuth('reset')}><KeyRound/>{t('إعادة تعيين كلمة المرور','Reset password')}<ChevronRight/></button>}
   {accountLinks}
  </div>
  {!demo&&members.length>0&&<AccountAffiliations lang={lang} members={members} offices={assignmentOffices}/>}
  <button className="member-exit" disabled={busy} onClick={()=>demo?liveMode():void signOut()}><LogOut size={18}/>{demo?t('إنهاء المعاينة','Exit preview'):t('تسجيل الخروج','Sign out')}</button>
 </section>}
 {panel==='settings'&&!mobileCustomer&&<div className="ao cw-settings">{accountSettings}</div>}
 </>}
 </div></div>}
 </>}
 {mobileCustomer&&(view==='privacy'||view==='terms')?<Modal title={view==='privacy'?t('سياسة الخصوصية','Privacy policy'):t('شروط الاستخدام','Terms of use')}
  closeLabel={t('العودة إلى حسابي','Back to my account')} onClose={()=>openCustomerPage('settings')}>
  <article className="legal-reader">
   <header>
    <MobileBrandCover/>
    <span className="recovery-symbol">{view==='privacy'?<ShieldCheck/>:<FileText/>}</span>
    <h3>{legalTitle}</h3>
    <p>{policyDraft}</p>
   </header>
   <LegalSections kind={view} sections={legalSections} mobile/>
   <button type="button" onClick={()=>openCustomerPage('settings')}>
    {lang==='ar'?<ArrowRight size={18}/>:<ArrowLeft size={18}/>}{t('العودة إلى حسابي','Back to my account')}
   </button>
  </article>
 </Modal>:(view==='privacy'||view==='terms')&&<CustomerLegal kind={view} sections={legalSections} draft={policyDraft} ar={lang==='ar'} visit={go}/>}
 </main>
 {mobileCustomer&&!propertyPage&&<nav className="customer-app-tabs" aria-label={t('التنقل الرئيسي','Main navigation')}>
  {mobileTabs.map(({destination,label,icon:Icon})=><button key={destination} aria-current={view==='dashboard'&&panel===destination?'page':undefined} onClick={()=>openCustomerPage(destination)}><span><Icon size={21}/></span>{label}</button>)}
 </nav>}
 {website?<SiteFooter {...site}/>:!mobileCustomer&&!workspaceMode&&<footer className="footer makan-footer"><div className="container footer-top"><button className="brand-link" onClick={()=>go('home')}><MakanLogo/></button><div><button onClick={()=>go('privacy')}>{t('الخصوصية','Privacy')}</button><button onClick={()=>go('terms')}>{t('الشروط','Terms')}</button>{customerSite?<button onClick={()=>openCustomerPage('explore')}>{t('ابحث عن عقار','Find a home')}</button>:<button onClick={()=>go('dashboard')}>{t('مساحة الأعمال','Workspace')}</button>}</div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {t('مكان للحلول العقارية','MAKAN. Every beginning has a place.')}</span></div></footer>}
 {admin&&officeForm&&<Modal title={typeof officeForm==='object'?officeForm.name:officeForm==='new'?t('إضافة مكتب جديد','Create an office'):t('ربط حساب مسجل','Add existing account')} closeLabel={t('إغلاق','Close')} onClose={()=>{if(!busy)setOfficeForm(null)}}>
 <form className="user-editor-form" onSubmit={officeForm==='link'?addMember:saveAdminOffice}>
 {typeof officeForm==='object'?<OfficeImagePicker required ar={lang==='ar'} busy={busy}/>:officeForm==='new'?<><p>{t('يمكنك توثيق المكتب بعد إنشائه.','New offices start unverified. You can verify the office from its details page.')}</p>
 <label>{t('اسم المكتب','Office name')}<input autoFocus required name="name" minLength={2} maxLength={160} placeholder={t('اسم المكتب العقاري','Real estate office name')}/></label>
 <OfficeImagePicker ar={lang==='ar'} busy={busy}/></>:<>
 <label>{t('المكتب','Office')}<select required name="office_id" defaultValue={teamOfficeId||''}><option value="">{t('اختر مكتباً','Select office')}</option>{assignmentOffices.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
 <label>{t('عضو الفريق','Team member')}<select required name="user_id"><option value="">{t('اختر حساباً','Select a registered account')}</option>{currentPeople.map(p=><option key={p.id} value={p.id}>{p.full_name||p.id}</option>)}</select></label>
 <label>{t('الوظيفة','Position')}<select name="office_role"><option value="staff">{t('موظف مكتب','Office staff')}</option><option value="agent">{t('وكيل','Agent')}</option><option value="manager">{t('مدير مكتب','Office manager')}</option></select></label>
 <p>{t('يؤدي هذا إلى إضافة العضوية أو تحديثها. لا تمنح العضوية صلاحية وكيل.','This adds or updates membership. Agent access is managed separately in Users.')}</p></>}
 {userActionError&&<p role="alert">{userActionError}</p>}
 <div className="workspace-confirmation-actions"><button className="button" type="button" disabled={busy} onClick={()=>setOfficeForm(null)}>{t('إلغاء','Cancel')}</button>
 <button className="button solid" disabled={busy}>{typeof officeForm==='object'?t('حفظ الصورة','Save image'):officeForm==='new'?t('إنشاء المكتب','Create office'):t('متابعة','Continue')}</button></div></form></Modal>}
 {userEditor!==false&&<Modal closeLabel={t('إغلاق','Close')} title={teamAction?(userEditor?(panel==='people'?(teamOfficeId?t('تعديل العضوية','Edit membership'):t('إضافة عضوية','Add membership')):t('تعديل عضو الفريق','Edit team member')):t('إضافة عضو للفريق','Add team member')):userEditor?t('تعديل المستخدم','Edit user'):t('إضافة مستخدم','New user')} onClose={()=>setUserEditor(false)}>{userActionError&&<p className="form-error user-action-error" role="alert">{userActionError}</p>}<UserEditor preview={demo} teamMode={teamAction} officeId={teamOfficeId} key={(userEditor?.id||'new')+(teamOfficeId||'')} person={userEditor} offices={userEditor&&teamAction&&!teamOfficeId&&panel==='people'?assignmentOffices.filter(o=>!assignmentMembers.some(m=>m.office_id===o.id&&m.user_id===userEditor.id)):teamOffices} members={demo?workspaceMemberships:allMembers} admin={admin} lang={lang} busy={busy} onSave={saveUserAccount}/></Modal>}
 {confirmation&&<Modal title={confirmation.title} closeLabel={t('إغلاق','Close')} onClose={()=>setConfirmation(null)}>
  <div className="workspace-confirmation">
   <p>{confirmation.description}</p>
   <div className="workspace-confirmation-actions">
    <button type="button" className="button" autoFocus onClick={()=>setConfirmation(null)}>{t('إلغاء','Cancel')}</button>
    <button type="button" className={'button solid'+(confirmation.danger?' danger':'')} disabled={busy} onClick={()=>{setConfirmation(null);void confirmation.run()}}>{confirmation.label}</button>
   </div>
  </div>
 </Modal>}
 {removeUser&&<Modal title={admin&&!teamAction?t('أرشفة حساب المستخدم؟','Archive this account?'):t('إزالة عضوية المكتب؟','Remove office membership?')} closeLabel={t('إغلاق','Close')} onClose={()=>setRemoveUser(null)}><form className="user-editor-form" onSubmit={e=>{e.preventDefault();void removeUserAccount(teamOfficeId||String(new FormData(e.currentTarget).get('office_id')||'')||null)}}><h3>{removeUser.full_name}</h3><p>{admin&&!teamAction?t('سيُوقف الحساب ويُؤرشف مع الاحتفاظ بالسجلات. يجب إعادة إسناد العقارات والاستفسارات النشطة أولاً.','The account will be suspended and archived while records are preserved. Reassign active properties and inquiries first.'):t('سيُوقف وصول هذا العضو إلى المكتب المحدد. يبقى حسابه وعضوياته الأخرى كما هي.','This membership will be suspended. Their account and other memberships remain available.')}</p>{(!admin||teamAction)&&<label>{t('المكتب','Office')}<select defaultValue={teamOfficeId||''} disabled={!!teamOfficeId} name="office_id" required>{assignmentOffices.filter(o=>(demo?workspaceMemberships:allMembers).some(m=>m.user_id===removeUser.id&&m.office_id===o.id)).map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}{userActionError&&<p className="form-error" role="alert">{userActionError}</p>}<div className="workspace-confirmation-actions"><button type="button" className="button" autoFocus disabled={busy} onClick={()=>setRemoveUser(null)}>{t('إلغاء','Cancel')}</button><button className="button solid danger" disabled={busy}>{admin&&!teamAction?t('أرشفة الحساب','Archive account'):t('إزالة العضوية','Remove membership')}</button></div></form></Modal>}
 {mobileCustomer&&(auth==='reset'||auth==='newpassword')?<Modal
  title={auth==='reset'?t('إعادة تعيين كلمة المرور','Reset password'):t('كلمة مرور جديدة','New password')}
  closeLabel={t('إغلاق','Close')} onClose={()=>{pendingCustomerPanel.current=null;setAuth(null)}}>
  <form className="recovery-editor" key={auth} onSubmit={handleAuth}>
   <section className="recovery-card">
    <MobileBrandCover/>
    <span className="recovery-symbol">{authNote?<Mail/>:<KeyRound/>}</span>
    <h3>{auth==='newpassword'?t('اختر كلمة مرور جديدة','Choose a new password'):authNote?t('تحقّق من بريدك','Check your inbox'):t('استعادة الحساب عبر البريد','Reset by email')}</h3>
    <p role="status">{auth==='newpassword'?(recoveryReady?t('استخدم 8 أحرف على الأقل، ثم أكّد كلمة المرور.','Use at least 8 characters, then confirm your new password.'):t('جاري التحقق من رابط الاستعادة…','Verifying your reset link…')):
     authNote||t('سنرسل رابطاً إلى بريد حسابك لاختيار كلمة مرور جديدة.','We’ll send a link to your account email so you can choose a new password.')}</p>
   </section>
   <section className="personal-fields">
    {auth==='reset'?<label>{t('البريد الإلكتروني','Email address')}
     <span><Mail/><input name="email" type="email" autoComplete="email" required dir="ltr" placeholder="name@example.com"
      defaultValue={user?.email||''} onChange={()=>{setAuthNote('');setAuthError('')}}/></span>
    </label>:<>
     {['password','confirm_password'].map(field=><label key={field}>
      {field==='password'?t('كلمة المرور الجديدة','New password'):t('تأكيد كلمة المرور','Confirm password')}
      <span><KeyRound/><input name={field} type={reveal?'text':'password'} minLength={8} maxLength={128} required
       autoComplete="new-password" dir="ltr" disabled={!recoveryReady} onChange={()=>setAuthError('')}/></span>
     </label>)}
     <button className="recovery-visibility" type="button" aria-pressed={reveal} onClick={()=>setReveal(v=>!v)}>
      {reveal?<EyeOff size={17}/>:<Eye size={17}/>}{reveal?t('إخفاء كلمات المرور','Hide passwords'):t('إظهار كلمات المرور','Show passwords')}
     </button>
    </>}
    {authError&&<p className="form-error" role="alert">{Array.isArray(authError)?t(authError[0],authError[1]):authError}</p>}
    <button type="submit" disabled={busy||(auth==='newpassword'&&!recoveryReady)}>
     {busy?<Busy/>:auth==='newpassword'?<Check size={19}/>:<Send size={18}/>}
     {auth==='newpassword'?t('حفظ كلمة المرور','Save password'):authNote?t('إعادة إرسال الرابط','Resend link'):t('إرسال رابط الاستعادة','Send reset link')}
    </button>
    {auth==='reset'&&<button type="button" disabled={busy} onClick={()=>{if(user){pendingCustomerPanel.current=null;setAuth(null)}else showAuth('signin')}}>
     {lang==='ar'?<ArrowRight size={17}/>:<ArrowLeft size={17}/>}{user?t('العودة إلى حسابي','Back to my account'):t('العودة لتسجيل الدخول','Back to sign in')}
    </button>}
   </section>
   {auth==='reset'&&<p className="recovery-hint"><ShieldCheck size={19}/>{t('لا تتغيّر كلمة مرورك إلا بعد فتح الرابط وحفظ كلمة مرور جديدة.','Your current password stays the same until you open the link and save a new one.')}</p>}
  </form>
 </Modal>:auth&&<Modal authDialog closeLabel={t('إغلاق','Close')} title={auth==='signin'?t('أهلاً بعودتك','Welcome back'):auth==='signup'?t('إنشاء حساب','Create an account'):auth==='reset'?t('استعادة الحساب','Reset your password'):auth==='confirm'?t('تأكيد بريدك الإلكتروني','Confirm your email'):t('كلمة مرور جديدة','New password')} onClose={()=>{pendingCustomerPanel.current=null;setAuth(null)}}>
  <CustomerAuthForm key={auth} mode={auth} t={t} mobile={mobileCustomer} busy={busy}
   ready={recoveryReady} error={authError} note={authNote} change={showAuth} submit={handleAuth}/>
 </Modal>}
 {edit!==false&&<Modal closeLabel={t('إغلاق','Close')} title={edit?t('تعديل العقار','Edit property'):t('أضف مساحة جديدة','Add a new property')} onClose={()=>setEdit(false)} wide>
 <WorkspaceListingForm canAssign={admin}
  edit={edit} busy={busy} demo={demo} lang={lang}
  typeLabel={typeLabel} areas={areas} furnishingLabels={furnishingLabels} safeImage={safeImage}
  listingAgent={listingAgent} listingOffice={listingOffice} setListingAgent={setListingAgent} setListingOffice={setListingOffice}
  assignableAgents={assignableAgents} assignmentOffices={assignmentOffices} allowedOfficeIds={allowedOfficeIds} ownOffices={ownOffices}
  listingFormError={listingFormError} setListingFormError={setListingFormError} agentRequiredMessage={agentRequiredMessage} saveListing={saveListing}/>
 </Modal>}
 {mobileCustomer&&inbox.screen&&<Modal title={inbox.screen==='inbox'?t('الإشعارات','Notifications'):t('إعدادات الإشعارات','Alert settings')} closeLabel={t('إغلاق','Close')} onClose={()=>inbox.show(null)}>
  <MobileAlerts state={inbox} ar={lang==='ar'} demo={demo} preview={()=>preview('customer')} open={openAlertTarget}/>
 </Modal>}
 {mobileCustomer&&!guest&&personalEdit&&<Modal title={t('البيانات الشخصية','Personal information')}
  closeLabel={t('إغلاق','Close')} onClose={()=>setPersonalEdit(null)}>
  <form className="personal-editor" onSubmit={requestProfileSave}>
   <section className="personal-photo">
    <MobileBrandCover/>
    <MakanAvatar className="member-avatar" previewLanguage={lang} photoUrl={profilePhoto}
     name={personalEdit.name||user?.email}/>
    {!demo&&<>
     <input ref={photoPicker} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={event=>{
      const file=event.currentTarget.files?.[0];
      event.currentTarget.value='';
      if(file)void uploadProfilePhoto(file);
     }}/>
     <button type="button" disabled={busy||!profile} onClick={()=>photoPicker.current?.click()}>
      <Camera size={18}/>{profilePhoto?t('تغيير الصورة','Change photo'):t('إضافة صورة','Add photo')}
     </button>
     <p>{t('تُحفظ الصورة فور اختيارها.','Your photo saves immediately.')}<br/><bdi>JPG, PNG, WebP · {t('حتى 5 ميغابايت','up to 5 MB')}</bdi></p>
    </>}
    {demo&&<p>{t('هذا ملف توضيحي فقط','This is a sample profile')}</p>}
   </section>
   <section className="personal-fields">
    <label>{t('الاسم الكامل','Full name')}
     <span><UserRound/><input autoComplete="name" name="name" required maxLength={160} value={personalEdit.name}
      onChange={e=>setPersonalEdit({...personalEdit,name:e.currentTarget.value})}/></span>
    </label>
    <label>{t('رقم الهاتف','Phone number')}
     <span><Phone/><input autoComplete="tel" name="phone" type="tel" dir="ltr" maxLength={40} value={personalEdit.phone}
      onChange={e=>setPersonalEdit({...personalEdit,phone:e.currentTarget.value})}/></span>
    </label>
    <label>{t('البريد الإلكتروني','Email')}
     <span><Mail/><input type="email" readOnly dir="ltr" value={demo?'preview@example.com':user?.email||''}/></span>
     <small>{t('هذا البريد مخصّص لتسجيل الدخول ولا يمكن تغييره هنا.','Your sign-in email can’t be changed here.')}</small>
    </label>
   </section>
   <div className="personal-actions">
    {notice&&<p role="status">{notice}</p>}
    <button type="submit" disabled={busy||demo||!profile||(personalEdit.name===(profile.full_name||'')&&personalEdit.phone===(profile.phone||''))}>
     <Busy/>{t('حفظ التغييرات','Save changes')}
    </button>
   </div>
  </form>
 </Modal>}
 {(mobileCustomer||website)&&!guest&&selected&&composeId===selected.id&&<Modal
  title={t('إرسال استفسار','Send inquiry')} closeLabel={t('إغلاق','Close')}
  onClose={()=>{setComposeId(null);setSendError(false)}}>
  <InquiryForm selected={selected} lang={lang} image={safeImage(selected.image_urls[0])}
   amount={mobileCustomer?price(selected,lang):customerPrice(selected)} profile={mobileCustomer?profile:dashboardPerson}
   demo={demo} busy={busy} sendError={sendError} clearError={()=>setSendError(false)} submitInquiry={submitInquiry}/>
 </Modal>}
 {(mobileCustomer||website)&&leadDetail&&leadDetail.customer_user_id===inquiryUserId&&<Modal title={t('تفاصيل الاستفسار','Inquiry details')} closeLabel={t('إغلاق','Close')} onClose={()=>{setLeadDetail(null);setNotes([])}}>
  <CustomerInquiry key={leadDetail.id} mobile={mobileCustomer} leadDetail={leadDetail} listing={leadProperty}
   image={safeImage(leadProperty?.image_urls[0])} amount={leadProperty?customerPrice(leadProperty):''}
   lang={lang} profilePhoto={workspacePhoto} statusLabel={statusLabel}
   onOpen={()=>{if(leadProperty){setLeadDetail(null);setNotes([]);openListing(leadProperty)}}}/>
 </Modal>}
 {notice&&<div className="toast" role="status"><CheckCircle2 size={18}/><span>{notice}</span><button aria-label={t('إغلاق','Close')} onClick={()=>setNotice('')}><X size={16}/></button></div>}
 </LocationContext.Provider>}
 </>
}
