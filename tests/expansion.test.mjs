import assert from 'node:assert/strict';
import {chapters} from '../docs/journey-data.mjs';
import {createClassicJourneyPuzzle as createJourneyPuzzle,validSnapshot,applyMove} from '../docs/puzzle-core.mjs';
import {validateLayout,settle,damage,spread} from '../docs/puzzle-terrain.mjs';
import {milestones} from '../docs/stage-prizes.mjs';
import {editionItems,boutiques,outfitEffect} from '../docs/editions.mjs';
import {itemById,avatarItems} from '../docs/avatar-data.mjs';
import {emptyAvatar,validAvatar,grantAvatarReward,buyAvatarItem,avatarBalance} from '../docs/avatar-core.mjs';
import {claimWardrobeRewards,purchaseAndWearAvatar,AVATAR_KEY} from '../docs/avatar-store.mjs';
import {JOURNEY_KEY,emptyJourney} from '../docs/journey-saves.mjs';

assert.throws(()=>validateLayout({ice:[],layout:{gap:[1],gift:[7]}}));
assert.throws(()=>validateLayout({ice:[],layout:{portal:[1,1]}}));
for(const level of [21,26,36,41,56]){
 const s=createJourneyPuzzle(level),i=s.board.findIndex(t=>t.terrain);
 assert(i>=0&&validSnapshot(s));
 assert(!applyMove(s,i,i%6?i-1:i+1).valid);
 s.board[i].special='row';
 assert(!validSnapshot(s));
}
const gift=createJourneyPuzzle(36);
gift.board[2].color=-31;
assert(!validSnapshot(gift));
const locked=createJourneyPuzzle(41);
locked.missionCount++;
assert(!validSnapshot(locked));
const thick=createJourneyPuzzle(31);
assert.equal(thick.ice[14],2);
const boxes=createJourneyPuzzle(26);
assert.deepEqual(damage(boxes.board,[13],new Map()),[13,14]);
const vines=createJourneyPuzzle(56);
spread(vines,1);
assert.equal(vines.board.filter(t=>t.terrain==='vine').length,2);
const drift=(layout,empty,combo=1)=>{
 const s={board:Array.from({length:36},(_,i)=>({color:i%4,special:null}))},frame={delivered:[]};
 if(layout.gift)s.board[26]={color:-27,special:null,terrain:'gift'};
 if(layout.gap)s.board[14]={color:-15,special:null,terrain:'gap'};
 s.board[empty]=null;
 settle(s,{layout},()=>({color:1,special:null}),combo,frame);
 return frame;
};
assert.equal(drift({gap:[14]},20).from[20],8);
assert.deepEqual(drift({gift:[26]},32).delivered,[26]);
assert.equal(drift({portal:[1,4]},19).from[19],16);
assert.equal(drift({belt:[2]},0).from[12],17);
assert.equal(drift({belt:[2]},0,2).from[12],12);

const ids=[...avatarItems,...editionItems].map(i=>i.id);
assert.equal(new Set(ids).size,ids.length);
for(const i of editionItems){
 assert.equal(itemById(i.base)?.slot,i.slot,i.id);
 assert(i.reward?i.price===0:i.price>=300&&i.price<=500);
}
const outfit=id=>({top:id+'-top',bottom:id+'-skirt',shoes:id+'-shoe'});
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
const progress=emptyJourney(),region=chapters[0].id,prize=outfit(region);
assert(!buyAvatarItem(emptyAvatar(),prize.top).ok);
assert.equal((await purchaseAndWearAvatar(prize,storage)).reason,'locked');
for(const stars of [1,2,3]){
 for(const id of chapters[0].levelIds)progress.records[id]={stars,moves:2,score:400};
 const m=milestones(region,progress);
 assert.deepEqual([m.top,m.shoe,m.skirt,m.gold],[true,true,stars>=2,stars===3]);
 storage.setItem(JOURNEY_KEY,JSON.stringify(progress));
 const claim=await claimWardrobeRewards(Object.values(prize),storage);
 assert.equal(claim.ok,stars>=2);
 const result=await purchaseAndWearAvatar(prize,storage);
 assert.equal(result.ok,stars>=2);
 if(!result.ok)assert(!memory.has(AVATAR_KEY));
 else assert(validAvatar(result.value)&&avatarBalance(result.value)===100&&outfitEffect(result.value.equipped).full);
}
assert(!(await claimWardrobeRewards([region+'-gold'],{...storage,setItem(){throw Error('full');}})).ok);
assert(!JSON.parse(memory.get(AVATAR_KEY)).owned.includes(region+'-gold'));
assert((await claimWardrobeRewards([region+'-gold'],storage)).ok);
const saved=memory.get(AVATAR_KEY);
assert.equal((await purchaseAndWearAvatar({top:region+'-gold',bottom:'night-sky-skirt'},storage)).reason,'funds');
assert.equal(memory.get(AVATAR_KEY),saved);
assert(!(await purchaseAndWearAvatar({top:region+'-gold'},{...storage,setItem(){throw Error('full');}})).ok);
assert.equal(memory.get(AVATAR_KEY),saved);
let rich=emptyAvatar();
for(let i=1;i<=15;i++)rich=grantAvatarReward(rich,{kind:'journey',id:'journey:'+i,amount:80}).value;
for(const set of boutiques){
 storage.setItem(AVATAR_KEY,JSON.stringify(rich));
 const patch=outfit(set.id),price=set.prices.reduce((a,b)=>a+b);
 assert(price>=800&&price<=1200);
 const one=await purchaseAndWearAvatar({top:patch.top},storage);
 assert(one.ok&&!outfitEffect(one.value.equipped).full);
 for(let i=0;i<2;i++){
  const result=await purchaseAndWearAvatar(patch,storage);
  assert(result.ok&&validAvatar(result.value)&&outfitEffect(result.value.equipped).full);
  assert.equal(result.value.spent,price);
 }
}
console.log('Terrain, restoration, star milestones, atomic purchases and set effects PASS');
