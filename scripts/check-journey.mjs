// Synthetic play is a tuning tool, never a measure of user success.
import assert from 'node:assert/strict';
import {journeyLevels as campaign,order,stageNumber} from '../docs/campaign.mjs';
import {tourDesigns} from '../docs/journey-designs.mjs';
import {createCampaignPuzzle,createTourPuzzle,applyMove,bestHint,legalMoves,validSnapshot,starsFor} from '../docs/puzzle-core.mjs';
const current=process.argv.includes('--campaign');
const journeyLevels=current?order.map(id=>campaign[id-1]):tourDesigns;
const start=current?createCampaignPuzzle:createTourPuzzle;
const samples=Number(process.env.SAMPLES||12);
function solve(id,hints,i){
 let s=start(id),seed=id*65536+i;
 let combos=0;
 while(s.status==='playing'){
  const choices=legalMoves(s.board);
  assert(choices.length,'no moves at '+id);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const pair=hints?bestHint(s).pair:choices[Math.floor(seed/4294967296*choices.length)];
  const turn=applyMove(s,...pair);
  assert(turn.valid);
  s=turn.state;combos+=turn.frames.length;
  assert(validSnapshot(s),'invalid save at '+id+' move '+s.turns.length);
 }
 return {won:s.status==='won',used:s.turns.length,stars:starsFor(s),combos};
}
assert(journeyLevels.length>=100);
assert(Number.isInteger(samples)&&samples>0);
const report=[];
const layouts=new Map();
const shapes=new Set();
function checkDiversity(level,index){
 const {id,size=36,shape='square',layout={},ice}=level;
 const cells=['gap','gift','box','lock','thick','portal','belt','boss','vine']
  .map(key=>[...(layout[key]||[])].sort((a,b)=>a-b));
 const key=JSON.stringify([size,cells,[...ice].sort((a,b)=>a-b)]);
 assert(!layouts.has(key),'Repeated layout at '+id+' and '+layouts.get(key));
 layouts.set(key,id);
 if(index>0)assert.notEqual(shape,journeyLevels[index-1].shape||'square','Consecutive outline at '+id);
 shapes.add(shape);
}
journeyLevels.forEach(checkDiversity);
for(const config of journeyLevels){
 const hint=solve(config.id,true,0);
 assert(hint.won,'unreachable via hints '+config.id);
 if(config.layout)assert.equal(hint.stars,3,'three stars not demonstrated '+config.id);
 const trials=Array.from({length:samples},(_,i)=>solve(config.id,false,i));
 report.push([...(current?[stageNumber(config.id)]:[]),config.id,config.moves,hint.used,hint.stars,trials.filter(t=>t.won).length,samples]);
}
assert(shapes.size>=20);
console.log((current?'stage,':'')+'level,limit,hint_moves,hint_stars,random_wins,trials');
for(const line of report)console.log(line.join(','));
