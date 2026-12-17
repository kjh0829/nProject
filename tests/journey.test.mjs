import assert from 'node:assert/strict';
import {createCampaignPuzzle,createJourneyPuzzle,applyMove,bestHint,validSnapshot,starsFor} from '../docs/puzzle-core.mjs';
import {journeyLevels,order,nextJourneyLevel} from '../docs/campaign.mjs';
import {JOURNEY_KEY,readJourney,saveJourney,unlockedLevel} from '../docs/journey-saves.mjs';
import {validSlot} from '../docs/puzzle-saves.mjs';
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
assert.equal(saveJourney({state:createJourneyPuzzle(2)},storage),false);
// Follow the current map, including old saves between the new stops.
for(const id of order){
 const make=id<=100?createJourneyPuzzle:createCampaignPuzzle;
 let state=make(id),undo=null;
 assert(validSnapshot(state));
 assert.deepEqual(state,make(id));
 assert(!validSlot({key:'stage-1',state}));
 assert.equal(unlockedLevel(readJourney(storage).value),id);
 while(state.status==='playing'){
  const pair=bestHint(state).pair,turn=applyMove(state,...pair);
  assert.deepEqual(turn,applyMove(state,...pair));
  undo=state;state=turn.state;
  assert(validSnapshot(state));
  assert(saveJourney({state,undo,restart:null},storage));
  assert.equal(unlockedLevel(readJourney(storage).value),state.status==='won'?(nextJourneyLevel(id)??id):id);
 }
 assert.equal(state.status,'won','solvable level '+id);
 assert(starsFor(state)>=1);
 assert(saveJourney({state,undo},storage));
 assert.equal(readJourney(storage).value.records[id].stars,starsFor(state));
}
assert.equal(Object.keys(readJourney(storage).value.records).length,journeyLevels.length);
const complete=memory.get(JOURNEY_KEY);assert(!validSnapshot({...createJourneyPuzzle(1),level:99}));
memory.set(JOURNEY_KEY,'{broken');assert(!readJourney(storage).writable);assert(!saveJourney({state:createJourneyPuzzle(1)},storage));assert.equal(memory.get(JOURNEY_KEY),'{broken');memory.set(JOURNEY_KEY,complete);
assert(!saveJourney({state:createJourneyPuzzle(1)}, {...storage,setItem(){throw Error('quota');}}));assert.equal(memory.get(JOURNEY_KEY),complete);
assert(!readJourney({getItem(){throw Error('blocked')}}).writable);
console.log('Journey: original and inserted levels solvable, goals, sequential unlocks, isolated snapshots, stars, replay and corrupt/quota/blocked storage PASS');

const mission=createJourneyPuzzle(16);assert(!validSnapshot({...mission,missionCount:-1}));assert(!validSnapshot({...mission,missionCount:undefined}));assert(!validSnapshot({...mission,collected:999,status:"won"}));
