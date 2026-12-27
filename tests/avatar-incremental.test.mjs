import assert from 'node:assert/strict';
import {avatarItems,avatarSlots,studioSkins,faces} from '../docs/avatar-data.mjs';
import {avatarLayers} from '../docs/avatar-layers.mjs';
import {wearables} from '../docs/wardrobe-core.mjs';
import {isFor} from '../docs/menswear.mjs';
import {buildAvatarQaPlan,avatarQaRanges} from '../docs/avatar-qa.mjs';
import {appearance,hash} from '../scripts/avatar-qa-inputs.mjs';
import {studioPlan,dependencies} from '../scripts/avatar-qa-catalog.mjs';
import {planRun,snapshot,workerPlan,batches,seal} from '../scripts/avatar-qa-plan.mjs';
import {aggregate} from '../scripts/summarize-avatar-qa.mjs';

const first='a'.repeat(40),next='b'.repeat(40),now=1000000000;
const {catalog,inputs}=snapshot();
const studio=catalog.studio,atlas=catalog.atlas;
const cards=new Set(studio.cases.filter(c=>c.focus).map(c=>c.look.body+'/'+c.outfit[c.focus]));
for(const body of ['female','male']){
 const items=wearables.filter(i=>isFor(i,body));
 for(const item of items)assert(cards.has(body+'/'+item.id),'Missing studio preview '+item.id);
 const by=slot=>items.filter(i=>i.slot===slot);
 for(const [a,b] of [['top','bottom'],['bottom','shoes'],['hair','hat'],['hair','accessory'],['top','accessory']]){
  const pairs=new Set(studio.cases.filter(c=>c.look.body===body).map(c=>c.outfit[a]+'/'+c.outfit[b]));
  for(const x of by(a))for(const y of by(b))assert(pairs.has(x.id+'/'+y.id),'Missing '+body+' '+x.id+' '+y.id);
 }
 assert.equal(studio.pairCounts[body+'/top-look'],by('top').length*faces.length*studioSkins.length);
}
assert.throws(()=>studioPlan([...wearables,wearables[0]]),/Duplicate/);
for(const suite of ['atlas','studio'])for(const test of catalog[suite].cases)
 for(const id of dependencies(test,suite))assert(inputs[suite].items[id],id);
console.log('Live catalog coverage',wearables.length,'wearables,',studio.cases.length,'studio renders planned');

// Synthetic reports live in memory only. Production artifacts are created
// exclusively by the workflow after all assigned browsers return success.
function fixture(run){
 const {manifest,work}=run;
 return manifest.shards.map(({suite,index,job,start,end})=>{
  const plan=work[suite];
  return {commit:manifest.commit,planHash:manifest.planHash,version:plan.version,job,shard:index,suite,
   complete:true,phase:'done',totalPlanned:plan.cases.length,checked:end-start,passed:end-start,
   results:plan.cases.slice(start,end).map(({id,outfit})=>({id,passed:true,failures:[],...(suite==='atlas'?
    {renderers:{svg:true,canvas:true}}:{renderers:{canvas:true},plates:['joint-'+outfit.top,'face']})}))};
 });
}
const subset={...studio,cases:studio.cases.filter((c,i)=>c.focus||i%159===0)};
const sample={catalog:{atlas,studio:subset},inputs};
const initial=planRun(sample,{commit:first,now});
const reports=fixture(initial);
const {baseline:base,summary}=aggregate(initial,reports);
assert(summary.passed);
const again=(data=sample,overrides={})=>planRun(data,{base,source:first,commit:next,now:now+1,...overrides});
const cached=again();
assert.equal(cached.manifest.shards.length,0);
assert.deepEqual(batches([]),{include:[]});
assert(aggregate(cached,[],{rendering:'skipped'}).summary.passed);
assert(!aggregate(cached,[],{rendering:'failure'}).summary.passed);
assert(!aggregate(initial,reports,{rendering:'skipped'}).summary.passed);
assert.throws(()=>workerPlan(initial.manifest,0,next));
assert.throws(()=>workerPlan({...initial.manifest,force:true},0,first));
assert.equal(workerPlan(initial.manifest,0,first).cases[0].id,atlas.cases[0].id);
assert.deepEqual(appearance({...avatarItems[0],name:'Different',price:500}),appearance(avatarItems[0]));
assert.throws(()=>appearance({...avatarItems[0],price:-1}));
for(const bad of [{source:next},{now:now+9*86400000},{base:null},{base:{...base,checksum:'wrong'}}])
 assert.equal(again(sample,bad).manifest.atlas.reused,0);
