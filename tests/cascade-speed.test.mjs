import assert from 'node:assert/strict';
import test from 'node:test';
import {cascadeFrames,cascadeTiming} from '../docs/puzzle-fx.mjs';
import {createCampaignPuzzle,bestHint,applyMove,validSnapshot} from '../docs/puzzle-core.mjs';
import {order} from '../docs/campaign.mjs';

test('chain animation keeps early matches, delivery and guardian cues, then the exact final count',()=>{
 const long=Array.from({length:40},(_,i)=>({combo:i+1,delivered:i===15?[5]:[],bossDown:i===20}));
 const short=long.slice(0,3);
 assert.deepEqual(cascadeFrames(short,false),short);
 assert.deepEqual(cascadeTiming(short[0]),{hold:120,fall:150});
 assert.deepEqual(cascadeTiming({...short[1],fired:1}),{hold:151,fall:138});
 assert.deepEqual(cascadeFrames(long,false).map(f=>f.combo),[1,2,3,5,8,12,16,21,40]);
 assert.deepEqual(cascadeFrames(long,true),[long[39]]);
 assert(cascadeTiming(long[20]).hold>=320);
});

test('shorter animation budgets on the five reference boards leave engine snapshots intact',()=>{
 let old=0,fast=0,full=0,shown=0;
 for(const stage of [1,25,74,134,156]){
  let state=createCampaignPuzzle(order[stage-1]);
  while(state.status==='playing'){
   const turn=applyMove(state,...bestHint(state).pair);
   const copy=structuredClone(turn);
   const samples=cascadeFrames(turn.frames,false);
   full+=turn.frames.length;
   shown+=samples.length;
   assert.equal(samples.at(-1),turn.frames.at(-1));
   assert.equal(cascadeFrames(turn.frames,true).length,1);
   for(const f of turn.frames){
    const n=f.combo;
    old+=Math.max(64,150-12*(n-1))+Math.max(60,(f.fired?162:120)-Math.min(9,n-1)*11)+
     (f.bossDown?320:n===12?145:f.combination||n===5?72:0);
   }
   for(const [i,f] of samples.entries()){
    const {hold,fall}=cascadeTiming(f);
    fast+=hold;
    if(i===samples.length-1||samples[i+1].combo===f.combo+1)fast+=fall;
   }
   assert.deepEqual(turn,copy);
   state=turn.state;
  }
  assert.equal(state.status,'won');
  assert(validSnapshot(state));
 }
 assert(shown<full);
 assert(fast<old*.8,'upper bound on programmed clear/drop delays, excluding device rendering');
});
