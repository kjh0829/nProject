import {createAvatarImage} from './avatar-runtime.mjs?canvas=studio-wrap-v11';
import {period,trialOutfit} from './week-core.mjs';

const quiet=matchMedia('(prefers-reduced-motion: reduce)');
let actor;
export function rest(){
 if(!actor)return;
 const {canvas,timer,original}=actor;
 clearTimeout(timer);
 if(original&&canvas.width)canvas.getContext('2d').putImageData(original,80,0);
 canvas.classList.remove('greeting');
 actor=null;
}
export function greet(target,wallet){
 const canvas=target.querySelector('canvas');
 if(!canvas||actor?.canvas===canvas||quiet.matches||document.hidden)return;
 rest();
 const current=actor={canvas};
 const visible=()=>actor===current&&canvas.isConnected&&canvas.width&&document.body.dataset.view==='home'&&!document.hidden&&!quiet.matches;
 const schedule=()=>{current.timer=setTimeout(play,6800);};
 async function play(){
  if(!visible())return;
  if(document.body.classList.contains('gentle')){schedule();return;}
  if(document.querySelector('dialog[open]')||canvas.getBoundingClientRect().bottom<=0){schedule();return;}
  try{
   const ctx=canvas.getContext('2d');
   if(!current.expression){
    // Use the authored face layer at the same camera, size and outfit.
    // Keep just the top crop, not another active full-size canvas.
    const face=wallet.face==='calm'?'smile':'calm';
    const r=wallet.routine;
    const outfit=r?.trial&&r.week===period().week?{...wallet.equipped,...trialOutfit(r.week)}:wallet.equipped;
    const alt=await createAvatarImage({...wallet,face},{outfit,breeze:1,width:560,height:1312,isCurrent:visible});
    try{
     if(!visible()||alt.width!==canvas.width||alt.height!==canvas.height)return;
     const crop=[80,0,400,window.innerWidth<540?640:700];
     current.expression=alt.getContext('2d').getImageData(...crop);
     current.original=ctx.getImageData(...crop);
    }finally{alt.width=alt.height=0;}
   }
   ctx.putImageData(current.expression,80,0);
   canvas.classList.add('greeting');
   current.timer=setTimeout(()=>{
    if(visible()){
     ctx.putImageData(current.original,80,0);
     canvas.classList.remove('greeting');
     schedule();
    }
   },wallet.face==='calm'?850:270);
  }catch{if(actor===current)rest();}
 }
 schedule();
}
window.addEventListener('pagehide',rest);
document.addEventListener('visibilitychange',()=>{if(document.hidden)rest();});
quiet.addEventListener('change',rest);
