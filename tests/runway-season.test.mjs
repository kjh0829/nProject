import assert from 'node:assert/strict';
import {openDatabase} from '../server/database.mjs';
import {metric,stats} from '../server/analytics.mjs';
import {settle,seasonView,participate} from '../server/season.mjs';
import {balance,recordScore} from '../server/account.mjs';
import {calendar} from '../docs/fair-core.mjs';
import {order,stageNumber} from '../docs/campaign.mjs';
import {applyMove,createCampaignPuzzle,bestHint,useHint,starsFor,validSnapshot,configFor} from '../docs/puzzle-core.mjs';
import {freeTrack,nextOutfit} from '../docs/runway-progress.mjs';
import {cast} from '../docs/arena.mjs';

const db=openDatabase(':memory:'),{day,season}=calendar();
for(const id of order)for(const kind of ['start','retry','won','lost','leave'])metric(db,'fixture',day,{event:'count',kind,label:String(id)});
for(const id of ['01','1000','0','1.0','-1','undefined'])assert.throws(()=>metric(db,'fixture',day,{event:'count',kind:'won',label:id}));
const seen=stats(db).counts;
assert.equal(seen.length,order.length*5);
assert(seen.every(row=>row.stage===stageNumber(Number(row.label))));
assert.equal(seen.find(x=>x.label==='101').stage,25);
assert.throws(()=>metric(db,'fixture',day,{event:'pulse',region:'xx'}));
const now=Date.now();
for(let i=0;i<2;i++)metric(db,'fixture',day,{event:'pulse',region:'KR'},now);
metric(db,'old',day,{event:'pulse'},now-130000);
assert.equal(stats(db).live,1);
assert.equal(stats(db).hours.reduce((sum,r)=>sum+r.n,0),2);
assert.equal(stats(db).countries.find(r=>r.region==='KR').n,1);
metric(db,'fixture',day,{event:'remove'});
assert.equal(stats(db).live,0);
assert.equal(stats(db).counts.length,0);
assert(!stats(db).countries.some(c=>c.region==='KR'));

const winter=calendar(Date.UTC(2026,11,1)).season;
assert.equal(seasonView(db,'test',winter).ends,Date.UTC(2027,2,1));
assert.equal(seasonView(db,'test',winter-1).ends,Date.UTC(2026,11,1));
const a={id:'a',style:'A'},b={id:'b',style:'B'},c={id:'c',style:'C'};
function enter(user,action,other){
 participate(db,user,season,{season,action,other},assert.ok);
}
for(const user of [a,b,c]){
 db.prepare('INSERT INTO players(id,identity) VALUES(?,?)').run(user.id,user.id);
 enter(user,'join');enter(user,'enter');
}
recordScore(db,'a',day,55);recordScore(db,'a',day,15);recordScore(db,'b',day,22);
assert.throws(()=>enter(a,'vote','a'));
enter(a,'vote','c');enter(a,'vote','b');enter(a,'vote','b');
assert.equal(seasonView(db,'a',season).style[0].points,1);
assert.equal(seasonView(db,'a',season).score[0].points,55);
enter(c,'withdraw');
assert.throws(()=>enter(a,'vote','c'));
settle(db,season);assert.equal(balance(db,'a'),1);
settle(db,season+1);settle(db,season+1);
assert.equal(balance(db,'a'),6);assert.equal(balance(db,'b'),9);
assert.equal(db.prepare('SELECT count(*) n FROM ballots').get().n,0);
db.close();
const progress={slots:{},records:{}};
assert.equal(nextOutfit(progress).item.id,'citrus-lane-shoe');
progress.records={1:{stars:3},2:{stars:2}};
assert.equal(nextOutfit(progress).item.id,'citrus-lane-skirt');
assert.equal(freeTrack({claims:{one:{kind:'score'},two:{kind:'journey'}}}).finishes,1);
for(const id of [1,6]){
 let s=createCampaignPuzzle(id);
 useHint(s);useHint(s);
 assert(!s.assisted);
 s=applyMove(s,...bestHint(s).pair).state;
 useHint(s);
 while(s.status==='playing')s=applyMove(s,...bestHint(s).pair).state;
 assert.equal(starsFor(s),id===1?3:2);
 assert(validSnapshot(s));
}
const oldBoss=createCampaignPuzzle(35);
 delete oldBoss.arena;
 assert(validSnapshot(oldBoss));
 const original=createCampaignPuzzle(6);
 useHint(original,true);
 assert(original.assisted&&validSnapshot(original));
 assert(!validSnapshot({...original,arena:1}));
 assert(!validSnapshot({...original,hintTurn:-1}));
 for(const id of [25,35,40]){
 const s=createCampaignPuzzle(id);s.turns=[1,1,1];
 const board=JSON.stringify(s.board);
 cast(s,configFor(s),()=>true);
 if(id===25)assert(s.ice.includes(2));
 if(id===35)assert(s.board.some(t=>t.terrain==='vine'));
 if(id===40)assert.notEqual(JSON.stringify(s.board),board);
}
console.log('Stage IDs, opt-in presence, contest ballot changes, season payout, hints, arena, outfits and free ranks PASS');

const {forecast}=await import('../docs/arena.mjs');
const {weakPoints}=await import('../docs/puzzle-terrain.mjs');
const {matchGroups}=await import('../docs/puzzle-core.mjs');
for(const id of [25,30,35,40,100]){
 let s=createCampaignPuzzle(id);
 const config=configFor(s);
 assert.equal(s.arena,2);
 assert(!validSnapshot({...s,arena:3}));
 const legacy={...s,arena:1};
 assert(validSnapshot(legacy));
 assert.equal(forecast(legacy,config),null);
 while(s.status==='playing'){
  const copy=structuredClone(s),warning=forecast(s,config);
  assert.deepEqual(forecast(copy,config),warning);
  const move=applyMove(s,...bestHint(s).pair);
  assert.deepEqual(s,copy);
  const frame=move.frames.at(-1);
  if(frame.affected)assert.deepEqual(frame.affected,warning.cells);
  if(warning&&warning.kind!==3){
   const blocked=structuredClone(s),frames=[{clear:[warning.cells[0]]}];
   assert.equal(cast(blocked,config,()=>true,s,frames),undefined);
   assert(frames[0].blocked);
   assert.deepEqual(blocked,s);
  }
  if(warning?.kind===3){
   const failed=structuredClone(s);
   assert.equal(cast(failed,config,()=>false,s),undefined);
   assert.deepEqual(failed,s);
  }
  if(id===30)assert(weakPoints(config,s.turns.length,s.missionCount,2).length);
  assert(!matchGroups(move.state.board).length&&validSnapshot(move.state));
  s=move.state;
 }
}
console.log('Forecast cells, guarded attacks, legacy snapshots and stable rows PASS');
