'use client';
import {useLocationNames} from './LocationNames';
import {useState,useRef,type ReactNode} from 'react';
import {ArrowRight,Bath,BedDouble,ChevronDown,ChevronRight,Globe,ArrowLeft,ArrowUpRight,House,KeyRound,MapPin,Maximize,Menu,Search,SlidersHorizontal,Wallet,X} from 'lucide-react';
import {type Listing,type Lead,type Language} from '@/lib/model';
import {inquiryStatus} from './CustomerInquiry';
import {PropertyLocation,SaveProperty} from './CustomerProperty';
import {CustomerHeading,CustomerDialogHeading} from './CustomerUi';
import {defaults} from './MobileFilters';

type Filters=typeof defaults;
type Tab='home'|'explore'|'favorites'|'leads'|'settings';
type Site={workspace?:()=>void;lang:Language;active:string;visit:(tab:Tab)=>void;name:string;photo?:string|null;language:()=>void;legal:(page:'privacy'|'terms')=>void};
const translate=(lang:Language)=>(ar:string,en:string)=>lang==='ar'?ar:en;
function links(lang:Language){
 const t=translate(lang);
 return {home:t('الرئيسية','Home'),explore:t('استكشف','Explore'),favorites:t('المحفوظات','Saved'),leads:t('الاستفسارات','Inquiries'),settings:t('حسابي','My account')};
}
export function SiteHeader(p:Site){
 const [menu,setMenu]=useState(false),t=translate(p.lang),tabs=links(p.lang);
 function visit(tab:Tab){setMenu(false);p.visit(tab)}
 return <header className="cw cw-head" onKeyDown={e=>{if(e.key==='Escape')setMenu(false)}}>
  <div className="cw-bar">
   <button onClick={()=>visit('home')}><img className="cw-logo" src="/makan-logo.svg" alt="MAKAN"/></button>
   <nav id="customer-navigation" data-open={menu} aria-label={t('التنقل الرئيسي','Main navigation')}>{(['home','explore','favorites','leads'] as const).map(k=><button key={k} aria-current={p.active===k?'page':undefined} onClick={()=>visit(k)}>{tabs[k]}</button>)}
    {p.workspace&&<button onClick={()=>{setMenu(false);p.workspace?.()}}>{t('مساحة العمل','Workspace')}</button>}
   </nav>
   <div><button onClick={p.language}><Globe size={19}/>{t('EN','عربي')}</button>
    <button className={'cw-user'+(!p.name?' cw-primary':'')} aria-label={p.name?tabs.settings:t('تسجيل الدخول','Sign in')} aria-current={p.active==='settings'?'page':undefined} onClick={()=>visit('settings')}>
    {p.name?<><span>{p.photo?<img src={p.photo} alt=""/>:p.name.split(' ').slice(0,2).map(v=>v[0]).join('')}</span><bdi>{p.name}</bdi></>:t('تسجيل الدخول','Sign in')}</button>
    <button aria-label={t('القائمة','Menu')} className="cw-menu" aria-controls="customer-navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
   </div>
  </div>
 </header>
}
export function SiteFooter(p:Site){
 const t=translate(p.lang),tabs=links(p.lang);
 return <footer className="cw cw-foot">
  <div className="cw-wrap cw-foot-main">
   <button onClick={()=>p.visit('home')}><img className="cw-logo" src="/makan-logo.svg" alt="MAKAN"/></button>
   <div className="cw-foot-links" role="navigation" aria-label={t('روابط التذييل','Footer')}>
    {(['explore','favorites','leads','settings'] as const).map(k=><button key={k} onClick={()=>p.visit(k)}>{tabs[k]}</button>)}
   </div>
  </div>
  <div className="cw-wrap cw-foot-meta">
   <small dir="ltr">© {new Date().getFullYear()} MAKAN Property Solutions</small>
   <div className="cw-foot-links">
    <button onClick={()=>p.legal('privacy')}>{t('سياسة الخصوصية','Privacy policy')}</button>
    <button onClick={()=>p.legal('terms')}>{t('شروط الاستخدام','Terms of use')}</button>
   </div>
  </div>
 </footer>
}
function LandingHero({lang}:{lang:Language}){
 const t=translate(lang),[index,select]=useState(0);
 const scenes=[
  ['/images/damascus.webp',t('دمشق القديمة','Old Damascus')],
  ['/images/interior.jpg',t('تصميم داخلي','Living spaces')],
  ['/images/courtyard.jpg',t('بيت دمشقي','Damascene courtyard')]
 ];
 const [photo,caption]=scenes[index];
 return <section className="landing-hero" data-alternate={index!==0}>
  <img src={photo} alt="" fetchPriority="high"/>
  <div className="cw-wrap">
   <div className="landing-kicker">{t('مكان  /  سوريا','MAKAN  /  SYRIA')}</div>
   <h1>{t('اعثر على مكانك','Find your place')} <em>{t('في سوريا.','in Syria.')}</em></h1>
   <p>{t('استكشف منازل للبيع والإيجار، من باحات دمشق إلى ساحل البحر المتوسط.','Explore homes for sale and rent, from the courtyards of Damascus to the Mediterranean coast.')}</p>
   <div className="landing-scenes">
    <span aria-live="polite">{index===0&&<MapPin size={19}/>}{caption}</span>
    {([-1,1] as const).map(step=><button key={step} aria-label={step<0?t('الصورة السابقة','Previous photo'):t('الصورة التالية','Next photo')} onClick={()=>select(i=>(i+step+scenes.length)%scenes.length)}>
     {step<0?<ArrowLeft/>:<ArrowRight/>}
    </button>)}
   </div>
  </div>
 </section>
}

