// Included by the tour suite in CI. All wallets here are in-memory fixtures.
import assert from 'node:assert/strict';
import {appendChapter,order,stageNumber,chapters,journeyLevels,journeyCatalog,currentLevel} from '../docs/campaign.mjs';
import {journeyMapState} from '../docs/journey-catalog.mjs';
import {createCampaignPuzzle,createTourPuzzle,validSnapshot,applyMove,bestHint,starsFor,configFor} from '../docs/puzzle-core.mjs';
import {validJourneySlot,saveJourney,readJourney,JOURNEY_KEY} from '../docs/journey-saves.mjs';
import {milestones,prizeLabels} from '../docs/stage-prizes.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {ensureAvatar,claimWardrobeRewards,claimAvatarGame} from '../docs/avatar-store.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
import {pack,verify} from '../docs/backup-core.mjs';

assert.equal(order.length,journeyLevels.length);
assert.equal(new Set(order).size,order.length);
assert.deepEqual(chapters.slice(0,20).map(c=>c.levelIds.length),
 Array.from({length:20},(_,i)=>i<4?5:i<8?7:i<14?8:10));
for(const chapter of chapters){
 for(const key of Object.keys(prizeLabels(chapter))){
  const item=itemById(chapter.id+'-'+key);
  assert.equal(item.reward,key);
  assert.equal(item.price,0);
 }
 assert.equal(chapter.lastLevel,chapter.levelIds.at(-1));
}
const old={records:{},slots:{}};
const record={stars:3,moves:2,score:400};
for(let i=1;i<=24;i++)old.records[i]=record;
assert.equal(currentLevel(old),101);
assert.equal(stageNumber(101),25);
assert.equal(journeyMapState(journeyCatalog,old).selected.id,101);
old.slots[25]={state:createTourPuzzle(25)};
assert.equal(currentLevel(old),25);
assert(validJourneySlot({state:createCampaignPuzzle(25),restart:{
 state:applyMove(old.slots[25].state,...bestHint(old.slots[25].state).pair).state}},25));
old.records[25]=record;
assert.equal(currentLevel(old),26);
assert(milestones('shell-bay',old).top);
assert(!milestones('shell-bay',old).runway);

const values=new Map();
const store={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
await ensureAvatar(store);
assert(!saveJourney({state:createCampaignPuzzle(101)},store));
const layouts=new Set(),records={},slots={};
let deliveries=0,guardians=0;
for(const [i,id] of order.entries()){
 const level=journeyLevels[id-1];
 assert.equal(stageNumber(id),i+1);
 let s=createCampaignPuzzle(id);
 assert.equal(configFor(s),level);
 const signature=JSON.stringify([s.board.length,level.ice,level.layout]);
 assert(!layouts.has(signature),'duplicate layout '+id);
 layouts.add(signature);
 assert(validSnapshot(s));
 if(level.inherit)assert.deepEqual(s.board,createTourPuzzle(id).board);
 if(level.delivery)assert(!s.board.some(t=>t.terrain==='gift'));
 let before;
 while(s.status==='playing'){
  before=s;
  s=applyMove(before,...bestHint(before).pair).state;
  assert(validSnapshot(s),'stage '+id+' turn '+s.turns.length);
  if(level.delivery&&before.cleared<level.ice.length&&s.cleared===level.ice.length){
   deliveries++;
   assert.equal(s.board.filter(t=>t.terrain==='gift').length,level.mission.target);
   assert.equal(s.missionCount,0);
   assert(validJourneySlot({state:s,undo:before},id));
  }
  if(before.missionCount<level.phaseAt&&s.missionCount>=level.phaseAt){
   guardians++;
   assert.equal(s.missionCount,level.phaseAt);
   assert(level.phaseBoxes.every(i=>s.board[i].terrain==='box'));
   assert(validJourneySlot({state:s,undo:before},id));
  }
 }
 assert.equal(starsFor(s),3,'three-star route '+id);
 records[id]={stars:3,score:s.score,moves:s.turns.length};
 slots[id]={state:s,undo:before};
}
assert.equal(deliveries,journeyLevels.filter(l=>l.delivery).length);
assert.equal(guardians,chapters.length);
values.set(JOURNEY_KEY,JSON.stringify({version:1,records,slots}));
assert(readJourney(store).writable);
const newItems=['aurora-spotlight','aurora-runway'];
assert((await claimWardrobeRewards(newItems,store)).ok);
const game={state:slots[101].state,kind:'journey'};
assert((await claimAvatarGame(game,store)).ok);
assert((await claimAvatarGame(game,store)).duplicate);
assert.equal((await verify(await pack(readSlots(store)))).points,180);

const fixture={chapters:[...chapters],levels:[...journeyLevels]};
const pack21={id:'mock',motif:'mock',icon:'+',color:'#997755',name:'Mock',
 levels:[101,102,109,110,75].map((id,i)=>({...journeyLevels[id-1],id:order.length+i+1}))};
appendChapter(fixture,pack21);
assert.equal(fixture.chapters.at(-1).firstLevel,order.length+1);
assert.throws(()=>appendChapter(fixture,pack21));
console.log(order.length+' stages, '+deliveries+' deliveries, '+guardians+' guardian phases, rewards and full backup PASS');

// The atelier pass only changes new runs. Preserve every move, board and
// target of the old revision when resuming, undoing or restoring a backup.
for(const id of [6,7,8,9,11,12,13,14,16,17,18,19]){
 const original=createTourPuzzle(id);
 const resumed=applyMove(original,...bestHint(original).pair).state;
 const next=createCampaignPuzzle(id);
 assert(validJourneySlot({state:resumed,undo:original},id));
 assert.equal(configFor(resumed),configFor(original));
 assert(configFor(original).target<configFor(next).target);
 assert.deepEqual(next.board,original.board);
 assert.equal(next.rng,original.rng);
}
assert(order.slice(5,20).filter(id=>records[id].moves<=5).length<=3);
