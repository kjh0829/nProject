import {avatarQaRanges,avatarQaBudget} from '../docs/avatar-qa.mjs';
import {atlasInputs,studioInputs,hash,engineKey} from './avatar-qa-inputs.mjs';
import {catalogs,dependencies} from './avatar-qa-catalog.mjs';

const format='wardrobe-evidence-1',suites=['atlas','studio'];
const sha=/^[0-9a-f]{40}$/,digest=/^[0-9a-f]{64}$/;
const weekGrace=8*86400000;

export function snapshot(){
 const catalog=catalogs(),atlas=atlasInputs(),studio=studioInputs();
 const engine=engineKey([
  '.github/workflows/avatar-art-check.yml','.github/workflows/avatar-render-batch.yml',
  'scripts/avatar-qa-pixels.py','scripts/check-avatar-assets.mjs','scripts/summarize-avatar-qa.mjs',
  'tests/avatar-catalog-browser.cjs','tests/avatar-studio-catalog.cjs','tests/avatar-review-browser.cjs',
  'docs/avatar-review/index.html','docs/avatar-review/review.mjs',
  'docs/avatar-qa-render.mjs','docs/avatar-wardrobe-renderer.mjs'
 ]);
 for(const data of [atlas,studio])data.shared=hash([engine,data.shared]);
 return {catalog,inputs:{atlas,studio}};
}

export function validRender(suite,result){
 return result?.passed===true&&result.renderers?.canvas===true&&
  (suite==='atlas'?result.renderers.svg===true:
   Array.isArray(result.plates)&&result.plates.length>0&&result.plates.every(k=>typeof k==='string'&&k.length>0))&&
  Array.isArray(result.failures)&&result.failures.length===0;
}

export function seal(data){
 return {...data,checksum:hash(data)};
}

function trusted(base,source,now){
 if(!base||!source||!sha.test(source)||base.commit!==source||base.format!==format)return 'no-trusted-baseline';
 const {checksum,...payload}=base;
 if(checksum!==hash(payload)||!Number.isFinite(base.fullAt)||base.fullAt>now)return 'invalid-baseline';
 if(now-base.fullAt>weekGrace)return 'expired-baseline';
 for(const suite of suites){
  const section=base[suite];
  if(!section?.items||!digest.test(section.shared)||!Array.isArray(section.proofs)||!section.proofs.length||section.proofs.some(p=>!p)||
    section.proofs.length!==section.count||new Set(section.proofs.map(p=>p.id)).size!==section.count||
    section.proofs.some(p=>!validRender(suite,p)||!sha.test(p.commit)||!digest.test(p.signature)))return 'invalid-baseline';
 }
 return null;
}

function signature(suite,test,input,plates){
 const deps=dependencies(test,suite,input.layers).map(id=>{
  if(!input.items[id])throw Error('Untracked '+suite+' dependency: '+id);
  return [id,input.items[id]];
 });
 const textures=plates?.map(key=>[key,input.textures[key]??null]);
 return hash([test,input.shared,deps,textures]);
}

