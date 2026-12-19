import {sampleHomes} from './sample-homes';
export type Language = 'ar' | 'en';
export type Furnishing = 'furnished' | 'partly_furnished' | 'unfurnished';
export type Listing = {id:string;title:string;description:string;city:string;district:string;purpose:'rent'|'sale';property_type:string;price:number;currency:string;rent_period:string|null;bedrooms:number;bathrooms:number;area_sqm:number;approval_status:'draft'|'pending'|'approved'|'rejected'|'suspended';availability_status:'available'|'sold'|'rented'|'unavailable';agent_user_id:string;office_id:string|null;image_urls:string[];created_at:string;updated_at?:string;published_at?:string|null;furnishing?:Furnishing|null;available_from?:string|null};
export type Lead = {demo_reply?:{agent:string;message:string;created_at:string}|null;id:string;listing_id:string;customer_user_id:string;assigned_agent_user_id:string;customer_name:string;customer_phone:string;message:string;status:string;created_at:string};
export type Person = {id:string;full_name:string;phone:string;account_status:string;created_at:string;archived_at?:string|null;avatar_path?:string|null};
export type Office = {image_path?:string|null;previewImage?:string;id:string;name:string;verification_status:string;account_status:string};
export type OfficeMember={office_id:string;user_id:string;office_role:string;membership_status:string};
export type Review={id:string;listing_id:string;reviewer_user_id:string;decision:string;reason:string;created_at:string};
export const cities=['دمشق','ريف دمشق','حلب','حمص','حماة','اللاذقية','طرطوس','درعا','السويداء','القنيطرة','إدلب','دير الزور','الرقة','الحسكة'];
export const demoListings=sampleHomes(Date.now());
export const demoLeads:Lead[]=[
 {id:'demo-lead',listing_id:'demo-2',customer_user_id:'demo-customer',assigned_agent_user_id:'demo-agent',customer_name:'Noor Ali',customer_phone:'',message:'Would it be possible to see the terrace on Thursday afternoon?',status:'accepted',created_at:new Date(Date.now()-300000).toISOString()},
 {id:'demo-sent-lead',listing_id:'demo-3',customer_user_id:'demo-agent',assigned_agent_user_id:'demo-agent-2',customer_name:'Sara Ahmad',customer_phone:'',message:'Is the pool heated, and is there covered parking for two cars?',status:'contacted',created_at:new Date(Date.now()-3600000).toISOString()},
 {id:'demo-staff-lead',listing_id:'demo-1',customer_user_id:'demo-customer',assigned_agent_user_id:'demo-staff',customer_name:'Noor Ali',customer_phone:'',message:'Could we visit the courtyard house on Saturday morning?',status:'scheduled_visit',created_at:new Date(Date.now()-86400000).toISOString()}
];
export function canManage(roles:string[],members:OfficeMember[]){return roles.some(r=>r==='admin'||r==='agent')||members.some(m=>['manager','staff'].includes(m.office_role)&&m.membership_status==='active');}
export function isSchemaMissing(error:{code?:string}|null){return !!error&&['PGRST205','42P01','PGRST202'].includes(error.code||'');}
