import {demoLeads,type Lead} from './model';
import {sampleHomes} from './sample-homes';

export function adminPreview(){
 const now=Date.now();
 const homes=sampleHomes(now);
 for(const home of homes.slice(-2)){
  home.approval_status='pending';
  home.published_at=null;
  home.created_at=new Date(now-(home.id==='demo-8'?30:90)*60000).toISOString();
 }
 const messages=[
  'Can the terrace be used for outdoor dining in winter?',
  'Which rooms have the original arched windows?',
  'Is the road to the cottage accessible throughout winter?',
  'Could you send the dimensions of the study?'
 ];
 const leads:Lead[]=[...demoLeads,...messages.map((message,i)=>{
  const home=homes[i+3];
  return {...demoLeads[0],id:'preview-inquiry-'+home.id,listing_id:home.id,
   assigned_agent_user_id:home.agent_user_id,message,
   status:['new','interested','contacted','closed'][i],
   created_at:new Date(now-(i+1)*2*86400000).toISOString()};
 })];
 return {homes,leads};
}
