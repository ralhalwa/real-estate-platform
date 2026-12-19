'use client';
import {useLocationNames} from './LocationNames';
import {AddPropertyAction} from './WorkspaceAction';
import {useEffect,useState,useRef} from 'react';
import {LayoutDashboard,Building2,ClipboardCheck,Inbox,Users,Landmark,MapPin,Settings,LogOut,Search,Bell,ChevronDown,ChevronRight,ArrowUpRight,CalendarDays,ArrowRight,Globe,PanelLeft,MessageSquare,Clock3,RefreshCw,X} from 'lucide-react';
import type {Lead,Listing,Person,Office} from '@/lib/model';

type Destination='listings'|'people'|'offices'|'locations'|'leads'|'settings'|'pending'|'overview';
type Access={listings:boolean;directory:boolean;teams:boolean;review:boolean};
type Props={inquiryHomes:Listing[];access:Access;roleLabel:string;scope?:React.ReactNode;active:string;collapsed:boolean;toggleSidebar:()=>void;children?:React.ReactNode;image:(s:string)=>string;ar:boolean;demo:boolean;name:string;photo?:string|null;homes:Listing[];people:Person[];offices:Office[];leads:Lead[];
 navigate:(d:Destination,match?:string)=>void;open:(l:Listing)=>void;inquiry:(l:Lead)=>void;add?:()=>void;language:()=>void;exit:()=>void;home:()=>void;reload:()=>void;loading:boolean;error:string};
const day=86400000;
const initials=(s:string)=>s.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const newest=<T extends {created_at:string}>(rows:T[])=>[...rows].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
const tones=['#102542','#c5984c','#86aaa0','#d9d3c9','#8796aa'];
function path(values:number[],max:number){
 const step=600/(values.length-1);
 return values.map((v,i)=>{
  const x=i*step,y=156-v*156/max,mid=x-step/2;
  return i?'C'+mid+' '+(156-values[i-1]*156/max)+' '+mid+' '+y+' '+x+' '+y:'M0 '+y;
 }).join(' ');
}
const sidebarLinks=(access:Access,t:(a:string,b:string)=>string)=>[
  ['overview',LayoutDashboard,t('نظرة عامة','Overview')],['listings',Building2,t('العقارات','Properties')],['pending',ClipboardCheck,access.review?t('طلبات المراجعة','Review queue'):t('بانتظار المراجعة','Pending review')],['leads',Inbox,t('الاستفسارات','Inquiries')],
  ['offices',Landmark,t('المكاتب','Offices')],['people',Users,t('المستخدمون','Users')],['locations',MapPin,t('المناطق','Locations')]
 ] as const;

