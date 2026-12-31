import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {service} from '../server/service.mjs';
import {createCampaignPuzzle,applyMove,bestHint,legalMoves} from '../docs/puzzle-core.mjs';
import {canRescue} from '../docs/star-assist.mjs';
import {rewardKey} from '../docs/journey-play.mjs';

function path(level,choose,revision){
 let state=createCampaignPuzzle(level,revision),previous;
 const swaps=[];
 while(state.status==='playing'){
  const pair=choose(state);
  previous=state;
  state=applyMove(state,...pair).state;
  swaps.push(pair);
 }
 return {state:{...state,swaps},previous};
}
const win=level=>path(level,s=>bestHint(s).pair).state;
let seed=2*65536+5;
const impossible=path(2,s=>{
 const moves=legalMoves(s.board);
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return moves[Math.floor(seed/2**32*moves.length)];
});
assert.equal(impossible.state.status,'lost');
assert.equal(legalMoves(impossible.previous.board).length,7);
const copy=structuredClone(impossible.previous);
assert.equal(canRescue(impossible.previous),false);
assert.deepEqual(impossible.previous,copy);
const possible=path(1,s=>legalMoves(s.board)
 .map(pair=>({pair,state:applyMove(s,...pair).state}))
 .sort((a,b)=>a.state.collected-b.state.collected||a.state.score-b.state.score)[0].pair);
assert.equal(canRescue(possible.previous),true);

const origin='https://example.test',api=service({path:':memory:',origin,cloud:true,env:{},login:{}});
let cookie='';
async function call(path,data){
 const res=await api.call({path,method:data?'POST':'GET',raw:Buffer.from(JSON.stringify(data||{})),
  headers:{cookie,origin,'content-type':'application/json'}});
 if(res.headers?.['Set-Cookie'])cookie=res.headers['Set-Cookie'].split(';')[0];
 return res.body;
}
try{
 await call('register',{name:'playcheck',password:'play-check-pass'});
 const profile=async()=> (await call('profile')).member;
 const {owner}=await profile();
 const claim=async state=>call('wallet',{action:'claimAvatarGame',args:[{kind:'journey',state}],owner,rev:(await profile()).rev});
 const progress=async()=> (await call('club')).missions.find(m=>m.ref.startsWith('week:')).n;
 const first=win(1);
 assert.equal((await claim(first)).records[1].stars,3); // Legacy receipt.
 for(let n=2;n<=5;n++)assert((await claim({...win(n),run:randomUUID(),auto:true})).ok);
 assert.equal((await profile()).records[2].stars,3); // First region has no cap.
 const six=win(6),run=randomUUID(),hint=hints=>call('play',{owner,run,level:6,hints});
 await hint([0]);await hint([0]);await hint([1]);
 const assisted={...six,run,stars:3};
 const paid=await claim(assisted);
 assert.equal(paid.records[6].stars,2);
 assert.equal(paid.receipt.amount,80);
 assert((await claim(assisted)).duplicate);
 assert.equal(await progress(),6);
 await assert.rejects(hint([-1]),{status:400});
 await assert.rejects(hint([0,1,2]),{status:400});
 await assert.rejects(call('play',{owner:'different',run,level:6}),{status:400});
 await assert.rejects(call('play',{owner,run,level:1}),{status:400});
 const replay={...six,run:randomUUID(),hints:[0,0]};
 assert.notEqual(rewardKey('journey',replay),rewardKey('journey',assisted));
 const improved=await claim(replay);
 assert(improved.duplicate);
 assert.equal(improved.replayCredit,true);
 assert.equal(improved.records[6].stars,3);
 assert.equal(improved.value.earned,paid.value.earned);
 assert.equal((await claim(assisted)).records[6].stars,3);
 // A verified best counts as one mission clear, not a second 80 P award.
 assert.equal((await claim(replay)).replayCredit,undefined);
 assert.equal(await progress(),7);
 const seven=win(7);
 assert.equal((await claim({...seven,run:randomUUID(),auto:true})).records[7].stars,2);
 assert.equal((await claim({...seven,run:randomUUID(),hints:[0,1]})).records[7].stars,2);
 const loss={owner,kind:'journey',run:randomUUID(),state:{...impossible.state,run:randomUUID()}};
 await call('loss',loss);await call('loss',loss);
 const info=(await call('manage')).play;
 const stats=info.runs.find(r=>r.level===6);
 assert.deepEqual([stats.firsts,stats.firstWins,stats.retries,stats.retryWins],[1,1,1,1]);
 assert.equal(info.runs.find(r=>r.level===2).starts,2);
 // A pre-update award can reach the server after the release. The seed
 // selects only a published edition. Moves, score and unlocks are replayed.
 for(let n=8;n<=24;n++)assert((await claim(win(n))).ok);
 const queued=path(101,s=>bestHint(s).pair,4).state;
 const calibrated=win(101);
 assert.equal(queued.seed,'score-journey-v4-101');
 assert.equal(calibrated.seed,'score-journey-v5-101');
 await assert.rejects(claim({...queued,seed:'score-journey-v6-101'}),{status:400});
 await assert.rejects(claim({...calibrated,seed:queued.seed}),{status:400});
 await assert.rejects(claim({...queued,score:queued.score+1}),{status:400});
 const previous=await claim({...queued,run:randomUUID(),auto:true});
 assert.equal(previous.records[101].stars,2);
 assert.equal(previous.receipt.amount,80);
 const updated=await claim({...calibrated,run:randomUUID()});
 assert(updated.duplicate);
 assert.equal(updated.replayCredit,true);
 assert.equal(updated.records[101].stars,3);
 assert.equal(updated.value.earned,previous.value.earned);
 const delayed=await claim(queued);
 assert(delayed.duplicate);
 assert.equal(delayed.replayCredit,undefined);
 assert((await claim(win(102))).ok);
 const boss=await claim(win(25));
 assert.equal(boss.records[25].stars,3);
 assert((await claim(path(25,s=>bestHint(s).pair,4).state)).duplicate);
 console.log('PASS queued v4 and new v5 claims in both orders, forged seeds and scores rejected');
 console.log('PASS server hint record, offline hints, first/retry stats, highest stars, rescue and one-time payout');
}finally{api.close();}
