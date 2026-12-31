import assert from 'node:assert/strict';
import test from 'node:test';
import {campaignV4,journeyLevels} from '../docs/campaign.mjs';
import {createCampaignPuzzle,applyMove,bestHint,starsFor} from '../docs/puzzle-core.mjs';
import {deliveryLane,deliveryNote,retryAdvice} from '../docs/puzzle-objectives.mjs';
import {grid} from '../docs/puzzle-grid.mjs';

test('delivery cues follow actual drops in current and stored boards without using a move or hint',()=>{
 for(const catalog of [journeyLevels,campaignV4]){
  const stages=catalog.filter(config=>config.delivery);
  assert.ok(stages.length>=20);
  for(const config of stages){
   let state=createCampaignPuzzle(config.id,config.revision),seen=false;
   while(state.status==='playing'){
    const original=structuredClone(state);
    const lane=deliveryLane(state,config);
    const note=deliveryNote(state,config);
    assert.deepEqual(state,original);
    const indices=state.board.flatMap((tile,i)=>tile.terrain==='gift'?[i]:[]);
    if(state.cleared<config.ice.length){
     assert.equal(lane,undefined);
     assert.equal(note,'');
    }else if(indices.length){
     seen=true;
     const {cols,size}=grid(state.board.length);
     const closest=indices.find(i=>Math.floor(i/cols)===Math.floor(indices.at(-1)/cols));
     assert.equal(lane.gift,closest);
     assert.equal(lane.column,closest%cols+1);
     assert.equal(lane.exit,size-cols+closest%cols);
     assert.equal(lane.distance,(lane.exit-closest)/cols);
     assert(lane.distance>0);
     assert.match(note,/출구|exit/);
     assert.match(retryAdvice(state,config),/선물|gift/);
    }else{
     assert.equal(lane,undefined);
     assert.match(note,/완료|Delivered/);
    }
    state=applyMove(state,...bestHint(state).pair).state;
   }
   assert(seen);
   assert.equal(state.status,'won');
   assert.equal(deliveryLane(state,config),undefined);
   assert.equal(deliveryNote(state,config),'');
   assert.equal(state.hintTurn,undefined);
   assert(!state.assisted);
   assert.equal(starsFor(state),3);
  }
 }
});
