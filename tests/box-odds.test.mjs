import assert from 'node:assert/strict';
import test from 'node:test';
import {chapters,order} from '../docs/campaign.mjs';
import {prizeLabels} from '../docs/stage-prizes.mjs';
import {emptyAvatar,validAvatar,avatarBalance} from '../docs/avatar-core.mjs';
import {collectionDefaults} from '../docs/collection-core.mjs';
import {boxState,boxGoal,boxLedger,boxOdds,openBox} from '../docs/theme-boxes.mjs';

const progress={records:Object.fromEntries(order.map(id=>[id,{stars:3}]))};
const forest='evergreen',hoodie='m-evergreen-couture',cape='evergreen-couture';
function wallet(region=forest,omit=0){
 const chapter=chapters.find(c=>c.id===region);
 const v={...emptyAvatar(),choices:{},club:{credit:3000,debit:0,items:[]},earned:3000,
  collection:{...collectionDefaults(),wish:'m-'+region+'-couture'}};
 for(const k of Object.keys(prizeLabels(chapter)).slice(omit)){
  const key=region+'-'+k;
  v.choices[key]=key;
  v.owned.push(key);
 }
 assert(validAvatar(v));
 return v;
}
const state=(v,region=forest)=>boxState(v,progress,region);
function open(v,s,index=0){
 const {draw,key,region,free}=s;
 const result=openBox(v,progress,{region,key,id:draw[index].id,kind:free?'free':'points'},
  ()=>(index+.5)/draw.length);
 assert.ok(result.ok,result.reason);
 return result;
}

test('all regions use the quoted ticket counts, with no wish bonus on free or pending rewards',()=>{
 for(const {id} of chapters){
  const v=wallet(id),wish=v.collection.wish;
  const initial=state(v,id);
  assert.equal(initial.boost,null);
  assert.equal(initial.draw.length,3);
  assert.equal(boxOdds(initial,wish).weight,1);
  const free=open(v,initial).value;
  const s=state(free,id);
  assert.equal(s.boost,wish);
  assert.equal(s.draw.length,s.pool.length+1);
  assert.equal(s.draw[1].id,wish);
  assert.equal(s.draw[2].id,wish);
  const counts=new Map();
  for(let i=0;i<s.draw.length;i++){
   const result=open(free,s,i);
   const key=result.item.id;
   counts.set(key,(counts.get(key)||0)+1);
   assert(validAvatar(result.value));
   assert.equal(result.delta,free.owned.includes(key)?3:1);
   assert.equal(result.cost,120);
   if(key===wish)assert.equal(state(result.value,id).boost,null);
  }
  for(const item of s.pool){
   const o=boxOdds(s,item.id);
   assert.equal(counts.get(item.id),o.weight);
   assert.equal(o.weight,item.id===wish?2:1);
   assert.equal(o.total,s.pool.length+1);
   assert.equal(o.duplicate,1);
   assert.equal(o.target+o.other+o.duplicate,o.total);
  }
  const pending=wallet(id,1);
  const partial=state(open(pending,state(pending,id)).value,id);
  assert.equal(partial.boost,null);
  assert.equal(partial.draw.length,partial.pool.length);
 }
});

