'use client';
import {WorkspaceAction} from './WorkspaceAction';
import {OfficeImage} from './OfficeImage';
import {useState} from 'react';
import {ArrowLeft,Building2,CheckCircle2,ChevronRight,ImagePlus,Landmark,Link2,Pencil,Plus,Search,ShieldCheck,UserMinus,Users} from 'lucide-react';
import type {Office,OfficeMember,Person,Listing} from '@/lib/model';

type Props={directory:boolean;
 ar:boolean;offices:Office[];members:OfficeMember[];people:Person[];homes:Listing[];
 photos:Record<string,string>;busy:boolean;userId?:string;selected:string;select:(id:string)=>void;
 logo:(office:Office)=>void;create:()=>void;link:(office:string)=>void;verify:(office:Office)=>void;
 edit:(person:Person|null,office:string)=>void;remove:(person:Person,office:string)=>void;
};
export default function WorkspaceOffices(p:Props){
 const {offices,members,people,homes,ar,busy}=p,t=(a:string,b:string)=>ar?a:b;
 const [query,search]=useState(''),[tab,setTab]=useState('all'),[teamQuery,find]=useState(''),[role,filter]=useState('');
 const office=offices.find(o=>o.id===p.selected);
 const verified=(o:Office)=>o.verification_status==='verified';
 const names=new Map(people.map(u=>[u.id,u]));
 const directory=new Map(offices.map(o=>[o.id,o]));
 const counts=new Map<string,number>(),active=new Map<string,number>(),assigned=new Map<string,number>();
 for(const h of homes)if(h.office_id){
  counts.set(h.office_id,(counts.get(h.office_id)||0)+1);
  const key=h.office_id+'/'+h.agent_user_id;
  assigned.set(key,(assigned.get(key)||0)+1)
 }
 for(const m of members)if(m.membership_status==='active')active.set(m.office_id,(active.get(m.office_id)||0)+1);
 const team=members.filter(m=>directory.has(m.office_id)&&(!office||m.office_id===office.id));
 const roles:Record<string,string>={manager:t('مدير المكتب','Office manager'),agent:t('وكيل','Agent'),staff:t('موظف مكتب','Office staff')};
 const rows=team.filter(m=>(!role||role===m.office_role)&&[names.get(m.user_id)?.full_name,directory.get(m.office_id)?.name,names.get(m.user_id)?.phone].join(' ').toLowerCase().includes(teamQuery.trim().toLowerCase()));
 const list=offices.filter(o=>(tab==='all'||verified(o)===(tab==='verified'))&&o.name.toLowerCase().includes(query.trim().toLowerCase()));
 const badge=(o:Office)=><span className={'ap-tag '+(verified(o)?'approved':'pending')}>{verified(o)?t('موثّق','Verified'):t('غير موثّق','Unverified')}</span>;
 const state=(on:boolean)=><span className={'ap-tag '+(on?'approved':'suspended')}>{on?t('نشط','Active'):t('موقوف','Suspended')}</span>;
 function select(id:string){find('');filter('');p.select(id);window.scrollTo({top:0,behavior:'instant'})}
 const officeId=office?.id||(offices.length===1?offices[0].id:'');
 const properties=t('العقارات','Properties'),membersTitle=t('أعضاء الفريق','Team members'),title=t('المكاتب','Offices');
 const officeSearch=t('ابحث باسم المكتب','Search offices'),personSearch=t('ابحث عن عضو','Search team members');
 const add=t('إضافة عضو','Add member'),link=t('ربط حساب مسجل','Add existing account');
 const checked=offices.filter(verified).length;
 return <div className="pd of">
 {office?<><button className="pd-back" onClick={()=>select('')}><ArrowLeft size={16}/>{t('العودة إلى المكاتب','Back to offices')}</button>
 <div className="pd-heading"><div className="of-identity"><OfficeImage key={office.id} office={office}/><div><div className="pd-name"><h1 dir="auto">{office.name}</h1>{badge(office)}</div><p><Landmark size={16}/>{t('تفاصيل المكتب','Office details')}</p></div></div>
 {p.directory&&<div className="of-office-actions">
 <button type="button" className="pd-button" disabled={busy} onClick={()=>p.logo(office)}><ImagePlus size={17}/>{office.image_path||office.previewImage?t('تغيير الشعار','Change logo'):t('إضافة شعار','Add logo')}</button>
 <button className="pd-button" disabled={busy} onClick={()=>p.verify(office)}><ShieldCheck size={17}/>{verified(office)?t('إلغاء التوثيق','Remove verification'):t('توثيق المكتب','Verify office')}</button></div>}</div>
 <div className="of-stats">
 <div><Users/><span>{t('الأعضاء النشطون','Active members')}<strong>{active.get(office.id)||0}</strong></span></div>
 <div><Building2/><span>{properties}<strong>{counts.get(office.id)||0}</strong></span></div>
 <div><CheckCircle2/><span>{t('حالة المكتب','Office status')}<strong>{state(office.account_status==='active')}</strong></span></div>
 </div></>:<>
 <div className="ao-heading"><div><h1>{title}</h1><p>{offices.length}{t(' مكاتب',' offices')} · {checked}{t(' موثّق',' verified')} · {new Set(team.map(m=>m.user_id)).size}{t(' أعضاء',' team members')}</p></div>
 {p.directory&&<WorkspaceAction onClick={p.create}>{t('إضافة مكتب','New office')}</WorkspaceAction>}</div>
 <div className="ap"><div className="ap-bar"><div className="ap-tabs">
 {[[t('الكل','All'),'all',offices.length],[t('موثّق','Verified'),'verified',checked],[t('غير موثّق','Unverified'),'pending',offices.length-checked]].map(([text,id,n])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(String(id))}>{text}<b>{n}</b></button>)}</div>
 <label className="of-search"><Search size={16}/><input aria-label={officeSearch} type="search" placeholder={officeSearch} value={query} onChange={e=>search(e.target.value)}/></label></div>
 <div className="of-row of-head"><span>{t('المكتب','Office')}</span><span>{t('التوثيق','Verification')}</span><span>{t('أعضاء نشطون','Active members')}</span><span>{properties}</span><span>{t('حالة المكتب','Office status')}</span></div>
 {list.map(o=><button className="of-row" key={o.id} onClick={()=>select(o.id)}>
 <span className="of-person"><OfficeImage office={o}/><strong dir="auto">{o.name}</strong></span>
 {badge(o)}<span>{active.get(o.id)||0}<small>{t('أعضاء نشطون','Active members')}</small></span>
 <span>{counts.get(o.id)||0}<small>{properties}</small></span>{state(o.account_status==='active')}<ChevronRight size={17}/></button>)}
 {!list.length&&<div className="ap-empty"><Building2/>{t('لا توجد مكاتب','No offices found')}</div>}</div></>}
 <div className="ap of-team">
 <div className="of-actions"><h2>{membersTitle}<small>{team.length}</small></h2>
 {p.directory&&<button className="pd-button" disabled={!offices.length||busy} onClick={()=>p.link(officeId)}><Link2 size={16}/>{link}</button>}
 <button className="pd-button pd-primary" disabled={!offices.length||busy} onClick={()=>p.edit(null,officeId)}><Plus size={16}/>{add}</button></div>
 <div className="ap-tools"><label><Search size={16}/><input type="search" aria-label={personSearch} placeholder={personSearch} value={teamQuery} onChange={e=>find(e.target.value)}/></label>
 <select aria-label={t('الدور','Position')} value={role} onChange={e=>filter(e.target.value)}><option value="">{t('كل الأدوار','All positions')}</option>{Object.entries(roles).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></div>
 <div className="of-row of-head"><span>{t('العضو','Member')}</span><span>{t('المكتب','Office')}</span><span>{t('الوظيفة','Position')}</span><span>{properties}</span><span>{t('العضوية','Membership')}</span><span>{t('إجراءات','Actions')}</span></div>
 {rows.map(m=>{
 const person=names.get(m.user_id),name=person?.full_name||t('عضو مسجل','Registered member'),photo=p.photos[m.user_id],on=m.membership_status==='active';
 return <div className="of-row" key={m.office_id+'/'+m.user_id}>
 <span className="of-person"><span className="ao-avatar" data-position={m.office_role}>{photo?<img src={photo} alt=""/>:name.split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span><span><strong dir="auto">{name}</strong>{person?.phone&&<small dir="ltr">{person.phone}</small>}</span></span>
 <button className="of-office" onClick={()=>select(m.office_id)}>{directory.get(m.office_id)?.name}</button>
 <span>{roles[m.office_role]||m.office_role}</span><span>{assigned.get(m.office_id+'/'+m.user_id)||0}<small>{properties}</small></span>{state(on)}
 <span className="of-icons">{(p.directory||m.office_role!=='manager')&&<><button disabled={!person||busy} aria-label={t('تعديل العضو ','Edit member ')+name} onClick={()=>person&&p.edit(person,m.office_id)}><Pencil size={16}/></button>
 <button disabled={!person||busy||!on||p.userId===m.user_id} aria-label={t('إزالة العضو ','Remove member ')+name} onClick={()=>person&&p.remove(person,m.office_id)}><UserMinus size={17}/></button></>}</span></div>
 })}
 {!rows.length&&<div className="ap-empty"><Users/>{t('لا يوجد أعضاء','No team members found')}</div>}
 </div></div>
}
