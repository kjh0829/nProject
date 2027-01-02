// All poses are presentation state. The photograph and the member's
// wardrobe keep the final pose, even when a transition is interrupted.
export function poseFrame(pose,{wave=0,joy=1,step=1,sway=0,trail=0,time=1}={}){
 const tilt=pose==='victory'?.071*joy:pose==='runway'?-.029*step:
  pose==='wave'?-.035+.008*wave:sway;
 return {pose,tilt,wave,joy,step,trail,time};
}
const ease=t=>t*t*(3-2*t);
const bound=t=>Math.min(1,Math.max(0,t));
export function gestureSample(kind,t){
 t=bound(t);
 const pulse=t>0&&t<1?Math.sin(Math.PI*t)**2:0;
 switch(kind){
  case 'wave':return poseFrame(kind,{time:t,wave:Math.sin(3*Math.PI*t)*pulse});
  case 'victory':return poseFrame(kind,{time:t,joy:.19+.81*ease(bound(t/.59))-.12*Math.sin(Math.PI*bound((t-.59)/.41))**2});
  case 'runway':{
   // The shoe arrives first. The back panel settles a little later.
   const step=ease(bound(t/.76));
   const trail=(ease(bound((t-.13)/.87))-step)*.09;
   // Shift the shoulders over the supporting leg before landing.
   const frame=poseFrame(kind,{time:t,step,trail});
   if(step<1)frame.tilt+=.019*Math.sin(Math.PI*step);
   return frame;
  }
  case 'shoes':return poseFrame('idle',{time:t,step:.42*pulse,sway:.018*pulse});
  default:return poseFrame('idle',{time:t,sway:.024*pulse,trail:-.018*pulse});
 }
}
export function motionAllowed(){
 return !document.hidden&&!document.body.classList.contains('gentle')&&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// The player borrows a dressed plate for one short pass. A hidden tab,
// modal, replacement canvas or reduced-motion preference ends it immediately.
export function playGesture(canvas,kind,rig,active){
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=document.documentElement.classList.contains('compact-fx');
 const duration=({wave:1120,victory:710,runway:920})[kind]||680;
 // Keep a stable cadence on both 60 and 120 Hz panels. Waiting a fixed
 // 38 ms after each refresh used to round down to 20 fps on 60 Hz phones.
 const interval=1000/(compact?18:30);
 let request=0,previous,elapsed=0,painted=-1,done=false;
 const dialog=canvas.closest('dialog');
 const allowed=()=>canvas.isConnected&&canvas.width&&active()&&motionAllowed()&&
  (dialog?dialog.open:!document.querySelector('dialog[open]'));
 const observer=new MutationObserver(check);
 function stop(restore=true){
  if(done)return;
  done=true;
  cancelAnimationFrame(request);
  media.removeEventListener('change',check);
  document.removeEventListener('visibilitychange',check);
  observer.disconnect();
  delete canvas.dataset.gesture;
  try{if(restore&&canvas.width&&painted>=0)rig.draw();}
  finally{rig.close();rig=null;}
 }
 function check(){if(!allowed())stop()}
 function tick(now){
  if(!allowed()){stop();return;}
  // A texture decode or a busy mobile frame should not skip the whole
  // swing. Resume with a bounded step. Settle after a suspended interval.
  const delta=Math.max(0,now-(previous??now));
  previous=now;
  if(delta>1000){stop();return;}
  elapsed+=Math.min(delta,duration/6);
  if(elapsed>=duration){stop();return;}
  const due=Math.floor((elapsed+.5)/interval);
  if(due>painted){
   painted=due;
   const t=elapsed/duration;
   try{rig.draw(gestureSample(kind,t));}
   catch{stop();return;}
  }
  request=requestAnimationFrame(tick);
 }
 if(allowed()){
  media.addEventListener('change',check);
  document.addEventListener('visibilitychange',check);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  observer.observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['open','hidden']});
  // The renderer also supports immediate stills, so its returned
  // canvas contains the final pose. Never present that pose for one
  // refresh before rewinding to the start of the step.
  painted=0;
  // Wave and try-on start in their authored still. Only the runway
  // and raised knee need a different first frame.
  try{if(kind==='runway'||kind==='victory')rig.draw(gestureSample(kind,0));}
  catch{stop();return {dispose:stop,pixels:0};}
  canvas.dataset.gesture=kind;
  request=requestAnimationFrame(tick);
 }else stop();
 return {dispose:stop,get pixels(){return rig?.pixels||0}};
}