test('cost ceiling includes free and weighted draws, last item and immediate ribbon pick',()=>{
 const v=wallet();
 const initial=state(v);
 assert.equal(boxOdds(initial,'m-evergreen-shoe').target,0);
 assert.equal(boxOdds(initial,'m-evergreen-shoe').maxCost,480);
 const first=open(v,initial).value;
 assert.deepEqual(boxGoal(first,progress).odds,
  {total:10,weight:2,target:2,other:7,duplicate:1,maxCost:480});
 assert.equal(boxOdds(state(first),cape).maxCost,null);
 const plain={...first,collection:{...first.collection,wish:null,favorites:[hoodie]}};
 assert.deepEqual(boxOdds(state(plain),hoodie),
  {total:9,weight:1,target:1,other:7,duplicate:1,maxCost:480});
 const stale={region:forest,kind:'points',key:state(first).key,id:hoodie};
 for(const updated of [plain,{...first,ribbonWeeks:[1]}]){
  assert.equal(openBox(updated,progress,stale).reason,'stale');
 }
 // Enumerate actual server outcomes, including reaching 5 ribbons
 // early via a duplicate. Never infer the maximum from a lucky sample.
 const distribution=[0,0,0,0,0];
 function enumerate(current,probability){
  const s=state(current);
  if(current.owned.includes(hoodie)||s.canPick){
   distribution[current.spent/120]+=probability;
   return;
  }
  for(let i=0;i<s.draw.length;i++)enumerate(open(current,s,i).value,probability/s.draw.length);
 }
 enumerate(first,1);
 assert.deepEqual(distribution.map(p=>Math.round(p*100)),[0,20,38,21,21]);
 assert.equal(distribution.findLastIndex(p=>p>0)*120,boxOdds(state(first),hoodie).maxCost);
 const pending=wallet(forest,99);
 const two=open(pending,state(pending)).value;
 assert.equal(state(two).choose,false);
 assert.equal(boxOdds(state(two),hoodie).maxCost,240);
 assert.equal(open(two,state(two)).duplicate,true);
});

test('the final pair requires explicit selection and preserves old receipts and balances',()=>{
 const v=wallet();
 // Pre-update receipts: one free, one repeat, six other pieces (two
 // picked with ribbons, four paid). No ribbons remain, two pieces missing.
 const owned=state(v).pool.map(i=>i.id).filter(id=>id!==hoodie).slice(0,7);
 v.owned.push(...owned);
 v.boxes=Object.fromEntries(owned.map((id,i)=>[id,{
  via:i===0?'free':i>=5?'pick':'points',repeats:i===0?1:0}]));
 v.spent=600;
 v.ribbonWeeks=[10,11];
 assert(validAvatar(v));
 const before=structuredClone(v),s=state(v);
 assert.equal(s.ribbons,0);
 assert.equal(s.choose,true);
 assert.equal(s.draw.length,2);
 assert.deepEqual(boxOdds(s,hoodie),{weight:1,total:1,target:1,other:0,duplicate:0,maxCost:120});
 const choose=(wallet,id,kind='points')=>openBox(wallet,progress,
  {kind,region:forest,key:state(wallet).key,id},()=>assert.fail('direct selection cannot draw randomly'));
 for(const id of [undefined,cape,'top-mint','m-citrus-lane-couture']){
  assert.equal(choose(v,id).reason,'invalid');
 }
 assert.equal(choose(v,hoodie,'pick').reason,'invalid');
 assert.equal(choose({...v,earned:v.spent-v.welcome},hoodie).reason,'funds');
 for(const item of s.missing){
  const result=choose(v,item.id);
  assert.equal(result.item.id,item.id);
  assert.equal(result.delta,1);
  assert.equal(result.cost,120);
  assert(validAvatar(result.value));
  assert.equal(avatarBalance(result.value),avatarBalance(v)-120);
  assert.deepEqual(result.value.boxes,{...before.boxes,[item.id]:{via:'points',repeats:0}});
  assert.equal(boxLedger(result.value).ribbons,1);
  assert.equal(openBox(result.value,progress,{kind:'points',region:forest,key:s.key,id:hoodie}).reason,'stale');
  const last=state(result.value);
  assert.equal(last.choose,false);
  assert.equal(last.draw.length,1);
  assert.equal(boxOdds(last,last.draw[0].id).maxCost,120);
  assert.equal(state(open(result.value,last).value).draw.length,0);
 }
 const enough={...v,ribbonWeeks:[10,11,12,13,14,15,16]};
 assert.equal(boxOdds(state(enough),hoodie).maxCost,0);
 const picked=choose(enough,hoodie,'pick');
 assert.equal(picked.cost,0);
 assert.equal(picked.delta,-5);
 assert.equal(boxLedger(picked.value).ribbons,0);
 assert.equal(choose(enough,hoodie).cost,120);
 assert.deepEqual(v,before);
});
