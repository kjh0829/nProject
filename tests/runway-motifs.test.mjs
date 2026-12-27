import assert from 'node:assert/strict';
import {spreadTargets} from '../docs/puzzle-fx.mjs';
import {runwayMark} from '../docs/runway-motifs.mjs';
import {outfitEffect} from '../docs/editions.mjs';
import {setsFor,designPatch} from '../docs/wardrobe-core.mjs';

const paths=new Set();
for(const body of ['female','male']){
 for(const set of setsFor({body})){
  for(const themed of [false,true]){
   const patch=designPatch(set.patch,themed);
   const look=outfitEffect(patch);
   assert(look.full&&look.edition===set.id,set.id);
   assert(!outfitEffect({...patch,shoes:null})?.full);
   const mark=runwayMark(look.edition);
   assert(mark.trail.startsWith('M')&&mark.path.startsWith('M'));
   paths.add(mark.path);
  }
 }
}
assert.equal(paths.size,setsFor({body:'female'}).length);
for(const count of [0,1,3,11,16,17,25,35,36,64]){
 const original=Array.from({length:count},(_,n)=>n);
 for(const limit of [0,1,12,16,48]){
  const selected=spreadTargets(original,limit);
  assert.equal(selected.length,Math.min(count,limit));
  assert.equal(new Set(selected).size,selected.length);
  if(selected.length>1){
   assert.equal(selected[0],0);
   assert.equal(selected.at(-1),count-1);
  }
 }
}
console.log('Distinct set motifs across models and cuts, whole-board effect budgets PASS');