type Browse={lang:Language;filters:Filters;apply:(f:Filters)=>void;typeLabel:(s:string)=>string;locations:string[]};
function PropertySearch({lang,filters,apply:submit,typeLabel,locations,home,showResults}:Browse&{home:boolean;showResults:()=>void}){
 const [draft,setDraft]=useState({...defaults,purpose:'sale'});
 const f=home?draft:filters,apply=home?setDraft:submit;
 const names=useLocationNames();
 const t=translate(lang),dialog=useRef<HTMLDialogElement>(null);
 const cityList=Array.from(new Set([...names.choices,...locations]));
 return <div className="cw-search">
 {home&&<div className="landing-purpose">{(['sale','rent'] as const).map(v=>
  <button key={v} aria-pressed={f.purpose===v} onClick={()=>apply({...f,purpose:v})}>{v==='sale'?t('شراء','Buy'):t('إيجار','Rent')}</button>
 )}</div>}
 {([
 ['city',MapPin,t('الموقع','Location'),['all',...cityList],(x:string)=>x==='all'?t('كل المحافظات','All locations'):names.label(x)],
 ['purpose',KeyRound,t('نوع العرض','Purpose'),['all','sale','rent'],(x:string)=>x==='all'?t('شراء أو إيجار','Buy or rent'):x==='sale'?t('شراء','Buy'):t('إيجار','Rent')],
 ['kind',House,t('نوع العقار','Property type'),['all','apartment','house','villa','land','commercial'],(x:string)=>x==='all'?t('كل الأنواع','Any type'):typeLabel(x)]
 ] as const).map(([key,Icon,label,values,format])=>home&&key==='purpose'?null:<label key={key}><Icon/><span>{label}<select aria-label={label} value={f[key]} onChange={e=>apply({...f,[key]:e.target.value})}>{values.map(v=><option key={v} value={v}>{format(v)}</option>)}</select></span><ChevronDown/></label>)}
 <button className="cw-price" onClick={()=>{dialog.current?.querySelector('form')?.reset();dialog.current?.showModal()}}><Wallet/><span>{t('نطاق السعر','Price range')}<strong>{f.minPrice||f.maxPrice||f.currency!=='all'?[(f.minPrice||'0')+' – '+(f.maxPrice||'∞'),f.currency==='all'?'':f.currency].join(' '):t('كل الأسعار','Any budget')}</strong></span><ChevronDown/></button>
 {home&&<label><BedDouble/><span>{t('غرف النوم','Bedrooms')}<select aria-label={t('غرف النوم','Bedrooms')} value={f.beds} onChange={e=>apply({...f,beds:Number(e.target.value)})}>
  {[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n?n+'+':t('أي عدد','Any number')}</option>)}
 </select></span><ChevronDown/></label>}
 <button className="cw-primary" onClick={()=>home?submit(f):showResults()}>{t('بحث','Search')}<Search size={20}/></button>
 <dialog ref={dialog} className="cw-dialog" aria-label={t('نطاق السعر','Price range')} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 <form key={[f.currency,f.minPrice,f.maxPrice].join('-')} onSubmit={e=>{
 e.preventDefault();const values=new FormData(e.currentTarget),minPrice=String(values.get('min')),maxPrice=String(values.get('max'));
 const field=e.currentTarget.elements.namedItem('max') as HTMLInputElement;
 if(maxPrice&&+minPrice>+maxPrice){field.setCustomValidity(t('تحقق من نطاق السعر','Maximum must be at least the minimum'));field.reportValidity();return}
 dialog.current?.close();apply({...f,minPrice,maxPrice,currency:String(values.get('currency'))})
 }} onReset={e=>(e.currentTarget.elements.namedItem('max') as HTMLInputElement).setCustomValidity('')} onInput={e=>(e.currentTarget.elements.namedItem('max') as HTMLInputElement).setCustomValidity('')}>
 <CustomerDialogHeading title={t('نطاق السعر','Price range')} closeLabel={t('إغلاق','Close')} close={()=>dialog.current?.close()}/>
 <label>{t('العملة','Currency')}<select name="currency" defaultValue={f.currency}><option value="all">{t('كل العملات','All currencies')}</option><option>USD</option><option>SYP</option></select></label>
 <label>{t('الحد الأدنى','Minimum')}<input name="min" type="number" min="0" step="any" defaultValue={f.minPrice}/></label>
 <label>{t('الحد الأعلى','Maximum')}<input name="max" type="number" min="0" step="any" defaultValue={f.maxPrice}/></label>
 <button className="cw-primary">{t('تطبيق','Apply')}</button></form></dialog>
 </div>
}
type Catalog=Browse&{home:boolean;saved:boolean;rows:Listing[];favorites:string[];busy:boolean;open:(l:Listing)=>void;save:(l:Listing)=>void;price:(l:Listing)=>string;image:(url:string)=>string;status:(s:string)=>string;visit:Site['visit'];loading:boolean;error:string;retry:()=>void;recent?:ReactNode};
function PropertyCard({l,p}:{l:Listing;p:Catalog}){
 const t=translate(p.lang),saved=p.favorites.includes(l.id),src=p.image(l.image_urls[0]);
 return <article className="cw-card">
 <div className="cw-image"><button aria-label={l.title} onClick={()=>p.open(l)}>{src?<img src={src} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true}}/>:<House/>}</button>
 <b>{l.availability_status!=='available'?p.status(l.availability_status):l.purpose==='sale'?t('للبيع','For sale'):t('للإيجار','For rent')}</b>
 <SaveProperty saved={saved} lang={p.lang} busy={p.busy} toggle={()=>p.save(l)}/></div>
 <div className="cw-body"><strong><bdi>{p.price(l)}</bdi>{l.purpose==='rent'&&(l.rent_period==='year'?t(' / سنة',' / year'):t(' / شهر',' / month'))}</strong>
 <h3><button dir="auto" onClick={()=>p.open(l)}>{l.title}</button></h3>
 <PropertyLocation home={l} lang={p.lang}/>
 <div className="cw-spec">{l.bedrooms>0&&<span><BedDouble/>{l.bedrooms} {t('غرف','beds')}</span>}{l.bathrooms>0&&<span><Bath/>{l.bathrooms} {t('حمامات','baths')}</span>}<span><Maximize/>{l.area_sqm} {t('م²','m²')}</span></div></div>
 </article>
}
export function CustomerCatalog(p:Catalog){
 const t=translate(p.lang),f=p.filters,[more,setMore]=useState(false);
 const results=useRef<HTMLDivElement>(null);
 const update=(v:Partial<Filters>)=>p.apply({...f,...v});
 const explore=<button className="cw-link" onClick={()=>p.visit('explore')}>{t('استكشف العقارات','Explore all homes')}{p.home?<ArrowUpRight size={22}/>:<ArrowRight size={18}/>}</button>;
 return <div className={'cw cw-page'+(p.home?' cw-home':'')}>
 {p.home&&<LandingHero lang={p.lang}/>}
 <div className="cw-wrap">
 {!p.home&&<CustomerHeading title={p.saved?t('المحفوظات','Saved'):t('استكشف','Explore')} description={p.saved?t('قارن بين العقارات التي حفظتها.','Keep your favorite homes together and compare the details.'):t('ابحث عن عقار للبيع أو الإيجار في منطقتك المفضلة.','Find homes for sale and rent in your preferred area.')}>{p.saved&&explore}</CustomerHeading>}
 {!p.saved&&<PropertySearch {...p} showResults={()=>{results.current?.focus({preventScroll:true});results.current?.scrollIntoView({block:'start'})}}/>}
 {p.home?<div className="cw-line"><h2>{t('عقارات مميزة','Featured homes')}</h2>{explore}</div>:<>
 <div className="cw-tools">{['all','sale','rent'].map((v,i)=><button key={v} aria-pressed={f.purpose===v} onClick={()=>update({purpose:v})}>{[t('الكل','All'),t('للبيع','For sale'),t('للإيجار','For rent')][i]}</button>)}
 <select aria-label={t('الترتيب','Sort')} value={f.sort} onChange={e=>update({sort:e.target.value})}><option value="newest">{t('الأحدث','Newest first')}</option><option value="price-low">{t('الأقل سعراً','Lowest price')}</option><option value="price-high">{t('الأعلى سعراً','Highest price')}</option></select>
 <button aria-expanded={more} onClick={()=>setMore(!more)}><SlidersHorizontal size={17}/>{t('تصفية','Filters')}</button></div>
 {more&&<div className="cw-extra"><input type="search" aria-label={t('بحث','Search')} placeholder={t('عقار أو حي','Property or neighborhood')} value={f.query} onChange={e=>update({query:e.target.value})}/>
 {(['beds','baths'] as const).map(k=><label key={k}>{k==='beds'?t('غرف النوم','Bedrooms'):t('الحمامات','Bathrooms')}<select value={f[k]} onChange={e=>update({[k]:+e.target.value})}>{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n?n+'+':t('الكل','Any')}</option>)}</select></label>)}
 <button onClick={()=>p.apply(defaults)}>{t('مسح الكل','Reset all')}</button></div>}</>}
 <div className="cw-results" ref={results} tabIndex={-1} aria-label={t('نتائج البحث','Search results')}>
 {p.rows.length?<div className="cw-grid">{p.rows.map(l=><PropertyCard key={l.id} l={l} p={p}/>)}</div>:<div className="cw-empty" role="status">{p.loading?t('جارٍ التحميل…','Loading homes…'):p.error?<button onClick={p.retry}>{t('تعذر التحميل، حاول مجدداً','Couldn’t load homes. Retry')}</button>:p.home?t('لا توجد عقارات متاحة حالياً','No homes available right now.'):p.saved&&!p.favorites.length?t('احفظ العقارات باستخدام رمز القلب','Use the heart on a home to save it here.'): <button onClick={()=>p.apply(defaults)}>{t('لا توجد نتائج، امسح الفلاتر','No matches. Clear filters')}</button>}</div>}
 </div>
 {p.saved&&p.recent}</div></div>
}

