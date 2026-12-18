import test from 'node:test';
import assert from 'node:assert/strict';
import {signInDestination} from '../lib/sign-in-destination.mjs';

test('website workspace users always start on Home after signing in',()=>{
 for(const viewingProperty of [false,true]){
  assert.equal(signInDestination(true,false,viewingProperty),'home');
 }
});
test('customer and mobile sign-in preserve property links and normal navigation',()=>{
 for(const [workspace,mobile] of [[false,false],[false,true],[true,true]]){
  assert.equal(signInDestination(workspace,mobile,true),null);
  assert.equal(signInDestination(workspace,mobile,false),'dashboard');
 }
});
