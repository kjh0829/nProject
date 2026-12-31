import assert from 'node:assert/strict';
import {order} from '../docs/campaign.mjs';
import {emptyAvatar,wishAvatar} from '../docs/avatar-core.mjs';
import {currentFair} from '../docs/fair-core.mjs';
import {stageEstimate,dailyStatus} from '../docs/playtime.mjs';
import {afterDaily} from '../docs/daily-route.mjs';
import {stopwatch} from '../docs/play-session.mjs';

for(const id of order){
 assert.match(stageEstimate(id),/^약 [12](~3)?분$/);
 assert.equal(stageEstimate(id,6),'약 1분');
}
assert.equal(stageEstimate(order[24]),'약 2~3분');
const wallet=wishAvatar(emptyAvatar(),'rose-silk-top').value;
const day=Date.UTC(2026,2,1);
wallet.fair=currentFair(wallet,day);
assert.equal(dailyStatus(wallet,day),'');
wallet.fair.daily=15;
assert.match(dailyStatus(wallet,day),/퍼즐/);
wallet.stamps={last:wallet.fair.day};
assert.match(dailyStatus(wallet,day+86399999),/퍼즐·코디/);
assert.equal(dailyStatus(wallet,day+86400000),'');
const progress={records:{},slots:{}};
assert.match(afterDaily(wallet,progress,{}).note,/첫 승/);
assert.equal(afterDaily({...wallet,earned:1000},progress,{}).href,'#avatar?item=rose-silk-top');
progress.slots[1]={state:{turns:[{}],moves:4,status:'playing'}};
assert.match(afterDaily(wallet,progress,{}).title,/이어하기 1 · 약 1분/);
progress.slots={};
for(const id of order)progress.records[id]={stars:3,score:100,moves:3};
assert.equal(afterDaily(wallet,progress,progress.records).href,'#play?style=regions');

const tick=stopwatch(0);
tick(1000,'tour',true);
tick(2500,'effects',true);
tick(3320,'tour');
tick(4000,null);
tick(204000,'style');
tick(284000,'style',true);
const final=tick(286000,null);
assert.equal(final.first,'tour');
assert.deepEqual(final.times,{other:1000,tour:2180,effects:820,style:62000,play:0,daily:0});
