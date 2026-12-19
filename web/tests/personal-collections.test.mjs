import test from 'node:test';
import assert from 'node:assert/strict';
import {personalCollections,togglePreviewFavorite} from '../lib/personal-collections.mjs';

const accounts = ['demo-agent','demo-manager','demo-staff','demo-admin','demo-customer'];
const homes = accounts.map(id=>({id,approval_status:'approved'}));
const leads = accounts.map((customer_user_id,i)=>({
 customer_user_id,assigned_agent_user_id:accounts[(i+1)%accounts.length],
}));
const favorites = accounts.reduce((state,id)=>togglePreviewFavorite(state,id,id),{});
for(const [index,id] of accounts.entries()){
 test(id+' sees only personal saves and outgoing inquiries',()=>{
  const collections=personalCollections(id,homes,favorites[id],leads);
  assert.deepEqual(collections.savedProperties,[homes[index]]);
  assert.deepEqual(collections.sentInquiries,[leads[index]]);
 });
}
test('removing a preview favorite leaves another account’s copy intact',()=>{
 const both=togglePreviewFavorite(favorites,'demo-manager','demo-agent');
 const next=togglePreviewFavorite(both,'demo-agent','demo-agent');
 assert.deepEqual(next['demo-manager'],['demo-manager','demo-agent']);
 assert.deepEqual(next['demo-agent'],[]);
});
test('signed-out viewers have no personal records',()=>{
 assert.deepEqual(personalCollections(null,homes,accounts,leads),{savedProperties:[],sentInquiries:[]});
});

test('a demo response clears awaiting reply only in the sender view',()=>{
 const lead={customer_user_id:'customer',status:'new',demo_reply:{agent:'Agent'}};
 assert.equal(personalCollections('customer',[],[],[lead]).sentInquiries[0].status,'contacted');
 assert.equal(lead.status,'new');
 assert.deepEqual(personalCollections('other',[],[],[lead]).sentInquiries,[]);
});