export function WorkspaceSidebar(p:Pick<Props,'access'|'ar'|'demo'|'home'|'exit'|'navigate'>&{active:string;pending:number;newInquiries:number}){
 const {demo,navigate}=p;
 const t=(a:string,b:string)=>p.ar?a:b;
 const links=sidebarLinks(p.access,t);
 const count=p.newInquiries.toLocaleString(p.ar?'ar':'en');
 const inboxHint=t('استفسارات جديدة','New inquiries')+' ('+count+')';
 return  <aside>
 <button className="ao-brand" onClick={p.home}><img src="/makan-logo.svg" alt="MAKAN"/></button>
 <nav>{links.filter(([d])=>d==='listings'||d==='pending'?p.access.listings:d==='offices'?p.access.teams:d==='people'||d==='locations'?p.access.directory:true).map(([d,Icon,label],i)=><div key={d}>
 {(i===0||i===4)&&<h3>{i?t('الإدارة','Management'):t('مساحة العمل','Workspace')}</h3>}
 <button aria-label={d==='leads'&&p.newInquiries?label+' — '+inboxHint:label}
  title={d==='leads'&&p.newInquiries?inboxHint:label} aria-current={d===p.active?'page':undefined} onClick={()=>{navigate(d)}}><Icon/><span>{label}</span>{d==='leads'&&p.newInquiries>0&&<b className="ao-nav-count">{p.newInquiries>99?'99+':count}</b>}
 {d==='pending'&&<b className="ao-nav-count">{p.pending.toLocaleString(p.ar?'ar':'en')}</b>}</button></div>)}</nav>
 <footer><button aria-current={p.active==='settings'?'page':undefined} onClick={()=>navigate('settings')} aria-label={t('الإعدادات','Settings')}><Settings/><span>{t('الإعدادات','Settings')}</span></button>
 <button onClick={p.exit} aria-label={demo?t('إنهاء المعاينة','Exit preview'):t('خروج','Sign out')}><LogOut/><span>{demo?t('إنهاء المعاينة','Exit preview'):t('تسجيل الخروج','Sign out')}</span></button></footer>
 </aside>
}
export default function WorkspaceDashboard(p:Props){
 const names=useLocationNames();
 const {ar,demo,homes,people,offices,leads}=p;
 const t=(a:string,b:string)=>ar?a:b;
 const [drawer,showDrawer]=useState(false),[query,search]=useState(''),[popup,pop]=useState('');
 const [days,range]=useState(30),[bucket,interval]=useState(7),[hover,inspect]=useState<number|null>(null);
 const header=useRef<HTMLElement>(null);
 const menuButton=useRef<HTMLButtonElement>(null);
 const drawerClose=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(drawer)drawerClose.current?.focus();
 },[drawer]);
 function closeDrawer(){
  showDrawer(false);
  requestAnimationFrame(()=>menuButton.current?.focus({preventScroll:true}))
 }
 function dismiss(){pop('');showDrawer(false);search('')}
 function navigate(d:Destination,match?:string){dismiss();p.navigate(d,match)}
 function chooseResult(result?:{go:()=>void}){if(result){dismiss();result.go()}}
 useEffect(()=>{
  const media=window.matchMedia('(max-width: 980px)');
  const resize=()=>showDrawer(false);
  media.addEventListener('change',resize);
  return ()=>media.removeEventListener('change',resize);
 },[]);
 useEffect(()=>{
  function close(e:PointerEvent){if(!header.current?.contains(e.target as Node))pop('')}
  function esc(e:KeyboardEvent){if(e.key==='Escape'){pop('');if(drawerClose.current)closeDrawer()}}
  document.addEventListener('pointerdown',close);document.addEventListener('keydown',esc);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',esc)};
 },[]);
 const lang=ar?'ar':'en',num=(n:number)=>n.toLocaleString(lang);
 const now=Date.now();
 const end=calendar(now)+day,start=end-days*day;
 const date=(v:number)=>new Date(v).toLocaleDateString(lang,{timeZone:'UTC',month:'short',day:'numeric'});
 function age(s:string){
  const mins=Math.max(0,Math.floor((now-Date.parse(s))/60000));
  return mins<1?t('الآن','Now'):new Intl.RelativeTimeFormat(lang,{style:'narrow'}).format(-Math.floor(mins/(mins<60?1:mins<1440?60:1440)),mins<60?'minute':mins<1440?'hour':'day');
 }
 const newInquiries=leads.filter(l=>l.status==='new').length;
 const queue=newest(homes.filter(h=>h.approval_status==='pending')),recent=newest(leads);
 const links=sidebarLinks(p.access,t);
 const labels=Object.fromEntries(links.map(([key,,label])=>[key,label]));
 const activity=p.access.review?queue:newest(homes);
 const publication:Record<string,string>={approved:t('معتمد','Approved'),pending:t('قيد المراجعة','Pending'),rejected:t('مرفوض','Rejected'),suspended:t('موقوف','Suspended'),draft:t('مسودة','Draft')};
 const metrics:readonly Metric[]=[
  ['listings',Building2,t('إجمالي العقارات','Total properties'),homes],
  ['pending',ClipboardCheck,t('بانتظار المراجعة','Pending review'),queue],
  ['leads',MessageSquare,t('الاستفسارات','Inquiries'),leads],
  p.access.directory ? ['people',Users,t('المستخدمون المسجلون','Registered users'),people]
   : ['listings',ClipboardCheck,t('عقارات معتمدة','Approved properties'),homes.filter(h=>h.approval_status==='approved'),'approved']
 ] as const;
 const statusNames=[t('متاح','Available'),t('مؤجر','Rented'),t('مباع','Sold'),t('قيد المراجعة','Pending'),t('أخرى','Other')];
 const counts=[0,0,0,0,0];
 for(const h of homes){
  const i=h.approval_status==='pending'?3:h.approval_status==='approved'?['available','rented','sold'].indexOf(h.availability_status):-1;
  counts[i<0?4:i]++;
 }
 let pos=0;
 const segments=counts.flatMap((n,i)=>{if(!n)return [];const a=pos;pos+=360*n/homes.length;return [tones[i]+' '+a+'deg '+pos+'deg']});
 const count=Math.ceil(days/bucket);
 function series(rows:{created_at:string}[]){
  const bins=Array<number>(count).fill(0);
  for(const r of rows){const i=Math.floor((calendar(Date.parse(r.created_at))-start)/(day*bucket));if(i>=0&&i<count)bins[i]++}
  return bins;
 }
 const plots=[series(homes),series(leads)],max=Math.max(4,Math.ceil(Math.max(...plots.flat())/4)*4);
 const legend=[t('عقارات جديدة','New listings'),t('الاستفسارات','Inquiries')];
 const q=query.trim().toLowerCase();
 const results=q?[
 ...(!p.access.listings?leads:[]).filter(l=>[l.customer_name,l.message].join(' ').toLowerCase().includes(q)).slice(0,5).map(l=>({title:l.customer_name,kind:labels.leads,go:()=>p.inquiry(l)})),
 ...homes.filter(h=>(h.title+' '+names.englishName(h.city)+' '+h.city+' '+h.district).toLowerCase().includes(q)).slice(0,4).map(h=>({title:h.title,kind:labels.listings,go:()=>p.open(h)})),
 ...(p.access.directory?people:[]).filter(u=>(u.full_name+' '+u.phone).toLowerCase().includes(q)).slice(0,3).map(u=>({title:u.full_name||u.phone,kind:labels.people,go:()=>navigate('people',u.full_name||u.phone)})),
 ...(p.access.directory?offices:[]).filter(o=>o.name.toLowerCase().includes(q)).slice(0,3).map(o=>({title:o.name,kind:labels.offices,go:()=>navigate('offices',o.id)}))
 ]:[];
 const title=!p.access.listings?t('ابحث في الاستفسارات','Search inquiries'):!p.access.directory?t('ابحث عن عقار','Search properties'):t('ابحث عن عقار أو مستخدم أو مكتب…','Search properties, users, offices…');
 const viewAll=(d:Destination)=><button className="ao-all" onClick={()=>navigate(d)}>{t('عرض الكل','View all')}<ArrowRight size={16}/></button>;
 const switchMenu=(s:string)=>pop(popup===s?'':s);
 return <div className={'ao'+(p.collapsed?' compact':'')+(drawer?' expanded':'')}>
 {drawer&&<button ref={drawerClose} className="ao-mask" aria-label={t('إغلاق','Close')} onClick={closeDrawer}/>}
 <WorkspaceSidebar access={p.access} ar={ar} demo={demo} active={p.active} pending={queue.length} newInquiries={newInquiries}
 home={p.home} exit={()=>{dismiss();p.exit()}} navigate={navigate}/>
 <div className="ao-main" inert={drawer}>
 <header ref={header} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))pop('')}}>
 <button ref={menuButton} aria-label={t('القائمة','Menu')} onClick={()=>{pop('');if(window.matchMedia('(max-width: 980px)').matches)showDrawer(true);else p.toggleSidebar()}}><PanelLeft/></button>
 <div className="ao-search"><Search/><input type="search" aria-label={title} placeholder={t('بحث','Search')} value={query} onFocus={()=>pop('search')} onChange={e=>{search(e.target.value);pop('search')}} onKeyDown={e=>{if(e.key==='Enter')chooseResult(results[0])}}/>
 {popup==='search'&&q&&<div className="ao-pop">{results.length?results.map((r,i)=><button key={i} onClick={()=>chooseResult(r)}><bdi>{r.title}</bdi><small>{r.kind}</small></button>):t('لا توجد نتائج','No results')}</div>}</div>
 <button onClick={()=>{pop('');p.language()}}><Globe/>{ar?'EN':'عربي'}</button>
 <div className="ao-menu"><button aria-label={t('التنبيهات','Updates')} aria-expanded={popup==='updates'} onClick={()=>switchMenu('updates')}><Bell/>{(queue.length>0||newInquiries>0)&&<i/>}</button>
 {popup==='updates'&&<div className="ao-pop">{p.access.listings&&<button onClick={()=>navigate('pending')}>{labels.pending} <b>{queue.length}</b></button>}<button onClick={()=>navigate('leads')}>{t('استفسارات جديدة','New inquiries')} <b>{newInquiries.toLocaleString(ar?'ar':'en')}</b></button></div>}</div>
 <div className="ao-menu ao-user"><button onClick={()=>switchMenu('profile')} aria-expanded={popup==='profile'}>
 <span className="ao-avatar">{p.photo?<img src={p.photo} alt=""/>:initials(p.name)}</span><span className="ao-person"><strong>{p.name}</strong><small>{p.roleLabel}</small></span><ChevronDown size={16}/></button>
 {popup==='profile'&&<div className="ao-pop"><button onClick={()=>navigate('settings')}><Settings/>{t('حسابي','My account')}</button><button disabled={p.loading} onClick={()=>{pop('');p.reload()}}><RefreshCw/>{t('تحديث','Refresh')}</button><button onClick={p.home}>{t('زيارة الموقع','Visit website')}</button><button onClick={()=>{pop('');p.exit()}}><LogOut/>{demo?t('إنهاء المعاينة','Exit preview'):t('تسجيل الخروج','Sign out')}</button></div>}</div>
 </header>
 <div className="ao-content">
 {p.error&&!demo&&<button role="alert" onClick={p.reload}>{t('تعذر التحديث. أعد المحاولة','Could not refresh. Try again')}</button>}
 {p.scope}
 {p.children||<><div className="ao-heading"><div><h1>{t('أهلاً بعودتك، ','Welcome back, ')}{p.name.split(' ')[0]}</h1><p>{!p.access.listings?t('تابع الاستفسارات المسندة إليك.','Track your assigned inquiries.'):!p.access.directory?t('تابع عقاراتك وآخر الاستفسارات.','Track your properties and latest inquiries.'):t('إليك أحدث المستجدات على منصة مكان اليوم.','Here’s what’s happening across MAKAN today.')}</p></div>
 <label className="ao-period"><CalendarDays size={17}/><bdi>{date(start)} – {date(end-1)}, {new Date().getFullYear()}</bdi><ChevronDown size={14}/>
 <select aria-label={t('فترة النشاط','Activity range')} value={days} onChange={e=>{range(+e.target.value);inspect(null)}}>{[14,30,90].map(n=><option key={n} value={n}>{t('آخر '+n+' يوماً','Last '+n+' days')}</option>)}</select></label>
 {p.add&&<AddPropertyAction ar={ar} onClick={p.add}/>}</div>
 <DashboardMetrics metrics={p.access.listings?metrics:metrics.filter(([dest])=>dest==='leads')} start={start} days={days} navigate={navigate} ar={ar}/>
 <div className="ao-grid">
 {p.access.listings&&<>
 <section><div className="ao-head"><h2>{t('نشاط العقارات','Property activity')}</h2><label className="ao-period">{bucket===7?t('أسبوعي','Weekly'):t('يومي','Daily')}<ChevronDown size={14}/><select aria-label={t('التجميع','Group activity')} value={bucket} onChange={e=>{interval(+e.target.value);inspect(null)}}><option value="7">{t('أسبوعي','Weekly')}</option><option value="1">{t('يومي','Daily')}</option></select></label></div>
 <div className="ao-legend">{legend.map((v,i)=><span key={v}><i style={{background:tones[i]}}/>{v}</span>)}</div>
 <div className="ao-chart" onMouseLeave={()=>inspect(null)} onKeyDown={e=>{if(e.key==="Escape")inspect(null)}}>
 {[0,1,2,3,4].map(i=><div className="ao-tick" style={{top:i*25+'%'}} key={i}><span>{num(max-i*max/4)}</span></div>)}
 <svg viewBox="0 0 600 156" preserveAspectRatio="none" aria-hidden="true">{plots.map((values,i)=>{
 const d=path(values,max);
 return <g key={i}><defs><linearGradient id={'ao-fill'+i} x1="0" x2="0" y1="0" y2="1"><stop stopColor={tones[i]} stopOpacity=".15"/><stop offset="1" stopColor={tones[i]} stopOpacity="0"/></linearGradient></defs>
 <path d={d+' L600 156 H0 Z'} fill={'url(#ao-fill'+i+')'}/><path d={d} stroke={tones[i]} fill="none" style={{strokeWidth:3}} vectorEffect="non-scaling-stroke"/></g>
 })}</svg>
 {plots[0].map((_,i)=><button key={i} aria-label={date(start+i*bucket*day)+' '+legend[0]+': '+plots[0][i]+', '+legend[1]+': '+plots[1][i]} onMouseEnter={()=>inspect(i)} onFocus={()=>inspect(i)} onBlur={()=>inspect(null)} onClick={()=>inspect(i)} style={{insetInlineStart:i*100/count+'%',width:100/count+'%'}}/>)}
 {hover!==null&&<div className="ao-tip" style={{insetInlineStart:Math.min(65,hover*100/count)+'%'}}>{date(start+hover*bucket*day)} – {date(Math.min(end,start+(hover+1)*bucket*day)-1)}<br/>{legend[0]} · {plots[0][hover]}<br/>{legend[1]} · {plots[1][hover]}</div>}
 <div className="ao-dates">{Array.from({length:Math.min(5,count)},(_,i)=><span key={i}>{date(start+Math.round(i*(count-1)/(Math.min(5,count)-1))*bucket*day)}</span>)}</div>
 </div></section>
 <section><h2>{t('حالة العقارات','Property status')}</h2><p>{t('جميع العقارات','All properties')}</p>
 <div className="ao-breakdown"><div className="ao-ring" style={{background:segments.length?'conic-gradient('+segments.join(',')+')':'#eee'}}><div><strong>{num(homes.length)}</strong>{t('الإجمالي','Total')}</div></div>
 <div>{statusNames.map((s,i)=>i===4&&!counts[i]?null:<div key={s}><i style={{background:tones[i]}}/>{s}<b>{num(counts[i])}</b></div>)}</div></div></section>
 <section><div className="ao-head"><h2>{p.access.review?labels.pending:t('أحدث العقارات','Recent properties')}</h2>{viewAll(p.access.review?'pending':'listings')}</div>
 {activity.slice(0,3).map(h=><button key={h.id} className="ao-row" onClick={()=>p.open(h)}>
 {h.image_urls[0]?<img src={p.image(h.image_urls[0])} alt=""/>:<Building2/>}
 <span><strong dir="auto">{h.title}</strong><small>{names.label(h.city)} · {h.purpose==='sale'?t('للبيع','For sale'):t('للإيجار','For rent')}</small></span>
 <span className="ao-owner"><strong><bdi>{offices.find(o=>o.id===h.office_id)?.name||people.find(u=>u.id===h.agent_user_id)?.full_name||t('مستقل','Independent')}</bdi></strong><small>{age(h.created_at)}</small></span>
 <b>{publication[h.approval_status]}</b><ChevronRight size={18}/></button>)}
 {!activity.length&&<p>{!p.access.review?t('لا توجد عقارات بعد','No properties yet'):t('لا توجد طلبات معلقة','You’re all caught up')}</p>}</section>
 </>}
 <section><div className="ao-head"><h2>{t('أحدث الاستفسارات','Recent inquiries')}</h2>{viewAll('leads')}</div>
 {recent.slice(0,3).map((l,i)=><button className="ao-row" key={l.id} onClick={()=>p.inquiry(l)}><span className={'ao-avatar av'+i}>{initials(l.customer_name)}</span><span><strong dir="auto">{l.customer_name}</strong><small dir="auto">{p.inquiryHomes.find(h=>h.id===l.listing_id)?.title}</small></span><time>{age(l.created_at)}</time></button>)}
 {!recent.length&&<p>{t('لا توجد استفسارات','No inquiries yet')}</p>}</section>
 </div></>}</div></div></div>
}

 // Count local calendar days, even when clocks change during the period.
 const calendar=(stamp:number)=>{const d=new Date(stamp);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())};

