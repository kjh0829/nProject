import assert from 'node:assert/strict';
import {calendar,emptyFair,currentFair,updateFair,validFair,bestMove,replay,startRound,advance,roundKey,pairs} from '../docs/fair-core.mjs';
import {emptyAvatar,validAvatar} from '../docs/avatar-core.mjs';
import {styleCode,decodeStyle} from '../docs/style-code.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
const now=Date.parse('2026-12-27T23:59:59Z');
const days=86400000;
assert.notEqual(calendar(now).week,calendar(now+1000).week);
assert.equal(calendar(now).season,calendar(now+days*40).season);
let wallet=emptyAvatar();
assert(validFair(emptyFair()));
function write(action,time=now){
 const res=updateFair(wallet,action,{},time);
 assert(res.ok);wallet=res.value;
 assert(validAvatar(wallet));return res.pay;
}
function finish(mode,w=wallet,time=now){
 const f=currentFair(w,time),key=roundKey(mode,f);
 let r=startRound(mode,key);
 while(r.status==='playing'){
  assert(pairs(r).length>0);
  r=advance(r,...bestMove(r)).next;
 }
 assert.deepEqual(replay(mode,key,r.path),r);
 return {type:'round',mode,key,path:r.path,serial:f.serial};
}
write({type:'visit'});
const first=finish('daily');
assert.equal(write(first),20);
assert(!updateFair(wallet,first,{},now).ok);
assert.equal(write(finish('daily')),0);
assert.equal(write({type:'pass',step:0}),15);
assert(!updateFair(wallet,{type:'pass',step:0},{},now).ok);
let bossPay=0;
for(let i=0;i<15&&wallet.fair.damage<100;i++)bossPay+=write(finish('boss'));
assert.equal(bossPay,80);
assert.equal(currentFair(wallet,now+days).damage,0);
for(let i=0;i<4;i++)assert.equal(write(finish('season')),25);
assert.equal(write(finish('season')),0);
assert.equal(write({type:'style',id:1}),0);
assert(!updateFair(wallet,{type:'style',id:3},{},now).ok);
assert(!updateFair(wallet,{type:'return'},{},now+days*6).ok);
assert.equal(write({type:'return'},now+days*7),40);
assert(!updateFair(wallet,{type:'return'},{},now+days*7).ok);
assert(!updateFair(wallet,first,{},now+days*7).ok);
const slots=readSlots({getItem:k=>k==='teum-avatar-v1'?JSON.stringify(wallet):null});
await verify(await pack(slots));
assert.equal(styleCode(decodeStyle(styleCode(wallet))),styleCode(wallet));
assert(!decodeStyle(styleCode(wallet)+'.other'));
assert(!decodeStyle(styleCode(wallet).replace('hair-cocoa','top-stripe')));
assert(!replay('daily',calendar(now).day,[[1,36]]));
for(let i=0;i<4;i++){
 let r=startRound('boss',i*100);
 while(r.status==='playing')r=advance(r,...pairs(r)[0]).next;
 assert.equal(r.status,'won');
}
console.log('Festival replay, rollover, reward atomicity, valid backup, outfit codes PASS');
// Keep the difficulty sample repeatable across the real calendar changing.
const reference=calendar(Date.UTC(2026,11,16)).season;
const randomWins=[0,0,0,0];
for(let i=0;i<480;i++){
 const guided=i>=400,index=i%4;
 const season=reference+(guided?Math.floor((i-400)/4):Math.floor(i/100));
 let round=startRound('season',season*10+index),seed=512*i+7;
 while(round.status==='playing'){
  const legal=pairs(round);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const pair=guided?bestMove(round):legal[seed%legal.length];
  round=advance(round,...pair).next;
 }
 if(guided)assert.equal(round.status,'won','No guided path on '+round.key);
 else if(round.status==='won')randomWins[index]++;
}
assert(randomWins.every((n,i)=>n>0&&n<=100&&(!i||n<randomWins[i-1])));
console.log('Seasonal stages, random successes per 100 attempts',randomWins,'80 guided wins');
