import assert from 'node:assert/strict';
import {chapters,order} from '../docs/campaign.mjs';
import {createCampaignPuzzle,configFor} from '../docs/puzzle-core.mjs';
import {openingTip,retryAdvice} from '../docs/puzzle-objectives.mjs';
import {AVATAR_KEY,readAvatar,wearPrize,claimWardrobeRewards,switchModel,saveLook,setDyes} from '../docs/avatar-store.mjs';
import {avatarBalance,emptyAvatar,validAvatar} from '../docs/avatar-core.mjs';
import {designId} from '../docs/avatar-data.mjs';
import {currentModel,otherModel} from '../docs/runway-core.mjs';
import {pendingOutfit,nextOutfit,pinnedOutfit} from '../docs/runway-progress.mjs';
import {JOURNEY_KEY} from '../docs/journey-saves.mjs';
const records={},progress={version:1,records,slots:{}};
const state=new Map(),storage={getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v)};
const read=()=>readAvatar(storage).value;
const setWin=id=>{
 records[id]={stars:3,score:1250,moves:4};
 state.set(JOURNEY_KEY,JSON.stringify(progress));
};
const shoe='citrus-lane-shoe';
const pin='citrus-lane-gold';
const wanted={...emptyAvatar(),collection:{wish:pin}};
assert.equal(pinnedOutfit(progress,wanted).target,15);
assert.equal(pinnedOutfit(progress,{...wanted,body:'male'}),null);
assert.equal(pinnedOutfit(progress,{...wanted,owned:[...wanted.owned,pin]}),null);
assert.equal(pinnedOutfit(progress,{...wanted,collection:{wish:'top-coral'}}),null);
setWin(1);
assert.equal(nextOutfit(progress,1,wanted).item.id,pin);
assert.equal(pinnedOutfit(progress,wanted).done,3);
assert.equal(pendingOutfit(progress,read()),null);
setWin(2);
assert.equal(pendingOutfit(progress,read()).item.id,shoe);
assert.equal(nextOutfit(progress).item.id,'citrus-lane-skirt');
for(const invalid of [shoe,'m-'+shoe,'top-coral','',null,{},'missing'])assert(!(await wearPrize(invalid,storage)).ok);
assert(!state.has(AVATAR_KEY));
for(const body of ['male','female']){
 assert((await switchModel(body,storage)).ok);
 assert((await setDyes({top:body==='male'?4:6},storage)).ok);
 for(let slot=0;slot<6;slot++)assert((await saveLook(slot,body+' '+slot,{},storage)).ok);
}
const unchanged=read();
assert((await claimWardrobeRewards(['m-'+shoe],storage)).ok);
assert.equal(pendingOutfit(progress,read()),null);
assert.deepEqual(currentModel(read()),currentModel(unchanged));
assert.deepEqual(otherModel(read()),otherModel(unchanged));
assert(!(await wearPrize(shoe,storage)).ok);
const id=designId('m-'+shoe,true);
const before=read();
const {value:after,ok}=await wearPrize(id,storage);
assert(ok&&validAvatar(after));
assert.deepEqual(otherModel(after),currentModel(before));
assert.deepEqual(currentModel(after),{...otherModel(before),equipped:{...otherModel(before).equipped,shoes:id}});
for(const key of ['choices','owned','claims','purchases'])assert.deepEqual(after[key],before[key]);
assert.equal(avatarBalance(after),avatarBalance(before));
assert.equal((await claimWardrobeRewards([shoe],storage)).reason,'chosen');
for(const stage of order.slice(2))setWin(stage);
assert(pinnedOutfit(progress,wanted).pending);
for(const chapter of chapters){
 assert.equal(pendingOutfit(progress,emptyAvatar(),chapter.lastLevel).item.id,chapter.id+'-shoe');
}
// An older entitlement without a choice row remains valid and is never
// presented as a second unclaimed shoe.
const legacy={...emptyAvatar(),collection:{looks:[null,null,null],background:'studio',wish:null}};
legacy.owned.push(shoe);
const raw=JSON.stringify(legacy);
state.set(AVATAR_KEY,raw);
assert.equal(pendingOutfit(progress,read(),1).item.id,'citrus-lane-skirt');
assert.equal(state.get(AVATAR_KEY),raw);
assert(!(await wearPrize('m-'+shoe,storage)).ok);
assert.equal(state.get(AVATAR_KEY),raw);
assert((await wearPrize(shoe,storage)).ok);
assert.equal(read().equipped.shoes,shoe);
assert.deepEqual(read().collection,legacy.collection);
console.log('Solo shoe and region priorities, explicit wear, paired looks and legacy entitlements PASS');

// An arrow row can also contain double ice. Teach its movement before
// generic ice advice on each of the last six regional belt boards.
for(const chapter of chapters.slice(-6)){
 const state=createCampaignPuzzle(chapter.levelIds.at(-4));
 const config=configFor(state);
 assert(config.layout.belt);
 assert.match(openingTip(state,config),/오른쪽|right/);
 assert.match(retryAdvice(state,config),/왼쪽|left/);
}
