import sharp from 'sharp';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sampleHomes} from '../lib/sample-homes.ts';

test('sample catalogue has distinct, complete property galleries and sensible rental periods',async()=>{
 const homes=sampleHomes(Date.now()),images=new Set();
 assert.equal(new Set(homes.map(h=>h.title)).size,9);
 assert.equal(new Set(homes.map(h=>h.id)).size,homes.length);
 for(const h of homes){
  assert.equal(h.rent_period,h.purpose==='rent'?'month':null);
  assert.ok(h.price>0&&h.area_sqm>0&&h.description.length>80);
  assert.equal(h.image_urls.length,3);
  for(const path of h.image_urls){
   assert.ok(!images.has(path));
   images.add(path);
   const file=readFileSync(new URL('../public'+path,import.meta.url));
   assert.equal(file.toString('ascii',8,12),'WEBP');
   const {width,height}=await sharp(file).metadata();
   assert.ok(width>=1400 && height>=780 && width>height, path);
  }
 }
});
