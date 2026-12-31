import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {service} from '../server/service.mjs';
import {order,chapters,journeyLevels,stageNumber} from '../docs/campaign.mjs';
import {applyMove,createCampaignPuzzle,bestHint} from '../docs/puzzle-core.mjs';
import {startRound,advance,pairs,calendar,currentFair} from '../docs/fair-core.mjs';
import {dressCode} from '../docs/runway-core.mjs';
import {personalRoute,regionalGoals} from '../docs/solo-goals.mjs';
import {collectionGoal} from '../docs/member-wish.mjs';
import {avatarBalance,emptyAvatar} from '../docs/avatar-core.mjs';

const origin='https://test.example',day=86400000;
test('a shop wish follows the active offer, stock, ownership and model',t=>{
 const v=emptyAvatar(),id='rose-silk-top';
 v.collection={...v.collection,wish:id};
 const list={[id]:240};
 const old=globalThis.runway;
 t.after(()=>{if(old===undefined)delete globalThis.runway;else globalThis.runway=old;});
 globalThis.runway={pricing:{list}};
 const view=()=>collectionGoal(v,{records:{}});
 assert.equal(view().price,240);
 assert.equal(view().need,240-avatarBalance(v));
 list[id]=null;
 assert.equal(view().need,null);
 list[id]=300;
 assert.equal(view().price,300);
 assert.equal(collectionGoal({...v,body:'male'},{records:{}}),null);
 assert.equal(collectionGoal({...v,owned:[...v.owned,id]},{records:{}}),null);
 v.collection.wish=null;
 assert.equal(view(),null);
});
function journey(level){
 let state=createCampaignPuzzle(level);
 const swaps=[];
 while(state.status==='playing'){
  const pair=bestHint(state).pair;
  swaps.push(pair);
  state=applyMove(state,...pair).state;
 }
 assert.equal(state.status,'won');
 return {kind:'journey',state:{seed:state.seed,score:state.score,level,swaps,run:randomUUID()}};
}
function startClient(t){
 const api=service({path:':memory:',origin,cloud:true,login:{},env:{MEMBER_MODE:'preview',COMMUNITY:'on',ANALYTICS:'off'}});
 t.after(()=>api.close());
 let cookie='',owner;
 async function call(path,data,params){
  const response=await api.call({path,headers:{cookie,origin,'content-type':'application/json'},
   method:data?'POST':'GET',raw:Buffer.from(JSON.stringify(data||{})),query:new URLSearchParams(params)});
  if(response.headers?.['Set-Cookie'])cookie=response.headers['Set-Cookie'].split(';')[0];
  return response.body;
 }
 const profile=async()=>{const m=(await call('profile')).member;owner=m.owner;return m;};
 const wallet=async(action,...args)=>{
  const member=await profile();
  const result=await call('wallet',{owner,rev:member.rev,action,args});
  assert.ok(result.ok,action+' '+result.reason);
  return result;
 };
 return {call,profile,wallet,weekly:()=>call('covers',{owner,action:'weekly'})};
}
function daily(){
 let r=startRound('daily',calendar().day);
 while(r.status==='playing')r=advance(r,...pairs(r)[0]).next;
 return {type:'round',mode:'daily',key:r.key,path:r.path};
}

