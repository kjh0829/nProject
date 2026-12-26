import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {emptyAvatar,validAvatar,avatarBalance,dressAvatar,saveAvatarLook,wearAvatarItem} from '../docs/avatar-core.mjs';
import {changeModel} from '../docs/runway-core.mjs';
import {styleCode,decodeStyle} from '../docs/style-code.mjs';
import {mensItems,itemById,maleStarter} from '../docs/avatar-data.mjs';
import {availableGifts,setsFor,rewardStatus} from '../docs/wardrobe-core.mjs';
import {chosenPiece} from '../docs/outfit-choices.mjs';
import {outfitEffect} from '../docs/editions.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {AVATAR_KEY,claimWardrobeRewards,readAvatar,purchaseAndWearAvatar,switchModel} from '../docs/avatar-store.mjs';
import {JOURNEY_KEY} from '../docs/journey-saves.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
const root=new URL('../docs/assets/studio-wardrobe/',import.meta.url);
const book=JSON.parse(readFileSync(new URL('manifest.json',root)));
const unique=new Set();
for(const item of mensItems){
 const other=itemById(item.source);
 assert.deepEqual([item.body,item.slot,item.reward,item.price],['male',other.slot,other.reward,other.price]);
 assert.match(item.color,/^#[\da-f]{6}$/i);
 assert(book[item.plate]&&existsSync(new URL(book[item.plate][0],root)),item.id);
 if(item.reward){
  const design=item.edition+':'+item.plate;
  assert(!unique.has(design),design);
  unique.add(design);
 }
}
assert.equal(new Set(mensItems.map(i=>i.plate)).size,12);
assert.equal(unique.size,102);
const start=emptyAvatar(),male=changeModel(start,'male').value;
assert.deepEqual(male.equipped,maleStarter);
assert(validAvatar(male));
assert(!dressAvatar(male,{top:'top-stripe'}).ok);
assert(!wearAvatarItem(male,'top','top-stripe').ok);
const female=changeModel(male,'female').value;
assert(!saveAvatarLook(female,0,'cross',{bottom:maleStarter.bottom}).ok);
assert(!dressAvatar(female,{shoes:maleStarter.shoes}).ok);
for(const set of setsFor(male)){
 assert(set.pieces.length===3&&set.pieces.every(i=>i.body==='male'));
 assert(outfitEffect(set.patch)?.full,set.id);
}
const records=Object.fromEntries(Array.from({length:5},(_,i)=>[i+1,{stars:3,score:450,moves:2}]));
const progress={version:1,records,slots:{}};
const memory=new Map([[JOURNEY_KEY,JSON.stringify(progress)]]);
const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
const read=()=>readAvatar(storage).value;
const claim=(...items)=>claimWardrobeRewards(items,storage);
const top='citrus-lane-top',alt='m-'+top,skirt='citrus-lane-skirt',shoe='citrus-lane-shoe';
assert.equal(availableGifts(start,progress).length,4);
assert.equal((await claim(top,alt)).reason,'chosen');
assert.equal((await claim(top,'m-glass-garden-top')).reason,'locked');
assert(!(await purchaseAndWearAvatar({top},storage)).ok);
assert(!memory.has(AVATAR_KEY));
const results=await Promise.all([claim(alt),claim(top)]);
assert.equal(results.filter(r=>r.ok).length,1);
assert.equal(availableGifts(read(),progress).length,3);
assert(!rewardStatus(itemById(top),progress,read()).ready);
assert((await claim(alt,skirt,'m-'+shoe)).ok);
assert.deepEqual(read().equipped,start.equipped);
assert.equal(avatarBalance(read()),avatarBalance(start));
assert.deepEqual(read().choices,{[top]:alt,[skirt]:skirt,[shoe]:'m-'+shoe});
assert((await switchModel('male',storage)).ok);
assert((await purchaseAndWearAvatar({top:alt},storage)).ok);
assert.equal(availableGifts(read(),progress).length,1);
assert.equal((await claim('m-'+skirt)).reason,'chosen');
const v=read();
assert(!validAvatar({...v,choices:{[top]:skirt}}));
assert(!validAvatar({...v,choices:{[top]:top}}));
assert.deepEqual(decodeStyle(styleCode(v)).equipped,v.equipped);
const both={...v,owned:[...v.owned,top]};
assert(validAvatar(both));
assert.equal(chosenPiece(both,itemById(top)),alt);
await verify(await pack(readSlots(storage)));
// Simulate active and inactive pre-split male saves. The worn reward and a
// paid saved look convert, but an unworn reward gets no second grant.
const paid=dressAvatar(start,{top:'top-mint'}).value;
const old=saveAvatarLook(paid,0,'민트').value;
old.body='male';
old.owned.push(top,shoe);
old.equipped={...old.equipped,top};
for(const active of [true,false]){
 const legacy=active?old:{...old,body:'female',partner:{body:'male',skin:old.skin,face:old.face,dyes:{},fabric:0,equipped:old.equipped,looks:old.collection.looks}};
 const raw=JSON.stringify(legacy);
 memory.set(AVATAR_KEY,raw);
 const migrated=read();
 assert(validAvatar(migrated)&&migrated.separate);
 assert.equal(memory.get(AVATAR_KEY),raw);
 const man=changeModel(migrated,'male').value;
 assert.equal(man.equipped.top,alt);
 assert.equal(man.collection.looks[0].equipped.top,'m-top-mint');
 assert.equal(man.spent,old.spent);
 assert(!man.owned.includes('m-'+shoe));
 assert.equal((await claim('m-'+shoe)).reason,'chosen');
 assert.deepEqual(decodeStyle(styleCode(old)).equipped,man.equipped);
 await verify(await pack(readSlots(storage)));
}
memory.set(AVATAR_KEY,JSON.stringify({...old,owned:[...old.owned,top]}));
assert(!readAvatar(storage).writable);
console.log('Menswear plates, outfit isolation, legacy looks, mixed claims, duplicates and backups PASS');

// An additional cut gets a wearable ID but shares its original receipt.
// The other body, boxes and saved regular outfits must remain independent.
const {designPatch,visibleItems}=await import('../docs/wardrobe-core.mjs');
const {regularId,themedItems}=await import('../docs/avatar-data.mjs');
const {loadAvatarLook}=await import('../docs/avatar-core.mjs');
assert.equal(themedItems.length,new Set(themedItems.map(i=>i.id)).size);
for(const piece of themedItems){
 const regular=itemById(regularId(piece.id));
 assert.equal(piece.slot,regular.slot);
 assert.equal(piece.body,regular.body);
 assert.equal(piece.price,regular.price);
 assert.equal(piece.reward,regular.reward);
 assert.equal(piece.box,regular.box);
 assert.notEqual(piece.id,regular.id);
 assert(!validAvatar({...start,owned:[...start.owned,piece.id]}));
}
for(const wallet of [start,male]){
 for(const set of setsFor(wallet)){
  const patch=designPatch(set.patch,true);
  assert.notEqual(patch.top,set.patch.top);
  assert.deepEqual(designPatch(patch,false),set.patch);
  assert.deepEqual(outfitEffect(patch),outfitEffect(set.patch));
  const look={...wallet,equipped:{...wallet.equipped,...patch}};
  assert.deepEqual(decodeStyle(styleCode(look)).equipped,look.equipped);
  if(set.chapter)assert(!dressAvatar(wallet,patch).ok);
 }
 const baseId=wallet===male?'m-top-blossom':'top-blossom',extra=baseId+'-theme';
 for(const top of [baseId,extra]){
  const bought=dressAvatar(wallet,{top});
  assert(bought.ok&&validAvatar(bought.value));
  const saved=saveAvatarLook(bought.value,0,'First').value;
  const second=dressAvatar(saved,{top:top===baseId?extra:baseId}).value;
  assert.deepEqual(second.purchases,{[baseId]:{price:itemById(baseId).price}});
  assert.equal(avatarBalance(second),avatarBalance(saved));
  assert.deepEqual(saved.owned,second.owned);
  assert.equal(loadAvatarLook(second,0).value.equipped.top,top);
  for(const themed of [false,true]){
   const list=tab=>visibleItems({tab,value:second,themed,slot:'top',query:''}).map(i=>i.id);
   assert(list('wardrobe').includes(themed?extra:baseId));
   assert(!list('shop').includes(themed?extra:baseId));
  }
  const backup=saveAvatarLook(second,1,'Second').value;
  memory.set(AVATAR_KEY,JSON.stringify(backup));
  assert.deepEqual(read().collection.looks,backup.collection.looks);
  await verify(await pack(readSlots(storage)));
 }
}
memory.delete(AVATAR_KEY);
assert((await claim(top+'-theme')).ok);
assert.equal((await claim(alt+'-theme')).reason,'chosen');
assert.deepEqual(read().choices,{[top]:top});
assert((await purchaseAndWearAvatar({top:top+'-theme'},storage)).ok);
assert.deepEqual(read().owned,[...start.owned,top]);
console.log(themedItems.length+' additional designs, original receipts, reward choices, both models, saved looks, codes and backups PASS');
