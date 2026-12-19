import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listingChoices,areaKey,locationNames,validNames} from '../lib/governorates.ts';
test('disabled locations are excluded from new listings and retained on existing listings',()=>{
 const areas=[{name:'دمشق',enabled:false},{name:'حلب',enabled:true}];
 assert.deepEqual(listingChoices(areas),['حلب']);
 assert.deepEqual(listingChoices(areas,'دمشق'),['دمشق','حلب']);
 assert.deepEqual(listingChoices([]),[]);
});
test('both language variants match the same governorate',()=>{
 assert.equal(areaKey('ريف دمشق'),areaKey(' rif  DIMASHQ '));
});

test('language changes only the displayed name, including for new governorates',()=>{
 const rows=[{name:'مثال',name_en:'Example',enabled:true},{name:'دمشق',name_en:'Dimashq',enabled:false}];
 const ar=locationNames(rows,'ar'),en=locationNames(rows,'en');
 assert.deepEqual(ar.choices,en.choices);
 assert.equal(ar.label(en.choices[0]),'مثال');
 assert.equal(en.label(ar.choices[0]),'Example');
 assert.equal(en.label('دمشق'),'Dimashq');
 assert.equal(locationNames([],'en').label('دمشق'),'Damascus');
});
test('both scripts are required',()=>{
 assert.ok(validNames('السويداء','As-Suwayda'));
 for(const pair of [['','Damascus'],['دمشق',''],['Damascus','Damascus'],['دمشق','دمشق'],['دمشق','123']])assert.equal(validNames(...pair),false);
});
