import assert from 'node:assert/strict';
import test from 'node:test';
import {order,chapters,journeyLevels} from '../docs/campaign.mjs';
import {emptyAvatar,validAvatar} from '../docs/avatar-core.mjs';
import {milestones,prizeLabels} from '../docs/stage-prizes.mjs';
import {routeOptions,tourLead,rememberReplay} from '../docs/solo-goals.mjs';
import {encoreLink} from '../docs/encore.mjs';
import {afterDaily} from '../docs/daily-route.mjs';

function fixture(stars=3){
 const wallet=emptyAvatar(),progress={records:{},slots:{}};
 for(const id of order)progress.records[id]={stars,score:25000,moves:6};
 wallet.choices={};
 for(const c of chapters)for(const k of Object.keys(prizeLabels(c))){
  if(!milestones(c.id,progress)[k])continue;
  const key=c.id+'-'+k;
  wallet.choices[key]=key;
  wallet.owned.push(key);
 }
 assert(validAvatar(wallet));
 return {wallet,progress};
}
test('last jacket at 466 stars shows a one-replay route to both models and the daily result',()=>{
 const {progress:p,wallet:w}=fixture();
 const key='citrus-lane-gold';
 delete w.choices[key];w.owned.splice(w.owned.indexOf(key),1);
 p.records[1]={stars:1,score:420,moves:10};
 const copy=structuredClone([w,p]);
 for(const day of [0,1,2,3,4,7,19]){
  const step=tourLead(routeOptions(p,w,day,[{id:'other'}]));
  assert.deepEqual([step.id,step.target,step.stars,step.limit,step.to,step.rounds],[1,15,13,6,3,1]);
 }
 assert.equal(encoreLink(p,w,p.records).offer.item.id,key);
 assert.equal(afterDaily(w,p,p.records).href,'#challenge?journey=1');
 assert.deepEqual([w,p],copy);
 assert.equal(encoreLink(p,{...w,body:'male'},p.records).look.item.id,'m-'+key);
 p.records[1]={stars:3,moves:4,score:740};
 assert.equal(tourLead(routeOptions(p,w,0,[],copy[1].records))?.claim,undefined);
 assert.equal(tourLead(routeOptions(p,w,0)).claim.id,key);
 assert.match(afterDaily(w,p,p.records).href,/citrus-lane-gold&choose=1/);
});
test('shortest unlock, pin, partial route, unfinished replay and claim precedence',()=>{
 const {progress:p,wallet:w}=fixture(2);
 for(let d=0;d<20;d++){
  const lead=tourLead(routeOptions(p,w,d));
  assert.equal(lead.rounds,1);
  assert.equal(lead.target-lead.stars,1);
 }
 w.collection={wish:'citrus-lane-gold'};
 const step=tourLead(routeOptions(p,w,2));
 assert.equal(step.rounds,5);
 assert.equal(step.item.id,w.collection.wish);
 const id=order[144];
 p.slots[id]={state:{status:'playing',turns:[1],moves:12}};
 assert.equal(encoreLink(p,w,p.records).id,id);
 assert.equal(afterDaily(w,p,p.records).href,'#challenge?journey='+id);
 p.slots[1]={state:{status:'playing',turns:[1],moves:5}};
 const original=globalThis.localStorage;
 try{
  let last;
  globalThis.localStorage={getItem:()=>last,setItem:(_,v)=>{last=v}};
  rememberReplay(p,id);
  assert.equal(encoreLink(p,w,p.records).id,id);
  p.slots[id].state.status='won';
  assert.equal(encoreLink(p,w,p.records).id,1);
  p.slots[1].state.turns=[];
  assert.equal(encoreLink(p,w,p.records).look.item.id,w.collection.wish);
 }finally{if(original)globalThis.localStorage=original;else delete globalThis.localStorage;}
 delete p.records[order.at(-1)];
 assert.equal(encoreLink(p,w,p.records),undefined);
});
test('complete campaign offers all 20 regions and three distinct boards, even after two weeks',()=>{
 const {progress:p,wallet:w}=fixture();
 const recent=[],seen=new Set();
 for(let d=0;d<40;d++){
  const {goals,complete}=routeOptions(p,w,d,[],p.records,recent);
  assert(complete);assert.equal(goals.length,156);
  const ids=goals.slice(0,3).map(g=>g.id);
  assert.equal(new Set(ids.map(id=>journeyLevels[id-1].chapter)).size,3);
  assert(!recent.slice(-3).some(g=>ids.includes(g.id)));
  seen.add(journeyLevels[ids[0]-1].chapter);
  recent.push({day:d,id:ids[0]});
 }
 assert.equal(seen.size,20);
 assert.equal(new Set(recent.map(g=>g.id)).size,40);
 const missing=chapters.map(c=>({id:c.id}));
 const goals=[0,1].map(d=>routeOptions(p,w,d,missing).goals[0]);
 assert(goals[0].cover);
 assert(goals[1].score>0);
});