// Keep the workflow output small. Only selected indices and ranges are sent
// to workers. Workers build their own catalog from the pinned checkout.
export function planRun({catalog,inputs},{commit,source,base,force=false,now=Date.now()}){
 if(!sha.test(commit)||!Number.isFinite(now))throw Error('Invalid QA revision or time');
 const reason=trusted(base,source,now);
 const manifest={format,commit,source:source||null,now,force,inputsHash:hash(inputs),assets:inputs.atlas.assets,shards:[]};
 const eligible={},work={},claimed=new Set();
 for(const suite of suites){
  const input=inputs[suite],full=catalog[suite],{cases}=full,previous=reason?null:base[suite];
  const old=new Map(previous?.proofs.map(p=>[p.id,p]));
  const shared=previous?.shared!==input.shared;
  const changed=Object.keys(input.items).filter(id=>previous?.items[id]!==input.items[id]);
  const removed=Object.keys(previous?.items||{}).filter(id=>!input.items[id]);
  const fallback=reason||(shared?'shared-input':removed.length?'item-removed':null);
  const selected=[],hits=new Map();
  let added=0;
  for(const [index,test] of cases.entries()){
   if(claimed.has(test.id))throw Error('Duplicate QA case: '+test.id);
   claimed.add(test.id);
   const prior=old.get(test.id);
   if(!prior)added++;
   if(!fallback&&prior&&prior.signature===signature(suite,test,input,prior.plates))hits.set(test.id,prior);
   if(force||!hits.has(test.id))selected.push(index);
  }
  eligible[suite]=hits;
  work[suite]={...full,cases:selected.map(i=>cases[i])};
  manifest[suite]={total:cases.length,catalogHash:hash(cases),itemCount:full.itemCount,coverage:full.pairCounts,
   added,changed,removed,reason:fallback||(force?'forced-full':'incremental'),selected,
   reusable:hits.size,reused:cases.length-selected.length};
  const ranges=suite==='atlas'?avatarQaRanges(work.atlas):studioRanges(selected.length);
  for(const range of ranges)manifest.shards.push({...range,suite,job:manifest.shards.length});
 }
 manifest.planHash=hash(manifest);
 return {manifest,eligible,work,inputs,catalog,base};
}

function studioRanges(count){
 const ranges=[];
 // Studio checks are small, queued Canvas renders without SVG or contact sheets.
 for(let start=0;start<count;start+=1600)
  ranges.push({index:ranges.length,start,end:Math.min(start+1600,count)});
 return ranges;
}

export function batches(shards){
 const include=[],limit=avatarQaBudget.jobs;
 for(let first=0;first<shards.length;first+=limit){
  const indices=shards.slice(first,first+limit).map(s=>s.job);
  include.push({batch:include.length,indices:JSON.stringify(indices)});
 }
 if(include.length>limit)throw Error('More than 256 workflow batches needed. No cases were dropped.');
 return {include};
}

export function workerPlan(manifest,job,commit){
 const {planHash,...plan}=manifest;
 const shard=manifest.shards[job];
 if(!Number.isInteger(job)||!shard||shard.job!==job||manifest.format!==format||
   commit!==manifest.commit||hash(plan)!==planHash)throw Error('Invalid wardrobe plan, job or commit');
 const {suite,start,end}=shard,full=catalogs()[suite],spec=manifest[suite];
 if(spec.catalogHash!==hash(full.cases))throw Error('Catalog drift');
 const cases=spec.selected.slice(start,end).map(i=>full.cases[i]);
 if(!cases.length||cases.length!==end-start||cases.some(c=>!c))throw Error('Empty or invalid shard');
 return {shard,full,cases,total:spec.selected.length,planHash};
}

// Successful evidence retains the actual commit of the last draw, not the
// sha of a later cache hit. Incomplete runs cannot refresh the full-run clock.
export function evidence(run,results){
 const {manifest,eligible,inputs,catalog,base}=run;
 const full=suites.every(s=>!manifest[s].reused);
 const record={format,commit:manifest.commit,fullAt:full?manifest.now:base.fullAt};
 for(const suite of suites){
  const {items,shared}=inputs[suite],seen=new Set();
  const proofs=catalog[suite].cases.map(test=>{
   const fresh=results.get(test.id),prior=eligible[suite].get(test.id);
   if(seen.has(test.id)||!!fresh===!!(prior&&!manifest.force))throw Error('Expected exactly one proof: '+test.id);
   seen.add(test.id);
   if(!fresh)return prior;
   if(!validRender(suite,fresh))throw Error('Failed renderer: '+test.id);
   const {id,renderers,plates}=fresh;
   const signatureNow=signature(suite,test,inputs[suite],plates);
   if(prior&&signatureNow!==prior.signature)throw Error('Full/incremental dependency mismatch: '+test.id);
   return {id,signature:signatureNow,commit:manifest.commit,renderers,passed:true,failures:[],...(plates?{plates}:{})};
  });
  record[suite]={items,shared,count:proofs.length,proofs};
 }
 return seal(record);
}
