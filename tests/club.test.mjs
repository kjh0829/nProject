import assert from 'node:assert/strict';
import {service} from '../server/service.mjs';
import {applyMove,bestHint,createCampaignPuzzle} from '../docs/puzzle-core.mjs';
import {currentLevel} from '../docs/campaign.mjs';
import {randomUUID} from 'node:crypto';
import {validAvatar,avatarBalance} from '../docs/avatar-core.mjs';
import {startRound,advance,pairs,calendar} from '../docs/fair-core.mjs';
const origin='https://test.example',api=service({path:':memory:',origin,env:{},cloud:true,login:{}});
const pass='test-Runway-2026';
function client(){
 let cookie='',owner;
 async function call(path,data){
  const r=await api.call({path,headers:{origin,cookie,'user-agent':'Android Chrome','content-type':'application/json'},method:data?'POST':'GET',raw:Buffer.from(JSON.stringify(data||{}))});
  if(r.headers?.['Set-Cookie'])cookie=r.headers['Set-Cookie'].split(';')[0];
  return r.body;
 }
 const profile=async()=>{const m=(await call('profile')).member;if(m)owner=m.owner;return m;};
 return {call,profile,auth:async(name,route='register',password=pass)=>{await call(route,{name,password});return profile();},
  act:(action,fields={})=>call('club',{owner,action,request:randomUUID(),...fields}),
  wallet:async(action,...args)=>call('wallet',{owner,rev:(await profile()).rev,action,args})};
}
try{
 const a=client(),b=client(),c=client();
 const admin=await a.auth('owner'),user=await b.auth('guest');
 assert(admin.admin&&!user.admin);
 await assert.rejects(b.call('manage'),{status:403});
 await assert.rejects(b.act('points',{amount:500,target:user.owner,reason:'test',rev:0}),{status:403});
 await b.act('nick',{nick:'새싹'});
 await assert.rejects(a.act('nick',{nick:'새싹'}),{status:409});
 await c.auth('guest','login');
 await b.act('others');
 assert.equal(await c.profile(),null);
 await b.act('password',{password:pass,next:pass+'2'});
 await assert.rejects(c.auth('guest','login'),{status:401});
 const {code}=await b.act('recovery',{password:pass+'2'});
 await c.call('reset',{name:'guest',password:pass,code});assert.equal(await b.profile(),null);
 await assert.rejects(c.call('reset',{name:'guest',password:pass,code}),{status:401});
 await b.auth('guest','login');
 const target=user.owner;
 const adjust=async(action,fields={})=>a.act(action,{target,reason:'테스트',rev:(await b.profile()).rev,...fields});
 await adjust('points',{amount:150});
 assert.equal(avatarBalance((await b.profile()).value),250);
 await assert.rejects(adjust('points',{amount:-251}),{status:409});
 await adjust('give',{sku:'hat-beret'});await adjust('take',{sku:'hat-beret'});
 await a.act('offer',{sku:'hat-beret',amount:10,enabled:true,days:1,reason:'판매 검사'});
 await b.act('buy',{sku:'hat-beret',price:10});
 assert.equal(avatarBalance((await b.profile()).value),240);
 await assert.rejects(b.act('buy',{sku:'hat-beret',price:10}),{status:409});
 await assert.rejects(adjust('take',{sku:'hat-beret'}),{status:409});
 assert((await b.wallet('saveFirstLook',{body:'female',hair:'hair-cocoa',face:'smile',skin:'peach',set:'berry'})).ok);
 assert((await b.wallet('equipAvatar','hat','hat-beret')).ok);
 await adjust('mail',{amount:2,message:'선물'});
 const letter=(await b.call('mail')).letters[0];
 assert.equal((await b.call('mail',{owner:target,id:letter.id})).stars,2);
 // Both checkout routes use one price, even with a stale browser quote.
 const purchase=async quote=>b.call('wallet',{action:'purchaseAndWearAvatar',args:[{top:'top-mint'}],quote,owner:target,rev:(await b.profile()).rev});
 const offer=enabled=>a.act('offer',{sku:'top-mint',amount:5,days:1,enabled,reason:'가격 검증'});
 await offer(false);
 assert.equal((await purchase(5)).ok,false);
 await assert.rejects(b.act('buy',{sku:'top-mint',price:5}),{status:409});
 await offer(true);
 assert.equal((await purchase(1)).reason,'price');
 const previous=avatarBalance((await b.profile()).value);
 const shopping=await purchase(5);
 assert(shopping.ok&&validAvatar(shopping.value));
 assert.equal(shopping.value.equipped.top,'top-mint');
 assert.equal(avatarBalance(shopping.value),previous-5);
 await a.act('event',{amount:30,days:1,message:'완주 테스트',reason:'등록'});
 const initial=await b.call('club');
 const state=createCampaignPuzzle(currentLevel({records:{}}));
 let s=state;const swaps=[];
 while(s.status==='playing'){const pair=bestHint(s).pair;swaps.push(pair);s=applyMove(s,...pair).state;}
 const game={kind:'journey',state:{...s,swaps}};
 assert((await b.wallet('claimAvatarGame',game)).ok);
 assert((await b.wallet('claimAvatarGame',game)).duplicate);
 const info=await b.call('club');
 assert(info.summary.xp>initial.summary.xp);
 for(const prefix of ['event:','day:','level:']){
  const {ref}=info.missions.find(m=>m.ref.startsWith(prefix));
  await b.act('claim',{ref});await assert.rejects(b.act('claim',{ref}),{status:409});
 }
 assert(validAvatar((await b.profile()).value));
 assert.equal((await a.call('manage')).stages[0].attempts,1);
 for(const actor of [a,b]){
  const {currentStyle,week}=await actor.call('club');
  await actor.call('publish',{style:currentStyle});
  await assert.rejects(actor.act('entry',{week,style:currentStyle+'-stale'}),{status:409});
  await actor.act('entry',{week,style:currentStyle});
  await assert.rejects(actor.act('entry',{week,style:currentStyle}),{status:409});
 }
 const {day,week}=calendar();
 await b.act('vote',{week,target:admin.owner});
 await assert.rejects(a.act('vote',{week,target:admin.owner}),{status:403});
 assert.equal((await a.call('show')).rows[0].votes,1);
 await a.call('connect',{kind:'friend',other:target,on:true});
 await b.call('connect',{kind:'friend',other:admin.owner,on:true});
 const friend=(await a.call('community')).list[0];assert(friend.sent&&friend.received&&friend.nick==='새싹');
 let daily=startRound('daily',day);
 while(daily.status==='playing')daily=advance(daily,...pairs(daily)[0]).next;
 await b.call('score',{key:day,path:daily.path});
 // A verified event advances missions. Reusing the serial cannot earn twice.
 const play=serial=>a.wallet('saveFair',{type:'round',mode:'daily',key:day,path:daily.path,serial});
 assert((await play(0)).ok);
 assert(!(await play(0)).ok);
 assert((await play(1)).ok);
 await a.act('mail',{target:admin.owner,amount:3,message:'통합 선물',reason:'묶음 수령'});
 const pending=await a.call('club');
 assert.equal(pending.stars,1); // Private daily completion pays once, ahead of mail redemption.
 const batch=pending.missions.filter(q=>q.n>=q.goal&&!q.claimed);
 assert.equal(batch.find(q=>q.ref.startsWith('day:')).n,2);
 assert(batch.some(q=>q.step===0)&&batch.some(q=>q.mail));
 const refs=batch.map(q=>q.ref);
 const prior=avatarBalance((await a.profile()).value);
 await assert.rejects(a.act('collect',{refs:[...refs,'expired']}),{status:409});
 assert.equal(avatarBalance((await a.profile()).value),prior);
 const result=await a.act('collect',{refs});
 assert.equal(result.stars,3);
 assert.equal(result.points,batch.reduce((n,q)=>n+(q.mail?0:q.amount),0));
 assert.equal(avatarBalance((await a.profile()).value),prior+result.points);
 await assert.rejects(a.act('collect',{refs}),{status:409});
 assert.equal((await a.call('club')).stars,pending.stars+result.stars);
 assert.equal((await a.call('community')).week.rows[0].nick,'새싹');
 await a.call('connect',{kind:'block',other:target,on:true});
 assert.equal((await a.call('show')).rows.length,1);
 await adjust('bar');assert.equal(await b.profile(),null);
 await assert.rejects(b.auth('guest','login'),{status:403});
 const rev=(await a.call('manage')).members.find(m=>m.owner===target).rev;
 await a.act('allow',{target,rev,reason:'해제'});
 await b.auth('guest','login');
 await assert.rejects(adjust('reset'),{status:403});
 const tester=await a.act('tester',{reason:'시험'});
 const test=await c.auth(tester.name,'login',tester.password);
 const op=async(action,fields)=>a.act(action,{target:test.owner,reason:'시험',rev:(await c.profile()).rev,...fields});
 await assert.rejects(c.call('connect',{kind:'vote',other:admin.owner,on:true}),{status:403});
 await op('attendance');assert.equal((await c.profile()).value.routine.total,7);
 await assert.rejects(op('attendance'),{status:409});
 await op('unlock',{amount:4});assert.equal(Object.keys((await c.profile()).records).length,3);
 await op('allitems');assert((await c.profile()).value.owned.length>50);
 await op('reset');assert.equal(await c.profile(),null);
 const fresh=await c.auth(tester.name,'login',tester.password);
 assert.equal(fresh.testEpoch,1);assert.equal(fresh.value.routine,undefined);assert.deepEqual(fresh.records,{});
 assert.equal((await a.call('manage')).failures.length,0);
 await b.act('leave',{password:pass});assert.equal(await b.profile(),null);
 const auth={name:'guest',password:pass};
 const {leaveAt}=await b.call('login',auth);
 assert.ok(leaveAt>Date.now());assert.equal(await b.profile(),null);
 await b.call('login',{...auth,confirmLeaveAt:leaveAt});
 assert.equal((await b.profile()).owner,user.owner);
 console.log('Club accounts, moderation, grants, missions, shop, social, test sandbox PASS');
}finally{api.close();}
