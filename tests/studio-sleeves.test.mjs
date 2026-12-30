import assert from 'node:assert/strict';
import {test} from 'node:test';
import {raisedArm} from '../docs/studio-pose-arms.mjs';

const distance=([a,b],[x,y])=>Math.hypot(x-a,y-b);

test('Both arm segments retain the original dyed sleeve lengths throughout the motion',()=>{
 for(const male of [false,true])for(const wave of [false,true]){
  const sockets=[];
  for(let frame=0;frame<=40;frame++){
   const {s,e,w,elbow,wrist,turn}=raisedArm(male,wave,{wave:frame/20-1,joy:frame/40});
   assert.ok(Math.abs(distance(s,e)-distance(s,elbow))<1e-8);
   assert.ok(Math.abs(distance(e,w)-distance(elbow,wrist))<1e-8);
   assert.ok(wrist[1]+70<elbow[1]);
   assert.ok(Number.isFinite(turn));
   sockets.push(wrist);
  }
  assert.ok(distance(sockets[0],sockets.at(-1))>15);
  const rest=raisedArm(male,wave);
  assert.deepEqual(rest.wrist,sockets[wave?20:40]);
  assert.deepEqual(raisedArm(male,wave,{joy:8,wave:3}).wrist,sockets.at(-1));
 }
});

test('Victory opens clear of two hairstyles and finishes on the original still',()=>{
 const start={joy:.19},pose=raisedArm(false,false,start);
 const still=raisedArm(false,false);
 for(const hair of ['hair-silver','hair-aurora']){
  const {s,e,w,elbow,wrist}=raisedArm(false,false,start,hair);
  assert(wrist[0]<pose.wrist[0]-15);
  assert(Math.abs(distance(s,e)-distance(s,elbow))<1e-8);
  assert(Math.abs(distance(e,w)-distance(elbow,wrist))<1e-8);
  assert.deepEqual(raisedArm(false,false,{joy:1},hair),still);
  assert.deepEqual(raisedArm(true,false,start,hair),raisedArm(true,false,start));
  assert.deepEqual(raisedArm(false,true,{wave:-1},hair),raisedArm(false,true,{wave:-1}));
 }
 assert.deepEqual(raisedArm(false,false,start,'hair-cocoa'),pose);
});
