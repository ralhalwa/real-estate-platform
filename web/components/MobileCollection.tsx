import {useLocationNames} from './LocationNames';
import {useState} from 'react';
import {ArrowRight, Heart, MessageCircle, Search, Building2, ChevronRight} from 'lucide-react';
import type {Language, Lead, Listing} from '@/lib/model';

type Props = {
  saved:boolean;
  guest:boolean;
  lang:Language;
  homes:Listing[];
  messages:Lead[];
  listings:Listing[];
  signIn:()=>void;
  explore:()=>void;
  open:(lead:Lead)=>void;
  status:(key:string)=>string;
  image:(url?:string)=>string;
  renderHome:(home:Listing)=>React.ReactNode;
};

export default function MobileCollection({saved,guest,lang,homes,messages,listings,signIn,explore,open,status,image,renderHome}:Props){
  const [filter,setFilter]=useState('all');
  const [search,setSearch]=useState('');
 const names=useLocationNames();
  const t=(ar:string,en:string)=>lang==='ar'?ar:en;
  const Icon=saved?Heart:MessageCircle;
  const empty=guest||!(saved?homes:messages).length;
  const heading=saved?t('العقارات المحفوظة','Saved homes'):t('استفساراتي','My inquiries');
  const tabs=saved?[['all',t('الكل','All homes')],['sale',t('شراء','Buy')],['rent',t('إيجار','Rent')]]
    :[['all',t('الكل','All')],['active',t('نشطة','Active')],['closed',t('مغلقة','Closed')]];
  const matches=(...values:(string|undefined)[])=>values.join(' ').toLowerCase().includes(search.trim().toLowerCase());
  const results=empty?[]:saved?homes.filter(h=>(filter==='all'||filter===h.purpose)&&matches(h.title,h.city,names.englishName(h.city),h.district)).map(renderHome)
    :messages.slice().sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).map(lead=>{
      const home=listings.find(l=>l.id===lead.listing_id);
      const closed=['closed','lost','rejected'].includes(lead.status);
      if((filter!=='all'&&closed!==(filter==='closed'))||!matches(home?.title,home?.district,lead.message))return null;
      const src=image(home?.image_urls[0]);
      return <button className="inquiry-tile" key={lead.id} onClick={()=>open(lead)}>
        <span className="inquiry-thumb"><Building2/>{src&&<img src={src} alt="" onError={e=>{e.currentTarget.hidden=true}}/>}</span>
        <span className="inquiry-summary">
          <span className="inquiry-info"><span data-closed={closed}>{status(lead.status)}</span>
            <time dateTime={lead.created_at}>{new Intl.DateTimeFormat(lang==='ar'?'ar-SY':'en-GB',{day:'numeric',month:'short'}).format(new Date(lead.created_at))}</time>
          </span>
          <strong dir="auto">{home?.title||t('استفسار عن عقار','Property inquiry')}</strong>
          <span dir="auto">{lead.demo_reply ? t('رد تجريبي من ','Demo reply from ')+lead.demo_reply.agent : lead.message}</span>
        </span>
        <ChevronRight size={17}/>
      </button>
    }).filter(Boolean);
  const hint=saved?t('بحث في المحفوظات','Search saved homes'):t('ابحث في العقارات والرسائل','Search homes or messages');
  return <section className="mobile-collection">
    <h1>{heading}</h1>
    {empty?<div className="collection-empty">
      <img src={saved?'/images/courtyard.jpg':'/images/interior.jpg'} alt=""/>
      <div>
        <span><Icon size={25}/></span>
        <h2>{saved?t('احتفظ بما يعجبك','Keep your favourites close'):t('تابع استفساراتك','Track your inquiries')}</h2>
        <p>{guest?(saved?t('سجّل الدخول لحفظ العقارات والعودة إليها في أي وقت.','Sign in to save homes and revisit them whenever you like.'):t('سجّل الدخول لمراجعة رسائلك ومتابعة مواعيد المعاينة.','Sign in to review your messages and check the status of viewing requests.'))
          :saved?t('اضغط على القلب بجانب أي عقار لحفظه هنا.','Tap the heart on a home to save it here.'):t('أرسل استفساراً من صفحة العقار لتتابعه هنا.','Send an inquiry from a home’s details to track it here.')}</p>
        {guest&&<button className="button solid" onClick={signIn}>{t('تسجيل الدخول','Sign in')}</button>}
        <button className="browse-link" onClick={explore}>{t('استكشف العقارات','Explore homes')}<ArrowRight size={17}/></button>
      </div>
    </div>:<>
      <div className="home-query"><label><Search size={19}/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder={hint} aria-label={hint}/></label></div>
      <div className="home-purpose">{tabs.map(([key,label])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</button>)}</div>
      <div className={saved?'property-grid makan-card-grid':'inquiry-tiles'}>{results.length?results:<button className="browse-link" onClick={()=>{setFilter('all');setSearch('')}}>{t('لا نتائج. مسح الفلاتر','No matches. Clear filters')}</button>}</div>
    </>}
  </section>
}