// Synthetic functional rehearsal only. No tester subjects or inferred retention.
test('10 isolated players from day 0 through day 7 · personal goals, private tokens and saves',async t=>{
 const start=(3000*7-3)*day+3600000;
 let now=start;
 const real=Date.now;
 t.after(()=>{Date.now=real;});Date.now=()=>now;
 const first=order.slice(0,2).map(journey);
 const rounds=Array.from({length:8},(_,d)=>{now=start+d*day;return daily();});
 for(let n=0;n<10;n++){
  now=start;
  const c=startClient(t);
  const login={name:'solo_'+n,password:randomUUID()};
  await c.call('register',login);
  const {owner,admin}=await c.profile();
  assert(!admin);
  await c.wallet('claimVisit');
  if(n%2)await c.wallet('switchModel','male');
  for(const round of first)await c.wallet('claimAvatarGame',round);
  const item=(n%2?'m-':'')+'citrus-lane-shoe';
  await c.wallet('claimWardrobeRewards',[item]);
  await c.wallet('wearPrize',item);
  const code=dressCode((await c.profile()).value);
  await c.wallet('setDyes',Object.fromEntries(code.rules.map(({slot,index})=>[slot,index])));
  await c.wallet('saveLook',0,'First look',{});
  const before=(await c.profile()).value;
  const stamp=()=>c.wallet('earnStamp',code.day);
  if(n%2)await stamp();
  for(let d=0;d<8;d++){
   now=start+d*day;
   if(d===7)await c.call('login',login);
   const play=async()=>c.wallet('saveFair',{...rounds[d],serial:(await c.profile()).value.fair.serial});
   const done=await play();assert.equal(done.dailyToken,1);
   assert.equal((await play()).dailyToken,undefined);
   if(d===0){
    if(!(n%2))await stamp();
    const style=await c.weekly();
    assert(style.stamped&&style.played);assert.deepEqual(style.history,[3000]);
   }
   if(d===4)await c.call('exchange',{owner});
   assert.equal((await c.call('club')).stars,d+1-(d>=4?5:0));
   assert.equal((await c.call('community',null,{section:'ranks',period:'day'})).count,0);
  }
  const next=await c.weekly();
  assert.equal(next.kind,'score');assert.deepEqual(next.history,[3000]);
  assert(!next.played&&!next.stamped);
  const after=(await c.profile()).value;
  for(const key of ['owned','dyes','collection','equipped','partner','choices'])assert.deepEqual(after[key],before[key]);
  // Opt-in at a later time never adds a second daily receipt.
  assert.equal((await c.call('score',rounds.at(-1))).added,0);
  assert.equal((await c.call('club')).stars,3);
 }
});
test('personal goals point to playable stages and preserve old completions',()=>{
 const progress={records:{},slots:{}},wallet=emptyAvatar();
 const start=regionalGoals(progress);
 assert.equal(start.length,6);assert(start.every(g=>!g.accessible&&!g.done));
 assert.equal(personalRoute(progress,wallet,5).upcoming,order[0]);
 for(const id of order)progress.records[id]={stars:3,moves:10,score:25000};
 const copy=structuredClone(progress);
 const finished=regionalGoals(progress);
 assert(finished.every(g=>g.accessible&&g.done));
 assert.equal(new Set(finished.map(g=>g.stage)).size,6);
 assert.deepEqual(personalRoute(progress,wallet,7),{upcoming:undefined,pending:true,goal:{id:order[7],score:25000}});
 assert.deepEqual(progress,copy);
 for(const {id,goal,metric} of finished){
  progress.records[id][metric]=metric==='moves'?goal+1:goal-1;
 }
 assert(regionalGoals(progress).every(g=>!g.done));
 const daily=finished.map((_,d)=>personalRoute(progress,wallet,d).goal.contract?.id);
 assert.deepEqual(daily,finished.map(g=>g.id));
});

