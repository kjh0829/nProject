import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {period,trialOutfit,currentWeek,updateWeek,validRoutine} from '../docs/week-core.mjs';
import {emptyAvatar,validAvatar,avatarBalance} from '../docs/avatar-core.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {readAvatar,claimVisit,claimWeek,claimAvatarGame,purchaseAvatar,AVATAR_KEY} from '../docs/avatar-store.mjs';
import {bestHint,applyMove,createScorePuzzle} from '../docs/puzzle-core.mjs';
import {newQuestBoard} from '../docs/quest-saves.mjs';
import {questHour} from '../docs/quest-data.mjs';

const start=d=>new Date(2026,11,14+d,0,0,0).getTime();
assert.equal(period(start(7)).week,period(start(6)).week+7);
assert.equal(period(start(0)-1).day+1,period(start(0)).day);
const themes=new Set();
for(let i=0;i<5;i++){
 const trial=trialOutfit(period(start(7*i)).week);
 for(const [slot,id] of Object.entries(trial))assert.equal(itemById(id).slot,slot);
 themes.add(trial.top);
}
assert.equal(themes.size,5);
let v=emptyAvatar();
const action=(key,i)=>({key,...period(start(i))});
for(const d of [0,1,4,7,10,17,18]){
 const result=updateWeek(v,action('checkin',d),start(d));
 assert(result.ok&&validAvatar(result.value));
 assert.equal(result.points,d===18?50:10);
 v=result.value;
 assert(!updateWeek(v,action('checkin',d),start(d)).ok);
}
assert.equal(avatarBalance(v),210);
assert.equal(v.routine.total,7);
assert(!updateWeek(v,action('checkin',2),start(2)).ok);
assert(!updateWeek(v,action('checkin',19),start(20)).ok);
assert(!updateWeek(v,action('days',18),start(18)).ok);
assert(!validAvatar({...v,earned:0}));
assert(!validRoutine({...v.routine,paid:8}));
assert(!validRoutine({...v.routine,counts:[7,0,0]}));
assert(!validRoutine({...v.routine,trial:1}));
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,x)=>store.set(k,x)};
// The local attendance and UTC return clock share a single wallet write.
{
 const rows=new Map();let writes=0;
 const local={getItem:k=>rows.get(k)??null,setItem:(k,v)=>{rows.set(k,v);writes++;}};
 const visit=i=>claimVisit(local,()=>start(i));
 const first=await visit(0);
 assert.equal(first.value.welcomeLook,true);
 assert.equal(first.attendance,10);assert.equal(first.returnBonus,0);
 assert.equal((await visit(0)).attendance,0);assert.equal(writes,1);
 for(let i=1;i<6;i++)await visit(i);
 const old=readAvatar(local).value;
 Object.assign(old.fair,{pet:3,decor:2,unlocked:1023,style:3});
 rows.set(AVATAR_KEY,JSON.stringify(old));
 const seventh=await visit(12);
 assert.equal(seventh.attendance,50);assert.equal(seventh.returnBonus,40);
 assert.equal(seventh.value.earned,150);assert.equal(writes,7);
 assert.deepEqual([seventh.value.fair.pet,seventh.value.fair.decor,seventh.value.fair.style],[3,2,3]);
 assert.equal((await visit(12)).value.earned,150);assert.equal(writes,7);
 rows.set(AVATAR_KEY,'{invalid');
 assert.equal((await visit(13)).ok,false);assert.equal(writes,7);
}
const original=Date.now;
let now=start(0);
Date.now=()=>now;
function solve(state){
 while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
 assert.equal(state.status,'won');
 return state;
}
try{
 const quota={...storage,setItem(){throw Error('quota');}};
 assert(!(await claimWeek(action('checkin',0),quota)).ok);
 assert.equal(store.size,0);
 const wallet=()=>readAvatar(storage).value;
 for(const i of [0,1,2]){
  now=start(i);
  assert((await claimWeek(action('checkin',i),storage)).ok);
  assert(!(await claimWeek(action('checkin',i),storage)).ok);
 }
 for(let id=1;id<=3;id++){
  const game={kind:'quest',state:solve(newQuestBoard(id,questHour(now))),completedAt:now};
  assert((await claimAvatarGame(game,storage)).ok);
  assert((await claimAvatarGame(game,storage)).duplicate);
  assert.equal(wallet().routine.counts[1],id);
 }
 for(let i=0;i<2;i++){
  const game={kind:'score',state:solve(createScorePuzzle('week-'+i))};
  assert((await claimAvatarGame(game,storage)).ok);
  assert((await claimAvatarGame(game,storage)).duplicate);
  assert.equal(wallet().routine.counts[2],i+1);
 }
 assert.deepEqual(wallet().routine.counts,[3,3,2]);
 const before=avatarBalance(wallet());
 for(const key of ['days','quest','score']){
  assert.equal((await claimWeek(action(key,2),storage)).points,30);
  assert(!(await claimWeek(action(key,2),storage)).ok);
 }
 assert.equal(avatarBalance(wallet()),before+90);
 assert((await purchaseAvatar('hat-beret',storage)).ok);
 const saved=wallet();
 assert((await claimWeek({...action('trial',2),enable:true},storage)).ok);
 assert.deepEqual(wallet().owned,saved.owned);
 assert.deepEqual(wallet().equipped,saved.equipped);
 now=start(7);
 const next=currentWeek(wallet());
 assert.equal(next.paid,0);assert.equal(next.trial,false);
 assert.deepEqual(next.counts,[0,0,0]);
 assert(!(await claimWeek(action('days',2),storage)).ok);
 assert((await claimWeek(action('checkin',7),storage)).ok);
 assert.equal(wallet().routine.total,4);
 assert.equal(avatarBalance(wallet()),avatarBalance(saved)+10);
 const raw=store.get(AVATAR_KEY);
 now=start(8);
 assert(!(await claimWeek(action('checkin',8),quota)).ok);
 assert.equal(store.get(AVATAR_KEY),raw);
 store.set(AVATAR_KEY,'{damaged');
 assert(!(await claimWeek(action('checkin',8),storage)).ok);
 assert.equal(store.get(AVATAR_KEY),'{damaged');
}finally{Date.now=original;}
const updates=JSON.parse(readFileSync(new URL('../docs/updates.json',import.meta.url)));
assert(updates.length&&new Set(updates.map(u=>u.id)).size===updates.length);
for(const u of updates)for(const l of ['ko','en'])assert(u[l].length===2&&u[l].every(Boolean));
console.log('Daily, missed days, 7th stamp, 3 weekly claims, real payouts, trial rollover, storage errors and bilingual updates PASS');