for(const mutate of [
 r=>r.atlas.proofs.pop(),r=>r.atlas.proofs[0].renderers.svg=false,
 r=>r.studio.proofs[0].plates=[],r=>r.studio.proofs[0].passed=false,
 r=>r.studio.proofs[1]=r.studio.proofs[0],r=>r.studio.proofs[0].commit=null
]){
 const {checksum,...bad}=structuredClone(base);
 mutate(bad);
 assert.equal(again(sample,{base:seal(bad)}).manifest.studio.reused,0);
}
for(const mutate of [
 r=>r.pop(),r=>r.push(r[0]),r=>r[0].results.shift(),r=>r[0].planHash='wrong',
 r=>r.at(-1).complete=false,r=>r.at(-1).results[0].renderers.canvas=false,
 r=>r.at(-1).results[0]=r.at(-1).results[1],r=>r.at(-1).results.pop(),
 r=>r.at(-1).results[0].plates=[],r=>r[0].commit=next
]){
 const copy=structuredClone(reports);mutate(copy);
 assert(!aggregate(initial,copy).baseline);
}
const altered=(suite,field,key)=>({...sample,inputs:{...inputs,[suite]:{...inputs[suite],
 [field]:{...inputs[suite][field],[key]:hash('edited')}}}});
const edit=altered('atlas','items','top-night'),delta=again(edit);
const affected=atlas.cases.filter(c=>c.outfit.top==='top-night');
assert.deepEqual(delta.work.atlas.cases,affected);
assert.equal(delta.work.studio.cases.length,0);
assert(affected.length&&affected.length<atlas.cases.length);
const mixed=aggregate(delta,fixture(delta)).baseline;
const audit=again(edit,{force:true});
const golden=aggregate(audit,fixture(audit)).baseline;
for(const suite of ['atlas','studio']){
 const normalize=b=>b[suite].proofs.map(({commit,...proof})=>proof);
 assert.deepEqual(normalize(mixed),normalize(golden));
}
assert.equal(mixed.fullAt,now);
assert.equal(golden.fullAt,now+1);
assert.equal(mixed.atlas.proofs.find(p=>p.id===affected[0].id).commit,next);
assert.equal(mixed.studio.proofs[0].commit,first);
const drift=fixture(audit);drift.at(-1).results[0].plates.push('unexpected');
assert(!aggregate(audit,drift).baseline);
const low=avatarItems.find(i=>i.slot==='shoes'&&avatarLayers[i.id].footFit);
const boots=again(altered('atlas','items',low.id)).work.atlas.cases;
assert(boots.some(c=>c.groups.includes('boot-skin')&&c.outfit.shoes!==low.id));
const plate=again(altered('studio','textures','joint-top-night')).work.studio.cases;
assert(plate.length);
assert.deepEqual(plate,subset.cases.filter(c=>c.outfit.top==='top-night'));
const global=structuredClone(inputs);global.atlas.shared=hash('engine');
assert.equal(again({...sample,inputs:global}).manifest.atlas.reused,0);
console.log('Incremental/full proof parity, rejection of untrusted, incomplete and stale evidence PASS');

const extras=avatarSlots.map(({id:slot})=>({...avatarItems.find(i=>i.slot===slot),id:'extra-'+slot}));
const layers={...avatarLayers},items={...inputs.atlas.items};
for(const item of extras){
 layers[item.id]=avatarLayers[avatarItems.find(i=>i.slot===item.slot).id];
 items[item.id]=hash(item);
}
const expanded=buildAvatarQaPlan([...avatarItems,...extras],layers);
const grown=again({catalog:{...sample.catalog,atlas:expanded},inputs:{...inputs,atlas:{...inputs.atlas,items,layers}}});
assert.deepEqual(grown.work.atlas.cases,expanded.cases.filter(c=>Object.values(c.outfit).some(id=>id?.startsWith('extra-'))));
assert(aggregate(grown,fixture(grown)).summary.passed);
const jobs=avatarQaRanges({cases:Array(512*48+1).fill({groups:[]})}).map(s=>({...s,job:s.index}));
const windows=batches(jobs).include.map(b=>JSON.parse(b.indices));
assert.deepEqual(windows.map(w=>w.length),[256,256,1]);
assert.deepEqual(windows.flat(),jobs.map(j=>j.job));
assert.equal(jobs.at(-1).end,512*48+1);
console.log('All six new slots',grown.work.atlas.cases.length,'renders,',grown.manifest.atlas.reused,'reused. 513 jobs in 3 matrices PASS');
