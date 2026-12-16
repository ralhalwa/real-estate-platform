import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listingChoices,areaKey} from '../lib/governorates.ts';
test('disabled locations are excluded from new listings and retained on existing listings',()=>{
 const areas=[{name:'دمشق',enabled:false},{name:'حلب',enabled:true}];
 assert.deepEqual(listingChoices(areas),['حلب']);
 assert.deepEqual(listingChoices(areas,'دمشق'),['دمشق','حلب']);
 assert.deepEqual(listingChoices([]),[]);
});
test('both language variants match the same governorate',()=>{
 assert.equal(areaKey('ريف دمشق'),areaKey(' rif  DIMASHQ '));
});
