import assert from 'node:assert/strict';
import {avatarBalance,buyAvatarItem,dressAvatar,emptyAvatar,firstCuts,grantAvatarReward,
 loadAvatarLook,saveAvatarLook,validAvatar,wearAvatarItem} from '../docs/avatar-core.mjs';
import {AVATAR_KEY,readAvatar,saveFirstLook,switchModel,toggleFavorite,setAvatarWish} from '../docs/avatar-store.mjs';
import {defaultHair,isFor} from '../docs/menswear.mjs';
import {changeModel} from '../docs/runway-core.mjs';
import {activeItem,catalog,visibleItems} from '../docs/wardrobe-core.mjs';
import {decodeStyle,styleCode} from '../docs/style-code.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
import {pack,verify} from '../docs/backup-core.mjs';

const cuts=catalog.filter(i=>i.slot==='hair');
const women=cuts.filter(i=>isFor(i,'female'));
const men=cuts.filter(i=>isFor(i,'male'));
assert.equal(women.length,22);
assert.equal(men.length,10);
for(const cut of men){
 const start=changeModel(grantAvatarReward(emptyAvatar(),{kind:'journey',id:'journey:1',amount:80}).value,'male').value;
 const result=dressAvatar(start,{hair:cut.id});
 assert(result.ok);
 assert.equal(avatarBalance(start)-avatarBalance(result.value),cut.price);
 assert.equal(decodeStyle(styleCode(result.value)).equipped.hair,cut.id);
 const woman=changeModel(result.value,'female').value;
 assert(!wearAvatarItem(woman,'hair',cut.id).ok);
 assert.equal(changeModel(woman,'male').value.equipped.hair,cut.id);
}
assert.equal(new Set([...women,...men]).size,cuts.length);
assert.equal(women.length+men.length,cuts.length);
const storageFor=value=>{
 const data=new Map([[AVATAR_KEY,JSON.stringify(value)]]);
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
};
for(const [body,allowed,other] of [['female',women,men],['male',men,women]]){
 const base=changeModel(emptyAvatar(),body).value;
 const options={value:base,slot:'hair',query:'',sort:'catalog'};
 const list=['shop','wardrobe'].flatMap(tab=>visibleItems({...options,tab}));
 assert.deepEqual(new Set(list),new Set(allowed));
 for(const it of other){
  assert.equal(activeItem(it,base),undefined);
  assert(!buyAvatarItem(base,it.id).ok);
  assert(!wearAvatarItem(base,'hair',it.id).ok);
  assert(!dressAvatar(base,{hair:it.id}).ok);
  assert(!saveAvatarLook(base,0,'wrong',{hair:it.id}).ok);
  const legacy={...base,equipped:{...base.equipped,hair:it.id}};
  assert.deepEqual(decodeStyle(styleCode(legacy)).equipped,base.equipped);
 }
 const storage=storageFor({...base,welcomeLook:true});
 assert(!(await toggleFavorite(other[0].id,storage)).ok);
 assert(!(await setAvatarWish(other[0].id,storage)).ok);
 // Theme boxes let a player bookmark the other model's garments.
 const garment=body==='male'?'citrus-lane-top':'m-citrus-lane-top';
 assert((await toggleFavorite(garment,storage)).ok);
 assert((await setAvatarWish(garment,storage)).ok);
 const look={skin:base.skin,face:base.face};
 assert(!(await saveFirstLook({...look,hair:other[0].id},storage)).ok);
 const hair=firstCuts(body)[1];
 const gift=await saveFirstLook({...look,hair},storage);
 assert(gift.ok&&gift.value.equipped.hair===hair);
 assert.equal(gift.value.spent,0);
 const next=await switchModel(body==='male'?'female':'male',storage);
 assert(next.ok);
 assert(!(await saveFirstLook({...look,hair:firstCuts(next.value.body)[1]},storage)).ok);
}

// Older saves could mix either cut into either closet, including the inactive
// character's saved looks. Loading does not rewrite the original backup.
let v=grantAvatarReward(emptyAvatar(),{id:'journey:1',kind:'journey',amount:80}).value;
v=dressAvatar(v,{hair:'hair-peach'}).value;
v=saveAvatarLook(v,0,'봄').value;
v=changeModel(v,'male').value;
v=dressAvatar(v,{hair:'hair-shadow'}).value;
v=saveAvatarLook(v,0,'밤').value;
for(const body of ['male','female']){
 const legacy=structuredClone(changeModel(v,body).value);
 const other=legacy.partner;
 const hair=legacy.equipped.hair;
 legacy.equipped.hair=legacy.collection.looks[0].equipped.hair=other.equipped.hair;
 other.equipped.hair=other.looks[0].equipped.hair=hair;
 assert(!validAvatar(legacy));
 const storage=storageFor(legacy);
 const read=readAvatar(storage);
 assert(read.writable&&validAvatar(read.value));
 assert.deepEqual(read.value.equipped,{...legacy.equipped,hair:defaultHair(body)});
 assert.equal(read.value.partner.equipped.hair,defaultHair(other.body));
 assert.equal(loadAvatarLook(read.value,0).value.equipped.hair,defaultHair(body));
 assert.equal(read.value.partner.looks[0].equipped.hair,defaultHair(other.body));
 assert.equal(avatarBalance(read.value),avatarBalance(legacy));
 assert.deepEqual(read.value.purchases,legacy.purchases);
 assert.deepEqual(read.value.owned,legacy.owned);
 assert(dressAvatar(read.value,{hair}).ok);
 assert(!dressAvatar(read.value,{hair:legacy.equipped.hair}).ok);
 await verify(await pack(readSlots(storage)));
 assert.equal(storage.getItem(AVATAR_KEY),JSON.stringify(legacy));
 assert((await switchModel(other.body,storage)).ok);
 assert.equal(readAvatar(storage).value.equipped.hair,defaultHair(other.body));
}
for(const hair of ['hair-frost','hair-unknown','hat-wizard']){
 const bad=emptyAvatar();
 bad.equipped.hair=hair;
 assert.equal(readAvatar(storageFor(bad)).writable,false);
}
console.log('Exclusive cuts, first looks, legacy codes, both closets, backup and ownership PASS');