type Metric=readonly [Destination,typeof Building2,string,readonly {created_at:string}[],string?];
function DashboardMetrics({metrics,start,days,navigate,ar}:{
 metrics:readonly Metric[];start:number;days:number;navigate:Props['navigate'];ar:boolean;
}){
 const t=(a:string,b:string)=>ar?a:b;
 const num=(n:number)=>n.toLocaleString(ar?'ar':'en');
 return  <div className="ao-stats">{metrics.map(([d,Icon,label,rows,filter])=>{
 const delta=rows.filter(l=>calendar(Date.parse(l.created_at))>=start).length;
 const prev=rows.filter(l=>calendar(Date.parse(l.created_at))<start&&calendar(Date.parse(l.created_at))>=start-days*day).length;
 const growth=prev?Math.round((delta-prev)*1000/prev)/10:null;
 return <button key={label} onClick={()=>navigate(d,filter)}><span><i><Icon/></i>{label}<ArrowUpRight size={17}/></span>
 <strong>{num(rows.length)}</strong><b data-negative={d!=='pending'&&growth!==null&&growth<0} title={d==='pending'||growth===null?t('جديد خلال الفترة المحددة','New during this period'):t('التغيّر مقارنة بالفترة السابقة','New records vs. previous period')}>{d==='pending'?<><Clock3 size={14}/>{num(delta)} {t('جديد','new')}</>:growth===null?<>+{num(delta)}</>:<bdi>{growth>0?'↗ ':growth<0?'↘ ':''}{num(Math.abs(growth))}%</bdi>}</b></button>
 })}</div>
}
