import {avatarBalance} from '../docs/avatar-core.mjs';
import assert from 'node:assert/strict';
import {service} from '../server/service.mjs';
import {randomUUID} from 'node:crypto';
import {startRound,advance,pairs,calendar} from '../docs/fair-core.mjs';
process.env.TZ='Asia/Seoul';
const origin='https://test.example';
const pass='test-Runway-2026';
function client(api){
 let cookie='',owner;
 async function call(path,data,params){
  const r=await api.call({path,query:new URLSearchParams(params),headers:{origin,cookie,'user-agent':'Android Chrome','content-type':'application/json'},method:data?'POST':'GET',raw:Buffer.from(JSON.stringify(data||{}))});
  if(r.headers?.['Set-Cookie'])cookie=r.headers['Set-Cookie'].split(';')[0];
  return r.body;
 }
 const profile=async()=>{const m=(await call('profile')).member;if(m)owner=m.owner;return m;};
 return {call,profile,auth:async(name,route='register',password=pass)=>{await call(route,{name,password});return profile();},
  act:(action,fields={})=>call('club',{owner,action,request:randomUUID(),...fields}),
  wallet:async(action,...args)=>call('wallet',{owner,rev:(await profile()).rev,action,args})};
}
import {test} from 'node:test';
function setup(t){
 const api=service({path:':memory:',origin,env:{},cloud:true,login:{}});
 t.after(()=>api.close());
 return Array.from({length:4},()=>client(api));
}
function daily(){
 let s=startRound('daily',calendar().day);
 while(s.status==='playing')s=advance(s,...pairs(s)[0]).next;
 return {key:calendar().day,path:s.path};
}
test('reports merge until resolved, then a second incident has a new case',async t=>{
 const [a,b,c]=setup(t);
 await a.auth('owner');
 const {owner:other}=await b.auth('member1');
 await c.auth('member2');
 await b.call('publish',{style:(await b.call('club')).currentStyle});
 const report=category=>c.call('report',{category,other});
 const rows=async(who,kind)=>(await who.call('records',null,{kind})).rows;
 const {ticket}=await report('style');
 assert.ok(ticket);
 for(const type of ['style','conduct'])assert.equal((await report(type)).ticket,ticket);
 assert.deepEqual((await rows(a,'reports')).map(r=>r.category),['style,conduct']);
 assert.deepEqual(await rows(b,'tickets'),[]);
 await assert.rejects(rows(c,'reports'),e=>e.status===403);
 await a.act('resolve',{reason:'checked',target:String(ticket)});
 assert.equal((await rows(a,'reports')).length,0);
 assert.equal((await rows(a,'resolved'))[0].id,ticket);
 assert.notEqual((await report('conduct')).ticket,ticket);
 assert.deepEqual((await rows(c,'tickets')).map(r=>r.resolved),[0,1]);
 assert.equal((await a.call('manage')).totals.reports,1);
});
test('outfit visibility, vote change, rank consent and deletion grace are distinct',async t=>{
 const [a,b,c]=setup(t);
 const admin=await a.auth('owner'),{owner:target}=await b.auth('member1');
 await c.auth('member2');
 const {season,week}=calendar();
 const seasonAct=action=>b.call('season',{season,action});
 const onBoard=async()=>(await c.call('community',null,{section:'ranks',period:'day'})).rows.some(r=>r.owner===target);
 await b.call('publish',{style:(await b.call('club')).currentStyle});
 await seasonAct('join');await seasonAct('enter');
 await a.call('publish',{style:(await a.call('club')).currentStyle});
 await a.act('entry',{week});await b.act('entry',{week});
 const standings=async()=>Object.fromEntries((await c.call('show')).rows.map(r=>[r.owner,r.votes]));
 await c.act('vote',{week,target:admin.owner});
 await c.act('vote',{week,target});
 assert.deepEqual(await standings(),{[admin.owner]:0,[target]:1});
 const round=daily();
 assert.equal((await b.call('score',round)).added,1);
 assert.equal((await b.call('score',round)).added,0);
 await b.call('publish',{style:null});
 const sea=await b.call('season');
 assert.ok(sea.joined&&!sea.entered);
 assert.deepEqual(await standings(),{[admin.owner]:0});
 assert.equal(await onBoard(),true);
 await b.act('leave',{password:pass});
 assert.equal(await onBoard(),false);
 await b.auth('member1','login');
 assert.equal(await onBoard(),false);
 await assert.rejects(b.call('score',round),e=>e.status===403);
 await b.act('restoreRanks');
 assert.equal(await onBoard(),true);
 assert.equal((await b.call('score',round)).added,0);
});
test('expired earned missions survive midnight and Monday 09:00, repeated plays and staff filter',async t=>{
 const real=Date.now;
 let stamp=Date.parse('2026-12-27T23:58:00+09:00');
 Date.now=()=>stamp;
 t.after(()=>Date.now=real);
 const [a,b]=setup(t);
 await a.auth('owner');await b.auth('player');
 await b.wallet('claimVisit');
 await a.act('event',{amount:30,days:1,message:'마감시험',reason:'등록'});
 const play=async user=>{
  const serial=(await user.profile()).value.fair?.serial||0;
  assert.ok((await user.wallet('saveFair',{type:'round',mode:'daily',...daily(),serial})).ok);
 };
 const missions=async()=>(await b.call('club')).missions;
 const ready=async()=>(await missions()).filter(q=>!q.claimed&&q.n>=q.goal);
 await play(b);
 const refs=(await ready()).map(q=>q.ref);
 assert.equal(refs.length,2);
 stamp+=180000;
 await a.act('end',{target:(await a.call('manage')).events[0].id,reason:'마감'});
 const saved=await ready();
 assert.equal(saved.filter(q=>q.held).length,2);
 assert.equal(saved.find(q=>q.ref.startsWith('event:')).expires,stamp);
 const paid=await b.act('collect',{refs:[...refs,'stale'],partial:true});
 assert.deepEqual([paid.points,paid.skipped],[45,1]);
 await assert.rejects(b.act('collect',{refs}),e=>e.status===409);
 for(let i=0;i<4;i++)await play(b);
 const wk=(await ready()).find(q=>q.ref.startsWith('week:'));
 assert.equal(wk.ends,Date.parse('2026-12-28T09:00:00+09:00'));
 stamp+=9*3600000;
 assert.equal((await b.act('collect',{refs:[wk.ref]})).points,60);
 assert.equal((await missions()).find(q=>q.ref.startsWith('week:')).n,0);
 await play(a);
 const members=await a.call('manage',null,{staff:'0'}),everyone=await a.call('manage');
 assert.deepEqual([members.pace.users,everyone.pace.users],[1,2]);
 assert.equal(members.modes[0].plays,5);
 assert.equal(everyone.modes[0].plays,6);
 assert.ok(members.economy.income>=105);
});
test('14 daily clears earn 42 XP and 260 P including claims, season ties use signup order',async t=>{
 const real=Date.now;
 let stamp=Date.parse('2027-03-01T08:40:00+09:00');
 Date.now=()=>stamp;t.after(()=>Date.now=real);
 const players=setup(t),ids=[];
 for(const [i,p] of players.entries())ids.push((await p.auth('player'+i)).owner);
 const b=players[0],round=daily(),{season}=calendar();
 const before=avatarBalance((await b.profile()).value);
 for(let serial=0;serial<14;serial++){
  const r=await b.wallet('saveFair',{type:'round',mode:'daily',...round,serial});
  assert.equal(r.pay,serial?0:20);
 }
 assert.equal((await b.profile()).value.fair.xp,42);
 const refs=(await b.call('club')).missions.filter(q=>q.n>=q.goal&&!q.claimed).map(q=>q.ref);
 assert.equal((await b.act('collect',{refs})).points,240);
 assert.equal(avatarBalance((await b.profile()).value)-before,260);
 const {economy,pace}=await b.call('manage');
 assert.deepEqual([pace.completed,economy.claims,economy.missionPoints],[1,7,240]);
 for(const p of players){
  await p.call('publish',{style:(await p.call('club')).currentStyle});
  await p.call('season',{season,action:'join'});stamp+=1000;
 }
 for(const p of players.toReversed()){await p.call('season',{season,action:'enter'});stamp+=1000;}
 for(const [i,p] of players.entries())await p.call('season',{season,action:'vote',other:ids[(i+1)%4]});
 assert.deepEqual((await b.call('season')).style.map(r=>r.owner),ids);
 stamp=Date.parse('2027-03-01T09:01:00+09:00');
 const awards=async()=>Promise.all(players.map(async p=>(await p.call('season')).rewards.map(r=>r.delta)));
 assert.deepEqual(await awards(),[[5],[3],[1],[]]);
 assert.deepEqual(await awards(),[[5],[3],[1],[]]);
});
