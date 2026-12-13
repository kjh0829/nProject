import assert from 'node:assert/strict';
import {grid} from '../docs/puzzle-grid.mjs';
import {trails,pinPlacement} from '../docs/journey-routes.mjs';
import {designs} from '../docs/journey-designs.mjs';
import {createJourneyPuzzle,createClassicJourneyPuzzle,applyMove,bestHint,validSnapshot,adjacent,legalMoves,configFor} from '../docs/puzzle-core.mjs';
import {hitGuardian,validateLayout} from '../docs/puzzle-terrain.mjs';
import {resolveSpecials,specialBirths} from '../docs/puzzle-specials.mjs';
import {readJourney,JOURNEY_KEY,saveJourney,emptyJourney} from '../docs/journey-saves.mjs';
import {avatarGameReceipt} from '../docs/avatar-reward-core.mjs';

for(const size of [25,36,48,49]){
 const {cols,rows}=grid(size);
 assert(!adjacent(cols-1,cols,size));
 assert(adjacent(0,cols,size));
 const b=Array.from({length:size},(_,i)=>({color:i%4,special:null}));
 for(const [kind,total] of [['col',rows],['row',cols],['bomb',4]]){
  b[size-1].special=kind;
  const {hits}=resolveSpecials(b,[size-1],null);
  assert.equal(hits.length,total);
  assert(hits.every(i=>i>=0&&i<size));
 }
 b[size-1].special=b[size-2].special='rainbow';
 assert.equal(resolveSpecials(b,[],[size-2,size-1]).hits.length,size);
 const line=[0,cols,cols*2,cols*3];
 assert.equal(specialBirths(b,[line],0,cols,true).get(cols),'col');
}
assert.equal(new Set(trails.map(([,points])=>JSON.stringify(points))).size,20);
for(const [,points] of trails)for(let i=0;i<points.length;i++)assert.notEqual(pinPlacement(points,i),'compact');
assert.throws(()=>validateLayout({size:25,ice:[],layout:{gap:[25]}}));
assert.throws(()=>validateLayout({size:48,ice:[],layout:{boss:[5,6,11,12]},mission:{kind:'boss'}}));
const progress=emptyJourney();
for(const d of designs.slice(0,100)){
 const old=createClassicJourneyPuzzle(d.id);
 const turn=applyMove(old,...bestHint(old).pair);
 assert(validSnapshot(turn.state));
 progress.slots[d.id]={state:turn.state,undo:old};
 progress.records[d.id]={moves:configFor(old).moves,stars:2,score:123};
 const s=createJourneyPuzzle(d.id);
 assert(validSnapshot(s));
 assert.equal(configFor(s).id,d.id);
 assert.equal(!!d.layout?.boss,d.id%5===0);
 assert.equal(s.board.length,d.size||36);
 if(d.revision){
  assert(!validSnapshot({...s,revision:undefined}));
  assert(!validSnapshot({...s,board:s.board.slice(1)}));
 }
 for(const [a,b] of legalMoves(s.board)){
  const next=applyMove(s,a,b);
  assert(next.valid&&validSnapshot(next.state),'initial swap '+d.id+' '+a+' '+b);
 }
 if(!d.layout?.boss)continue;
 const anchor=d.layout.boss[0];
 const hit=structuredClone(s);
 assert.equal(hitGuardian(hit,d,[anchor-1]),1);
 assert.equal(hitGuardian(hit,d,[anchor,anchor+1]),2);
 const broken=structuredClone(s);
 broken.board[anchor]={color:0,special:null};
 assert(!validSnapshot(broken));
 let won=s;
 while(won.status==='playing')won=applyMove(won,...bestHint(won).pair).state;
 assert.equal(won.status,'won');
 assert.equal(won.missionCount,d.mission.target);
 assert(!won.board.some(t=>t.terrain==='boss'));
 assert.equal(avatarGameReceipt({kind:'journey',state:won}).id,'journey:'+d.id);
}
let saved=JSON.stringify(progress);
const storage={getItem:key=>key===JOURNEY_KEY?saved:null,setItem:(k,v)=>{saved=v;}};
assert.deepEqual(readJourney(storage).value,progress);
const current=createJourneyPuzzle(15),backup=progress.slots[15];
assert(saveJourney({state:current,undo:null,restart:backup},storage));
const mixed=readJourney(storage);
assert(mixed.writable);
assert.deepEqual(mixed.value.slots[15].restart,backup);
assert.deepEqual(mixed.value.records,progress.records);
assert(saveJourney(backup,storage));
assert.deepEqual(readJourney(storage).value,progress);
console.log('Four grids, legacy saves for 100 stages, mixed restart, 20 guardians and special bounds PASS');
