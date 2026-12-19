import type {SupabaseClient} from '@supabase/supabase-js';
import type {Area} from './governorates';
import type {Listing,Person,Lead,Office,OfficeMember} from './model';
import {officeDirectory} from './office-directory.mjs';
import {createRequestCache} from './request-cache.mjs';
export type WorkspaceSnapshot={listings:Listing[];profile:Person|null;roles:string[];members:OfficeMember[];favorites:string[];leads:Lead[];people:Person[];offices:Office[];allRoles:{user_id:string;role:string}[];allMembers:OfficeMember[];locations:Area[]};
export const workspaceRequests=createRequestCache();
export async function fetchWorkspace(client:SupabaseClient,userId:string|null,customerOnly=false):Promise<WorkspaceSnapshot>{
 const snapshot:WorkspaceSnapshot={listings:[],profile:null,roles:[],members:[],favorites:[],leads:[],people:[],offices:[],allRoles:[],allMembers:[],locations:[]};
 const listingQuery=client.from('listings').select('*').order('created_at',{ascending:false});
 if(!userId){
  const [{data,error},loc]=await Promise.all([
   listingQuery.eq('approval_status','approved').eq('availability_status','available'),
   client.from('locations').select('*').eq('enabled',true).order('name')
  ]);
  if(loc.error)throw loc.error;
  if(error)throw error;
  return {...snapshot,locations:loc.data||[],listings:data||[]};
 }

 // These requests do not depend on one another: do not wait for listings first.
 const profileQuery=client.from('profiles').select('*').eq('id',userId).single();
 const rolesQuery=client.from('user_roles').select('*').eq('user_id',userId);
 const membersQuery=client.from('office_members').select('*').eq('user_id',userId);
 const favoritesQuery=client.from('favorites').select('listing_id').eq('user_id',userId);
 const leadQuery=client.from('leads').select('*').order('created_at',{ascending:false});
 if(customerOnly){
  listingQuery.eq('approval_status','approved');
  leadQuery.eq('customer_user_id',userId);
 }
 const [listings,p,r,m,f,l]=await Promise.all([listingQuery,profileQuery,rolesQuery,membersQuery,favoritesQuery,leadQuery]);
 for(const result of [listings,p,r,m,f,l])if(result.error)throw result.error;
 // Keep old test conversations in the database and out of the active workspace.
 const archived = new Set((listings.data||[]).filter(row=>row.showcase_archived).map(row=>row.id));
 Object.assign(snapshot,{listings:(listings.data||[]).filter(row=>!row.showcase_archived),profile:p.data,roles:r.data?.map(x=>x.role)||[],members:m.data||[],favorites:f.data?.map(x=>x.listing_id)||[],leads:(l.data||[]).filter(row=>!archived.has(row.listing_id))});
 if(!customerOnly&&(snapshot.roles.includes('admin')||snapshot.members.some(x=>x.office_role==='manager'&&x.membership_status==='active'))){
  const officeQuery=snapshot.roles.includes('admin')?client.from('offices').select('*'):client.from('offices').select('*').in('id',snapshot.members.filter(m=>m.office_role==='manager'&&m.membership_status==='active').map(m=>m.office_id));
  const [pp,oo,rr,mm,loc]=await Promise.all([client.from('profiles').select('*'),officeQuery,client.from('user_roles').select('*'),client.from('office_members').select('*'),client.from('locations').select('*').order('name')]);
  for(const result of [pp,oo,rr,mm,loc])if(result.error)throw result.error;
  const archivedOffices=new Set((oo.data||[]).filter(row=>row.showcase_archived).map(row=>row.id));
  const directory=officeDirectory({offices:(oo.data||[]).filter(row=>!row.showcase_archived),people:pp.data||[],members:(mm.data||[]).filter(row=>!archivedOffices.has(row.office_id)),userId,admin:snapshot.roles.includes('admin')});
  Object.assign(snapshot,{people:directory.people.filter((p:Person&{archived_at?:string|null})=>!p.archived_at),offices:directory.offices,allRoles:rr.data||[],allMembers:directory.members,locations:loc.data||[]});
 }
 else if(snapshot.members.length){
  const {data,error}=await client.from('offices').select('*').in('id',[...new Set(snapshot.members.map(m=>m.office_id))]);
  if(error)throw error;
  snapshot.offices=(data||[]).filter(row=>!row.showcase_archived);
 }
 if(!snapshot.locations.length){
  const {data,error}=await client.from('locations').select('*').eq('enabled',true).order('name');
  if(error)throw error;
  snapshot.locations=data||[];
 }
 return snapshot;
}
