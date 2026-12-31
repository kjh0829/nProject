import test from 'node:test';
import assert from 'node:assert/strict';
import {order} from '../docs/campaign.mjs';
import {calendar} from '../docs/fair-core.mjs';
import {focusRetry,resultGap} from '../docs/solo-goals.mjs';
import {replayHeadline,nextScore,replayOptions,replayStatus,selectedRetry,replayReceipt,receiptLabel} from '../docs/replay-goals.mjs';

test('145 · a lower score still earns a move record, and the goal follows only its own best',t=>{
 const saved=globalThis.sessionStorage;
 t.after(()=>{if(saved)globalThis.sessionStorage=saved;else delete globalThis.sessionStorage;});
 const data=new Map();
 globalThis.sessionStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const id=order[144],prior={stars:3,moves:14,score:20650};
 const round={stars:3,moves:11,score:17010},best={...prior,moves:11};
 const progress={records:{[id]:best},slots:{}};
 focusRetry({id,score:prior.score});
 const gap=resultGap(progress,id,prior,round);
 assert.deepEqual(gap,{metric:'score',goal:20660,gap:3650});
 assert.match(replayHeadline(prior,round,gap),/3수 단축/);
 assert.equal(selectedRetry(id,best).goal,20660);
 assert.equal(selectedRetry(id,{...best,score:20970}).goal,20980);
 assert.equal(resultGap(progress,id,best,best).gap,10);
 assert.equal(nextScore(20104),20110);
 focusRetry({id,moves:14});
 assert.equal(selectedRetry(id,prior).goal,13);
 assert.equal(selectedRetry(id,best).goal,10);
 assert.equal(resultGap(progress,id,best,{...best,moves:17}).gap,7);
 assert.equal(replayOptions(id,{...best,moves:1}).some(item=>item.metric==='moves'),false);
 focusRetry({id,practice:true});
 assert.equal(resultGap(progress,id,best,round),undefined);
 assert.match(replayHeadline(prior,prior),/유지/);
 assert.match(replayHeadline({...prior,stars:2},{...round,score:25000}),/지역 별 \+1/);
 assert.match(replayHeadline(best,{...best,score:21650}),/최고점 \+1,000/);
});

test('weekly credit uses matching server receipts and expires Monday 09:00 KST',()=>{
 const monday=Date.UTC(2027,0,4),week=calendar(monday-1).week;
 const member={replayWeek:{week,ids:[151]}};
 assert.equal(replayStatus(151,member,monday-1),'credited');
 assert.equal(replayStatus(145,member,monday-1),'ready');
 assert.equal(replayStatus(151,member,monday),'unknown');
 assert.equal(replayStatus(151,{},monday),'unknown');
});

test('private browsing retains the goal in memory for this member only',t=>{
 const {sessionStorage,runway}=globalThis;
 t.after(()=>{
  if(sessionStorage)globalThis.sessionStorage=sessionStorage;else delete globalThis.sessionStorage;
  if(runway)globalThis.runway=runway;else delete globalThis.runway;
 });
 globalThis.sessionStorage={setItem(){throw Error('disabled');},getItem(){throw Error('disabled');}};
 globalThis.runway={owner:1};
 const best={moves:5,score:1000,stars:3};
 focusRetry({id:6,moves:best.moves});
 assert.equal(selectedRetry(6,best).goal,4);
 globalThis.runway={owner:2};
 assert.equal(selectedRetry(6,best),undefined);
});

test('late and failed receipts do not credit a new result',()=>{
 const current={level:151},old={level:151};
 const status={round:current,textContent:'waiting'};
 const display={closest:()=>({querySelector:()=>status})};
 replayReceipt(display,old,{ok:true,replayCredit:true});
 assert.equal(status.textContent,'waiting');
 assert.match(receiptLabel(old),/반영 완료/);
 replayReceipt(display,current,{ok:false,reason:'pending'});
 assert.match(status.textContent,/확인 중/);
 replayReceipt(display,current,{ok:false,reason:'invalid'});
 assert.match(status.textContent,/확인 필요/);
});
