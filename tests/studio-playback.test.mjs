import {test} from 'node:test';
import assert from 'node:assert/strict';
import {playGesture,gestureSample} from '../docs/studio-movement.mjs';

// The stage is delivered in its finished pose. The animation must start
// synchronously, without first displaying the final step for a refresh.
test('Mirror controls the first, interrupted and last frames at different display speeds',()=>{
 const saved=new Map();
 function use(name,value){
  saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));
  Object.defineProperty(globalThis,name,{configurable:true,value});
 }
 let next,compact=false;
 const media=new EventTarget();
 const root={classList:{contains:key=>compact&&key==='compact-fx'}};
 use('document',Object.assign(new EventTarget(),{body:root,documentElement:root,querySelector:()=>null}));
 use('MutationObserver',class{observe(){} disconnect(){}});
 use('matchMedia',()=>media);
 use('requestAnimationFrame',fn=>{next=fn;return 1});
 use('cancelAnimationFrame',()=>{next=null});
 const play=()=>{
  const canvas={width:360,isConnected:true,dataset:{},closest:()=>null};
  const frames=[];let closed=0;
  const animation=playGesture(canvas,'runway',{draw:f=>frames.push(f),close:()=>closed++,pixels:500},()=>true);
  assert.deepEqual(frames,[gestureSample('runway',0)]);
  assert.equal(animation.pixels,500);
  return {canvas,frames,finish(){
   assert.equal(next,null);
   assert.equal(canvas.dataset.gesture,undefined);
   assert.equal(animation.pixels,0);
   assert.equal(frames.at(-1),undefined);
   animation.dispose();
   assert.equal(closed,1);
  }};
 };
 try{
  for(const hz of [60,90,120]){
   const run=play();
   for(let i=0;next&&i<2*hz;i++)next(i*1000/hz);
   run.finish();
   assert(run.frames.length>=28&&run.frames.length<=30);
  }
  compact=true;
  const slow=play();
  for(let i=0;next&&i<120;i++)next(i*1000/60);
  slow.finish();
  assert(slow.frames.length>=17&&slow.frames.length<20);
  const late=play();
  next(50);next(520);
  assert(late.frames.at(-1).step<.2);
  media.matches=true;media.dispatchEvent(new Event('change'));
  late.finish();
 }finally{
  for(const [key,descriptor] of saved){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else delete globalThis[key];
  }
 }
});
