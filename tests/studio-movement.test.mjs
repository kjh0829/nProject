import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gestureSample,poseFrame} from '../docs/studio-movement.mjs';

test('The wrist, torso and step settle at the selected photograph',()=>{
 for(const pose of ['wave','victory','runway']){
  const still=poseFrame(pose);
  const final=gestureSample(pose,1);
  assert.equal(final.pose,still.pose);
  for(const k of ['tilt','wave','joy','step','trail']){
   assert(Math.abs(still[k]-final[k])<1e-12,pose+' '+k);
  }
 }
 const wave=[0,.2,.5,.8,1].map(t=>gestureSample('wave',t).wave);
 assert(wave[1]>0&&wave[2]<0&&wave[3]>0);
 const victory=t=>gestureSample('victory',t).joy;
 assert(victory(0)<victory(.59)&&victory(.8)<victory(1));
});

test('The leading foot arrives before the train settles, and try-ons leave the neutral stance intact',()=>{
 let last=0;
 for(let i=0;i<=100;i++){
  const {step,trail}=gestureSample('runway',i/100);
  assert(step>=last&&step<=1);
  assert(trail<=0&&trail>=-.09);
  last=step;
 }
 const arrived=gestureSample('runway',.8);
 assert.equal(arrived.step,1);
 assert(arrived.trail<0);
 for(const kind of ['fit','shoes']){
  for(const t of [0,.5,1]){
   const sample=gestureSample(kind,t);
   assert.equal(sample.pose,'idle');
   assert.equal(Math.abs(sample.tilt)>.001,t===.5);
   if(kind==='shoes')assert.equal(sample.step>.01,t===.5);
  }
 }
});

test('The torso shifts over the support foot before following the step',()=>{
 const lead=gestureSample('runway',.28);
 assert(lead.tilt>0);
 assert(gestureSample('runway',.67).tilt<0);
 assert.equal(gestureSample('runway',.76).tilt,poseFrame('runway').tilt);
 assert(gestureSample('shoes',.5).tilt>0);
});
