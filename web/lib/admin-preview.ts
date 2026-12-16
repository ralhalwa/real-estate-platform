import {demoListings,demoLeads,type Listing} from './model';

// Local-only review data. Dates are relative so all activity ranges can be exercised.
export function adminPreview(){
 const now=Date.now();
 const minutes=(n:number)=>new Date(now-n*60000).toISOString();
 const homes:Listing[]=demoListings.map((l,i)=>({...l,updated_at:undefined,
  image_urls:i===0?['/images/courtyard.jpg','/images/interior.jpg']:l.image_urls,
  district:['Al-Malki','Abu Rummaneh','Yaafour'][i],
  description:i===0?'A restored Damascene home built around a private stone courtyard. The main living room opens onto a shaded terrace, with four bedrooms upstairs.':l.description,title:['Courtyard house in Al-Malki','Bright apartment in Abu Rummaneh','Garden villa in Yaafour'][i],city:i===2?'Rif Dimashq':'Damascus',approval_status:'pending',created_at:minutes([5,24,60][i])}));
 const messages=['Could I arrange a viewing this Thursday afternoon?','Is the villa still available? I would like to see the garden.','Can you share the floor plan and parking details?'];
 const leads=demoLeads.map((l,i)=>({...l,message:messages[i],customer_name:['Lina Ali','Omar Khalil','Sara Nasser'][i],listing_id:['demo-2','demo-3','demo-1'][i],created_at:minutes([8,32,60][i])}));
 for(const [i,n] of [6,22,12,26,6,9,11,14].entries()){
  const stamp=(j:number)=>minutes(1440*(i<5?29-i*7-(j%(i===4?2:7)):31+(j+i)%24)+100);
  for(let j=0;j<n;j++)homes.push({...demoListings[j%3],updated_at:undefined,id:'preview-'+i+'-'+j,
   title:['Courtyard home in Midan','Furnished flat in Mezzeh','Garden villa in Yaafour'][j%3]+' · '+(i*30+j+1),
   city:j%3===2?'Rif Dimashq':'Damascus',
   approval_status:j===4?'draft':j===5?'rejected':j===6?'suspended':'approved',availability_status:j%13===0?'sold':j%5===0?'rented':'available',created_at:stamp(j)});
  for(let j=0;j<[16,31,21,37,12,21,23,27][i];j++)leads.push({...demoLeads[j%3],customer_name:['Rana Haddad','Yousef Ali','Nour Saleh','Hala Khalil','Tarek Omar','Maya Hamdan','Lina Musa'][(i+j)%7],
   status:['new','contacted','accepted','interested','scheduled_visit','closed','lost','rejected'][(i+j)%8],
   listing_id:leads[(i+j)%3].listing_id,
   message:['Could we arrange a viewing this weekend?','Are there any additional fees?','Can you share the floor plan?','Is there parking nearby?','When is the property available?','Can we schedule a call tomorrow?','Is the price negotiable?'][(2*i+j)%7],id:'inquiry-'+i+'-'+j,created_at:new Date(Date.parse(stamp(j))-j*60000).toISOString()});
 }
 return {homes,leads};
}