test('nearest outfit counts fresh clears and incremental replay stars without rewriting old progress',async()=>{
 const {chapters}=await import('../docs/campaign.mjs');
 const {nextOutfit,pendingOutfit}=await import('../docs/runway-progress.mjs');
 const aurora=chapters.find(c=>c.id==='aurora');
 const progress={records:{},slots:{}};
 const wallet=emptyAvatar();
 for(const id of aurora.levelIds.slice(0,4))progress.records[id]={stars:3};
 const before=structuredClone(progress);
 const level=aurora.levelIds[4];
 const target=nextOutfit(progress,level);
 assert.equal(target.item.id,'aurora-gold');
 assert.equal(target.target-target.done,3);
 assert.equal(pendingOutfit(progress,wallet,level).item.id,'aurora-shoe');
 assert.deepEqual(progress,before);
 const first=chapters[0];
 for(const id of first.levelIds.slice(0,4))progress.records[id]={stars:1};
 assert.equal(nextOutfit(progress,5).item.id,'citrus-lane-shoe');
 progress.records[2].stars=2;
 // Five earned stars. A last clear takes one round, another five stars need two.
 assert.equal(nextOutfit(progress,5).item.id,'citrus-lane-top');
 progress.records[5]={stars:2};
 progress.records[1].stars=2;
 const replay=nextOutfit(progress,5);
 assert.equal(replay.item.id,'citrus-lane-skirt');
 assert.equal(replay.target-replay.done,2);
 for(const id of first.levelIds)progress.records[id].stars=3;
 assert.equal(nextOutfit(progress,5),null);
 const expanded=chapters.find(c=>c.levelIds.length>c.legacy.length);
 const old={records:{},slots:{[expanded.lastLevel]:{}}};
 for(const id of expanded.legacy.slice(0,-1))old.records[id]={stars:3};
 const original=nextOutfit(old,expanded.lastLevel);
 assert.equal(original.item.id,expanded.id+'-top');
 assert.equal(original.target-original.done,1);
});

test('23/24 pinned jacket finds the closest replay, stops at a server-confirmed choice, and preserves both models',()=>{
 const progress={records:{},slots:{}};
 const wallet={...emptyAvatar(),body:'male',collection:{wish:'m-aurora-spotlight-theme'}};
 for(const id of order)progress.records[id]={stars:3,moves:6,score:25000};
 const snow=chapters.find(c=>c.id==='aurora');
 for(const id of snow.levelIds.slice(1,8))progress.records[id]={stars:2,moves:22,score:25000};
 const id=snow.levelIds[1],limit=Math.floor(journeyLevels[id-1].moves/2);
 assert.equal(stageNumber(id),98);
 progress.records[id].moves=limit+1;
 const snapshot=structuredClone(progress);
 const today=d=>personalRoute(progress,wallet,d,[{id:'shell-bay'}]).goal;
 for(const d of [0,1,2,3]){
  const goal=today(d);
  assert.equal(goal.item.id,wallet.collection.wish);
  assert.deepEqual([goal.id,goal.stars,goal.target,goal.from,goal.to,goal.limit],[id,23,24,2,3,limit]);
 }
 assert.deepEqual(progress,snapshot);
 progress.records[id].stars=3;
 assert.equal(personalRoute(progress,wallet,0,[],snapshot.records).goal.claim,undefined);
 assert.equal(today(1).claim.id,wallet.collection.wish);
 wallet.owned.push('aurora-spotlight');
 assert.equal(today(1).claim,undefined);
 wallet.owned.pop();wallet.body='female';
 assert.equal(today(1).claim,undefined);
});
test('completed tours rotate one-star outfits, missed records and covers, even with the same first incomplete board',()=>{
 const progress={records:{},slots:{}},wallet=emptyAvatar();
 for(const id of order)progress.records[id]={stars:3,moves:6,score:25000};
 progress.records[1].stars=2;
 progress.records[order[100]].score=10000;
 const missing=[{id:'shell-bay'},{id:'meteor'}];
 const day=d=>personalRoute(progress,wallet,d,missing).goal;
 assert.equal(day(0).item.id,'citrus-lane-gold');
 assert.equal(day(1).contract.stage,101);
 assert.equal(day(2).cover.id,'shell-bay');
 assert.equal(day(5).cover.id,'meteor');
 progress.records[order[100]].score=25000;
 assert.equal(personalRoute(progress,wallet,0).goal.id,1);
 assert.notEqual(personalRoute(progress,wallet,1).goal.id,1);
 const early={records:{1:progress.records[1]},slots:{}};
 wallet.collection={wish:'aurora-spotlight'};
 assert.equal(personalRoute(early,wallet,1).goal.id,2);
 const old={records:{},slots:{25:{state:{status:'playing',turns:[1]}}}};
 for(const id of order.slice(0,24))old.records[id]=progress.records[id];
 wallet.collection.wish='shell-bay-top';
 assert.equal(personalRoute(old,wallet,2).goal.id,25);
 wallet.collection.wish=null;
 assert.equal(personalRoute(old,wallet,2,missing).goal.resume,true);
});

