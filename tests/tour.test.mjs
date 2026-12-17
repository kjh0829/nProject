import './campaign-check.mjs';
import assert from 'node:assert/strict';
import {createJourneyPuzzle,createTourPuzzle,applyMove,bestHint,configFor,validSnapshot} from '../docs/puzzle-core.mjs';
import {tourDesigns} from '../docs/journey-designs.mjs';
import {validJourneySlot} from '../docs/journey-saves.mjs';
import {weakPoints,hitGuardian} from '../docs/puzzle-terrain.mjs';
import {albumFor} from '../docs/lookbook-core.mjs';
import {recent,record} from '../docs/play-stats.mjs';
import {period} from '../docs/week-core.mjs';
const patterns=new Set();
let bosses=0,relief=0;
for(const config of tourDesigns){
 const id=config.id,old=createJourneyPuzzle(id),fresh=createTourPuzzle(id);
 assert.deepEqual(old.board,fresh.board);
 assert.equal(old.rng,fresh.rng);
 assert.equal(configFor(fresh),config);
 assert(fresh.moves>=old.moves);
 if(fresh.moves>old.moves)relief++;
 for(const state of [old,fresh]){
  const after=applyMove(state,...bestHint(state).pair).state;
  assert(validJourneySlot({state:after,undo:state},id));
  if(config.revision===3)assert(!validSnapshot({...state,revision:state.revision===3?2:3}));
 }
 if(!config.layout?.boss)continue;
 bosses++;
 patterns.add(config.pattern);
 for(let turn=0;turn<4;turn++){
  const marked=weakPoints(config,turn);
  assert(marked.length);
  assert.notDeepEqual(marked,weakPoints(config,turn+1));
  for(const at of marked){
   assert(fresh.board[at].color>=0);
   const s=structuredClone(fresh);s.turns=Array(turn).fill(1);
   assert.equal(hitGuardian(s,config,[at]),2);
   s.missionCount=config.mission.target-1;
   assert.equal(hitGuardian(s,config,[at]),1);
   assert.equal(hitGuardian(s,config,[at]),0);
   const v2=structuredClone(old);
   assert.equal(hitGuardian(v2,configFor(old),[at]),1);
  }
 }
}
assert.deepEqual([bosses,patterns.size,relief],[20,4,12]);
const sets=albumFor({owned:[]}).rows;
assert.equal(sets.length,30);
for(const [tier,count] of [0,1,3,10,30].entries()){
 const owned=sets.slice(0,count).flatMap(r=>r.set.pieces.map(p=>p.id));
 const album=albumFor({owned});
 assert.deepEqual([album.total,album.tier],[count,tier]);
}
for(let month=0;month<12;month++){
 const featured=albumFor({owned:[]},month).rows.filter(r=>r.featured);
 assert.equal(featured.length,1);
 const owned=featured[0].set.pieces.map(p=>p.id);
 assert(albumFor({owned},month).seasonal);
 assert(!albumFor({owned:owned.slice(1)},month).seasonal);
}
assert.deepEqual(recent({1:{},2:{},8:{},9:{}},8),{2:{},8:{}});
let text=null;
globalThis.localStorage={getItem:()=>text,setItem:(_,v)=>{text=v;}};
record({mode:'journey',status:'won'});
assert.equal(text,null);
text='{}';
for(const status of ['playing','won','lost'])record({mode:'journey',level:5,status});
const day=JSON.parse(text)[period().day];
assert.deepEqual(day.journey,{moves:3,won:1,lost:1});
assert.equal(day.failed[5],1);
console.log('Journey revisions, guardian phases, set rewards and opt-in totals PASS');
