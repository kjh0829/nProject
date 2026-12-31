import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {service} from '../server/service.mjs';
import {applyMove,createCampaignPuzzle,legalMoves} from '../docs/puzzle-core.mjs';
import {order,chapters,stageNumber} from '../docs/campaign.mjs';
import {emptyAvatar} from '../docs/avatar-core.mjs';
import {regionalGap,routeOptions} from '../docs/solo-goals.mjs';

function run(seed){
 let s=createCampaignPuzzle(1),n=65536+seed;
 const swaps=[];
 while(s.status==='playing'){
  const moves=legalMoves(s.board);
  n=(Math.imul(n,1664525)+1013904223)>>>0;
  const pair=moves[Math.floor(n/2**32*moves.length)];
  swaps.push(pair);
  s=applyMove(s,...pair).state;
 }
 assert.equal(s.status,'won');
 return {level:1,run:randomUUID(),seed:s.seed,score:s.score,swaps};
}

test('improvements use lifetime bests, one mission clear per week, no repeat points',async t=>{
 const origin='https://example.test',api=service({path:':memory:',origin,cloud:true,login:{},env:{MEMBER_MODE:'preview',ANALYTICS:'off',COMMUNITY:'on'}});
 const real=Date.now;let now=Date.UTC(2026,11,6,14,59); // Sunday 23:59 KST
 Date.now=()=>now;
 t.after(()=>{Date.now=real;api.close()});
 let cookie='';
 const call=async(path,data)=>{
  const res=await api.call({path,method:data?'POST':'GET',raw:Buffer.from(JSON.stringify(data||{})),
   headers:{cookie,origin,'content-type':'application/json'},query:new URLSearchParams()});
  if(res.headers?.['Set-Cookie'])cookie=res.headers['Set-Cookie'].split(';')[0];
  return res.body;
 };
 const login={name:'SoloRecord',password:randomUUID()};
 await call('register',login);
 async function claim(state){
  const {owner,rev}=(await call('profile')).member;
  return call('wallet',{action:'claimAvatarGame',args:[{kind:'journey',state}],owner,rev});
 }
 async function counts(){
  const {missions}=await call('club');
  return ['day:','week:'].map(k=>missions.find(m=>!m.held&&m.ref.startsWith(k)).n);
 }
 const first=await claim(run(394));
 assert.equal(first.receipt.amount,80);
 assert.deepEqual(first.replayWeek.ids,[]);
 assert.equal(first.records[1].stars,1);
 assert.deepEqual(await counts(),[1,1]);
 now+=120000; // Monday 00:01, still the same game week.
 const improved=run(9);
 await assert.rejects(claim({...improved,score:improved.score+1}),{status:400});
 assert.deepEqual(await counts(),[0,1]);
 const second=await claim(improved);
 assert.equal(second.replayCredit,true);
 assert.deepEqual(second.replayWeek.ids,[1]);
 assert.deepEqual((await call('club')).replayWeek,second.replayWeek);
 assert.equal(second.duplicate,true);
 assert.equal(second.value.earned,first.value.earned);
 assert.equal((await claim(improved)).replayCredit,undefined);
 const upgrade=await claim(run(0));
 assert.equal(upgrade.records[1].stars,3);
 assert.equal(upgrade.replayCredit,undefined);
 assert.deepEqual(await counts(),[1,2]);
 now=Date.UTC(2026,11,7,0); // Monday 09:00 KST
 assert.deepEqual((await call('profile')).member.replayWeek,{week:second.replayWeek.week+1,ids:[]});
 assert.equal((await claim(improved)).replayCredit,undefined);
 assert.deepEqual(await counts(),[1,0]);
 const faster=await claim(run(1));
 assert.deepEqual(faster.replayWeek.ids,[1]);
 assert.equal(faster.records[1].moves,3);
 assert.equal(faster.replayCredit,true);
 assert.equal((await claim(run(4))).replayCredit,undefined);
 assert.deepEqual(await counts(),[2,1]);
 now+=7*86400000;
 await call('login',login);
 const scored=await claim(run(5));
 assert.equal(scored.replayCredit,true);
 assert.equal(scored.records[1].score,1820);
 assert.equal(scored.value.earned,first.value.earned);
 assert.deepEqual(await counts(),[1,1]);
});

test('one-star replays before finishing and recent automatic recommendations after 156',()=>{
 const wallet=emptyAvatar();
 const p={slots:{},records:Object.fromEntries(order.slice(0,16).map(id=>[id,{stars:2,score:1200,moves:10}]))};
 p.records[1].stars=1;
 const options=routeOptions(p,wallet,0,[{id:'shell-bay'}]);
 const first=options.goals[0];
 assert.deepEqual([first.item.id,first.id,first.stars,first.target,first.limit],['citrus-lane-skirt',1,9,10,9]);
 assert(options.goals.some(g=>g.id===17));
 assert(options.goals.some(g=>g.cover));
 const pin={...wallet,collection:{wish:'aurora-spotlight'}};
 assert.equal(routeOptions(p,pin,0).goals[0].unlock,97);
 p.slots[17]={state:{status:'playing',turns:[1]}};
 assert(routeOptions(p,wallet,0).goals[0].resume);
 const full={slots:{},records:Object.fromEntries(order.map(id=>[id,{stars:3,moves:6,score:25000}]))};
 const owned=chapters.flatMap(c=>['shoe','skirt','gold','top','spotlight','runway'].map(s=>c.id+'-'+s));
 const finished={...wallet,owned:[...wallet.owned,...owned]};
 assert(routeOptions(full,finished,0).complete);
 const meteor=order[133],kite=order[112],roses=order[123];
 full.records[meteor].score=18600;
 assert.deepEqual(regionalGap(full,meteor),{metric:'score',goal:20000,gap:1400});
 full.records[kite].moves=13;
 assert.equal(regionalGap(full,kite).gap,1);
 full.records[roses].stars=2;
 assert.equal(regionalGap(full,roses).gap,1);
 full.records[roses].stars=3;
 for(const remaining of [2,1,0]){
  const seen=[],ids=[];
  for(let day=0;day<28;day++){
   const route=routeOptions(full,finished,day,[],full.records,seen);
   assert.equal(route.complete,remaining===0);
   const {id}=route.goals[0];
   assert(!ids.slice(-3).includes(id));
   ids.push(id);seen.push({id,day});
  }
  if(remaining)assert(ids.includes(meteor));
  if(remaining===2)assert(ids.includes(kite));
  assert(new Set(ids.map(stageNumber)).size>8);
  full.records[remaining===2?kite:meteor]={score:25000,moves:6,stars:3};
 }
});