// Four full weeks of real daily boards and signed-in wallet operations.
// The second account misses four days per week, including both weekend days.
test('28 days · daily or intermittent solo play, opt-in trades and saved outfits',async t=>{
 const start=Date.parse('2027-01-11T12:00:00+09:00');
 const real=Date.now;
 let now=start;
 t.after(()=>{Date.now=real;});Date.now=()=>now;
 for(const intermittent of [false,true]){
  now=start;
  const c=startClient(t);
  const account={name:intermittent?'SomeDays':'EveryDay',password:randomUUID()};
  await c.call('register',account);
  const {owner,value}=await c.profile();
  await c.wallet('saveLook',0,'My first look',{});
  const saved=(await c.profile()).value.collection.looks;
  let dyes=value.dyes;
  let visits=0,trades=0;
  const check=[];
  for(let d=1;d<=28;d++){
   if(intermittent&&![0,2,4].includes((d-1)%7))continue;
   visits++;
   now=start+(d-1)*day;
   if(d>1&&(d-1)%7===0)await c.call('login',account);
   await c.wallet('claimVisit');
   const code=dressCode((await c.profile()).value);
   assert.equal(code.palettes.length,visits>=8?2:1);
   if(!intermittent){
    const palette=visits>=8?visits%2:0;
    const colors=Object.fromEntries(code.palettes[palette].map(({slot,index})=>[slot,index]));
    if(visits<8){
     await c.wallet('setDyes',colors);
     dyes=(await c.profile()).value.dyes;
     await c.wallet('earnStamp',code.day);
    }else await c.wallet('earnStamp',{day:code.day,palette,colors});
   }
   const round={...daily(),serial:(await c.profile()).value.fair.serial};
   assert.equal((await c.wallet('saveFair',round)).dailyToken,1);
   if(visits===5)await c.call('exchange',{owner}); // the existing permanent frame
   const {missions}=await c.call('club');
   const refs=missions.filter(q=>q.n>=q.goal&&!q.claimed).map(q=>q.ref);
   if(refs.length)await c.call('club',{action:'collect',owner,refs,partial:true});
   const quote=()=>c.call('ribbon',{action:'quote',owner});
   const before=await quote();
   if(!before.used&&before.stars>=5){
    await c.call('ribbon',{...before,owner,action:'exchange'});
    trades++;
   }
   const after=await quote();
   assert.equal(after.ribbons,trades);
   assert.equal(after.stars,visits-(visits>=5?5:0)-5*trades);
   const member=await c.profile();
   assert.equal(member.owner,owner);
   assert.deepEqual(member.value.collection.looks,saved);
   assert.deepEqual(member.value.owned,value.owned);
   assert.deepEqual(member.value.dyes,dyes);
   assert.equal(member.value.fair.xp,visits*3);
   if(!intermittent&&[7,8,14,28].includes(d))check.push(avatarBalance(member.value)-avatarBalance(value));
  }
  assert.equal(trades,intermittent?1:3);
  if(!intermittent)assert.deepEqual(check,[600,655,1235,2285]);
  else assert.equal(avatarBalance((await c.profile()).value)-avatarBalance(value),845);
  const end=(await c.profile()).value;
  const march=Date.parse('2027-03-01T09:00:00+09:00');
  assert.equal(currentFair(end,march-1).xp,visits*3);
  assert.equal(currentFair(end,march).xp,0);
  assert.equal(currentFair(end,march).pass,0);
  assert.deepEqual(end.collection.looks,saved);
 }
});