export function CustomerInquiries({lang,leads,homes,status,open,image,recent=false,explore}:{
 lang:Language;leads:Lead[];homes:Listing[];status:(s:string)=>string;open:(l:Lead)=>void;image:(s:string)=>string;recent?:boolean;explore:()=>void;
}){
 const names=useLocationNames();
 const t=translate(lang),[q,search]=useState(''),[tab,select]=useState('');
 const listings=new Map(homes.map(h=>[h.id,h]));
 const matches=leads.filter(l=>[listings.get(l.listing_id)?.title,l.message].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 const rows=recent?leads.slice(0,1):matches.filter(l=>!tab||l.status===tab);
 if(recent&&!rows.length)return null;
 return <section className={recent?'cw-recent':'cw cw-wrap cw-page'}>
 {recent?<h2>{t('آخر استفسار','Recently inquired about')}</h2>:<>
 <CustomerHeading title={t('الاستفسارات','Inquiries')} description={t('تابع استفساراتك ومواعيد المعاينة.','Check your viewing requests and follow up with agents.')}/>
 <div className="cw-tools">{['',...new Set(leads.map(l=>l.status))].map(k=><button key={k} aria-pressed={tab===k} onClick={()=>select(k)}>{!k?t('الكل','All'):inquiryStatus(k,lang,status)} <b>{matches.filter(l=>!k||k===l.status).length}</b></button>)}
 <input type="search" aria-label={t('بحث في الاستفسارات','Search inquiries')} placeholder={t('بحث في الاستفسارات','Search inquiries')} value={q} onChange={e=>search(e.target.value)}/></div></>}
 {rows.map(l=>{
 const h=listings.get(l.listing_id),src=h&&image(h.image_urls[0]);
 return <button key={l.id} className="cw-inquiry" onClick={()=>open(l)}>
 {src?<img src={src} alt=""/>:<House/>}
 <span><strong dir="auto">{h?.title||t('استفسار عن عقار','Property inquiry')}</strong><small>{h&&[h.district,names.label(h.city)].join(' · ')}</small><span dir="auto">{l.message}</span></span>
 <span><b data-status={l.status}>{inquiryStatus(l.status,lang,status)}</b><time>{new Date(l.created_at).toLocaleDateString(lang,{dateStyle:'medium'})}</time></span><ChevronRight/></button>
 })}
 {!rows.length&&<div className="cw-empty">{leads.length?t('لا توجد نتائج','No matching inquiries'):<button onClick={explore}>{t('لا توجد استفسارات، استكشف العقارات','No inquiries yet. Explore homes')}</button>}</div>}
 </section>
}
