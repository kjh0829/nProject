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
