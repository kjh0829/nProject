// Included by the tour suite in CI. All wallets here are in-memory fixtures.
import assert from 'node:assert/strict';
import {appendChapter,campaignV4,order,stageNumber,chapters,journeyLevels,journeyCatalog,currentLevel} from '../docs/campaign.mjs';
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


// Keep the pre-calibration edition playable, including an undo after
// resuming a v4 board and a restart whose new board uses the v5 rules.
const byNumber=n=>journeyLevels[order[n-1]-1];
const expected={
 25:[24,75],27:[28,95],62:[22,90],69:[26,60],74:[24,55],
 75:[22,74],76:[26,75],77:[26,89],105:[28,48],149:[26,86]
};
for(const [stage,pair] of Object.entries(expected)){
 const level=byNumber(stage);
 assert.deepEqual([level.moves,level.target],pair);
}
assert.equal(byNumber(25).mission.target,1);
assert.equal(campaignV4[100].mission.target,2);
assert.equal(byNumber(27).mission.target,26);
assert.equal(byNumber(69).ice.length,4);
assert.equal(byNumber(105).layout.thick.length,1);
assert.equal(byNumber(44).mission.kind,'lightning');
assert.equal(byNumber(109).mission.kind,'activate');
for(const start of [42,107]){
 assert.deepEqual([0,1,2,3,4].map(offset=>byNumber(start+offset).mission.kind==='gift'),[true,true,false,true,true]);
 assert(byNumber(start+4).delivery);
}
const endings=new Set(),rows=new Set();
for(const chapter of chapters.slice(14,20)){
 const arc=chapter.levelIds.slice(-6).map(id=>journeyLevels[id-1]);
 const row=arc[2].layout.belt[0];
 assert(arc[2].ice.some(i=>Math.floor(i/7)===row));
 rows.add(row);
 endings.add(arc.map(c=>c.mission?.kind||(c.layout.belt?'belt':'portal')).join(','));
}
assert.equal(endings.size,6);
assert.equal(rows.size,6);
const oldSlots={};
for(const {id} of journeyLevels.filter(c=>c.revision===5)){
 const initial=createCampaignPuzzle(id,4),next=createCampaignPuzzle(id);
 assert.equal(initial.revision,4);
 assert.equal(next.revision,5);
 assert.equal(configFor(initial),campaignV4[id-1]);
 assert(!validSnapshot({...next,revision:4}));
 assert(!validSnapshot({...initial,revision:5}));
 assert(!validSnapshot({...next,revision:6,seed:'score-journey-v6-'+id}));
 const step=applyMove(initial,...bestHint(initial).pair).state;
 const resumed=JSON.parse(JSON.stringify(step));
 assert(validJourneySlot({state:resumed,undo:initial},id));
 assert(!validJourneySlot({state:resumed,undo:next},id));
 oldSlots[id]={state:next,restart:{state:resumed,undo:initial}};
 assert(validJourneySlot(oldSlots[id],id));
 let legacy=resumed;
 while(legacy.status==='playing'){
  legacy=applyMove(legacy,...bestHint(legacy).pair).state;
  assert(validSnapshot(legacy));
 }
 assert.equal(starsFor(legacy),3);
 if(id===101)assert((await claimAvatarGame({state:legacy,kind:'journey'},store)).duplicate);
}
assert(!validSnapshot({...createCampaignPuzzle(6),revision:5,seed:'score-journey-v5-6'}));
values.set(JOURNEY_KEY,JSON.stringify({version:1,records,slots:oldSlots}));
const mixed=await pack(readSlots(store));
assert.equal((await verify(mixed)).points,180);
const restored=readJourney({getItem:k=>mixed.slots[k]});
assert(restored.writable);
assert.deepEqual(restored.value.slots,JSON.parse(JSON.stringify(oldSlots)));
console.log(Object.keys(oldSlots).length+' v4/v5 boards, undo, retry, backup, unique arcs and one reward per ID PASS');
