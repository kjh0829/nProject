import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {boxThemes,boxState,boxLedger,openBox} from '../docs/theme-boxes.mjs';
import {themePieces} from '../docs/theme-pieces.mjs';
import {chapters} from '../docs/campaign.mjs';
import {JOURNEY_KEY} from '../docs/journey-saves.mjs';
import {itemById,designId} from '../docs/avatar-data.mjs';
import {emptyAvatar,grantAvatarReward,validAvatar,avatarBalance,buyAvatarItem,dressAvatar} from '../docs/avatar-core.mjs';
import {AVATAR_KEY,claimWardrobeRewards,openThemeBox,readAvatar,purchaseAndWearAvatar} from '../docs/avatar-store.mjs';
import {collectionCut} from '../docs/collection-cuts.mjs';
import {catalog,setsFor,availableGifts,visibleItems} from '../docs/wardrobe-core.mjs';
import {outfitEffect,editionItems} from '../docs/editions.mjs';
import {chosenPiece} from '../docs/outfit-choices.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
const dir=new URL('../docs/assets/studio-wardrobe/',import.meta.url);
const plates=JSON.parse(readFileSync(new URL('manifest.json',dir)));
// A recolour of the same cut is not a new silhouette. Check the actual
// plate rectangles, independently of translated names, prices and dyes.
const blocks=new Set();
for(const item of catalog){
 const cut=collectionCut(item);
 if(!cut)continue;
 assert.match(cut.color,/^#[0-9a-f]{6}$/i,item.id);
 for(const key of [cut.part,cut.back,cut.lining].filter(Boolean)){
  blocks.add(key);
  const normal=plates[key],zoom=plates[key+'@2'];
  assert(normal&&zoom,item.id+' missing '+key);
  const [file,x,y,u,v,w,h]=normal;
  assert.deepEqual(zoom.slice(1),[x,y,2*u,2*v,2*w,2*h],key);
  for(const name of [file,zoom[0]])assert(existsSync(new URL(name,dir)),name);
 }
}
for(const body of ['female','male']){
 const seen=new Set();
 for(const set of setsFor({body})){
  const {part,back}=collectionCut(itemById(set.patch.top));
  assert(part.startsWith(body==='male'?'look-man':'look-woman'),set.id);
  const signature=JSON.stringify([plates[part],plates[back]]);
  assert(!seen.has(signature),'Repeated upper cut '+body+' '+set.id);
  seen.add(signature);
 }
}
assert.deepEqual(blocks,new Set(Object.keys(plates).filter(k=>k.startsWith('look-')&&!k.endsWith('@2'))));
console.log(blocks.size+' fitted collection pieces, distinct fronts and matching HD anchors PASS');

// The station box retains its old IDs and fits. Both new camera passes
// must use identical anchors, with no extra request for the reverse.
for(const prefix of ['cape','mantle']){
 const front=prefix+'-starlight-station';
 for(const key of [front,front+'-back']){
  const [file,x,y,u,v,w,h]=plates[key], [zoom,...rect]=plates[key+'@2'];
  assert.deepEqual(rect,[x,y,2*u,2*v,2*w,2*h]);
  assert.equal(file,plates[front][0]);
  assert.equal(zoom,plates[front+'@2'][0]);
  for(const name of [file,zoom])assert(existsSync(new URL(name,dir)),name);
 }
}
const blank=emptyAvatar(),progress={version:1,slots:{},records:{}};
let funded=blank;
for(const c of chapters)for(const id of c.levelIds){
 progress.records[id]={score:500,moves:2,stars:3};
 funded=grantAvatarReward(funded,{id:'journey:'+id,kind:'journey',amount:80}).value;
}
const id=boxThemes[0],state=(v,r=id)=>boxState(v,progress,r);
const act=(v,kind,region=id,item)=>({kind,region,key:state(v,region).key,id:item});
const tryDraw=(v,kind,at=0,r=id)=>openBox(v,progress,act(v,kind,r),()=>at);
assert(!openBox(funded,{records:{}},act(funded,'free')).ok);
assert.deepEqual(boxThemes,chapters.map(c=>c.id));
assert.equal(new Set(themePieces.map(i=>i.id)).size,boxThemes.length*3);
for(const item of themePieces){
 const it=itemById(item.id);
 for(const name of [it.plate||it.base||it.id,it.trim].filter(Boolean)){
  assert(plates[name]&&existsSync(new URL(plates[name][0],dir)),name);
 }
 assert(!buyAvatarItem(funded,it.id).ok);
 assert(!validAvatar({...funded,owned:[...funded.owned,it.id]}));
 assert(!visibleItems({value:funded,slot:item.slot,tab:'shop',query:''}).some(i=>i.id===item.id));
 if(item.slot==='top'){
  const set=setsFor({body:item.body}).find(s=>s.id===item.box);
  assert(set.pieces.length===3&&set.pieces.every(p=>!p.box));
  const fx=outfitEffect({...set.patch,top:it.id});
  assert(fx.full&&fx.guardian!=null);
 }
}
for(const region of boxThemes){
 const s=state(funded,region);
 assert.equal(s.pool.length,3);
 assert.equal(s.pending.length,editionItems.filter(i=>i.edition===region).length);
 assert(s.draw.every(i=>i.box===region));
 for(const [k,item] of s.draw.entries()){
  const gift=tryDraw(funded,'free',(k+.5)/3,region);
  assert.equal(gift.item.id,item.id);
  if(item.slot==='top'&&!item.body){
   const variant=designId(item.id,true);
   assert(!dressAvatar(funded,{top:variant}).ok);
   const worn=dressAvatar(gift.value,{top:variant});
   assert(worn.ok&&validAvatar(worn.value));
   assert.deepEqual(worn.value.boxes,gift.value.boxes);
   assert.equal(avatarBalance(worn.value),avatarBalance(gift.value));
  }
  assert(validAvatar(gift.value));
  assert.equal(avatarBalance(gift.value),avatarBalance(funded));
  assert(!tryDraw(gift.value,'free',0,region).ok);
 }
 const first=tryDraw(funded,'free',0,region).value;
 const second=tryDraw(first,'points',.5,region).value;
 assert.equal(state(second,region).draw.length,1);
 const last=tryDraw(second,'points',0,region);
 assert(last.ok&&!last.duplicate&&validAvatar(last.value));
 assert(!tryDraw(last.value,'points',0,region).ok);
}
const gift=tryDraw(funded,'free').value;
const repeat=tryDraw(gift,'points');
assert(repeat.ok&&repeat.duplicate&&repeat.delta===3);
assert.equal(boxLedger(repeat.value).ribbons,4);
assert(!openBox(repeat.value,progress,act(repeat.value,'pick',id,id+'-jewel')).ok);
assert(!tryDraw(tryDraw(blank,'free').value,'points').ok);
const ready=tryDraw(repeat.value,'free',0,boxThemes[1]).value;
assert.equal(boxLedger(ready).ribbons,5);
for(const wrong of [id+'-couture',id+'-top',boxThemes[1]+'-jewel','top-mint','bad']){
 assert(!openBox(ready,progress,act(ready,'pick',id,wrong)).ok);
}
const pick=openBox(ready,progress,act(ready,'pick',id,id+'-jewel'));
assert(pick.ok&&validAvatar(pick.value)&&boxLedger(pick.value).ribbons===0);
assert.equal(pick.value.spent,120);
assert(!validAvatar({...pick.value,spent:0}));
assert(!validAvatar({...pick.value,boxes:{...pick.value.boxes,[id+'-jewel']:{via:'free',repeats:0}}}));
assert(dressAvatar(pick.value,{accessory:id+'-jewel'}).ok);
const mem=new Map([[JOURNEY_KEY,JSON.stringify(progress)],[AVATAR_KEY,JSON.stringify(funded)]]);
const store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
const read=()=>readAvatar(store).value;
const before=mem.get(AVATAR_KEY);
assert(!(await openThemeBox(act(funded,'free'),{...store,setItem(){throw Error('quota');}})).ok);
assert(!(await purchaseAndWearAvatar({top:id+'-couture'},store)).ok);
assert.equal(mem.get(AVATAR_KEY),before);
const pair=await Promise.all([openThemeBox(act(funded,'free'),store),openThemeBox(act(funded,'free'),store)]);
assert.equal(pair.filter(r=>r.ok).length,1);
const old=act(read(),'points');
const claims=editionItems.filter(i=>i.reward&&boxThemes.includes(i.edition)).map((i,k)=>(k%2?'m-':'')+i.id);
assert((await claimWardrobeRewards(claims,store)).ok);
assert.equal((await openThemeBox(old,store)).reason,'stale');
for(const region of boxThemes){
 const s=state(read(),region);
 assert.equal(s.total,s.pool.length);
 assert(s.pool.every(i=>!claims.includes(i.id)));
 assert(!s.pending.length);
}
const sameOffer=act(read(),'points');
const two=await Promise.all([0,1].map(()=>openThemeBox(sameOffer,store)));
assert.equal(two.filter(r=>r.ok).length,1);
assert.equal(read().spent,120);
const all=read();
for(const item of state(all).draw.filter(i=>i.reward)){
 const r=tryDraw(all,'points',(state(all).draw.findIndex(i=>i.id===item.id)+.5)/state(all).draw.length);
 assert(r.ok&&validAvatar(r.value));
 assert.deepEqual(r.value.choices,all.choices);
 assert.equal(chosenPiece(r.value,item),chosenPiece(all,item));
 assert.equal(availableGifts(r.value,progress).length,availableGifts(all,progress).length);
}
const raw=mem.get(AVATAR_KEY);
await verify(await pack(readSlots(store)));
assert.equal(mem.get(AVATAR_KEY),raw);
console.log(boxThemes.length+' theme boxes: chances, receipt integrity, crossover claims, rollover, last piece, stale tabs, quota and backup PASS');
