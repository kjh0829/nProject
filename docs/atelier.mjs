import {itemById} from './avatar-data.mjs';
import {isFor} from './menswear.mjs';
import {otherModel} from './runway-core.mjs';
import {activeItem} from './wardrobe-core.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {scenery} from './landscape.mjs';
import {fabric} from './atelier-art.mjs';

const quiet=()=>document.hidden||document.body.classList.contains('gentle')||matchMedia('(prefers-reduced-motion: reduce)').matches;
export const compact=(navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||8)<=4;
document.documentElement.classList.toggle('compact-fx',compact);

export function dressSample(container,value){
 const item=itemById(container.dataset.sample);
 if(!item||container.closest('[hidden]'))return;
 if(container.dataset.wishKind==='box'&&!isFor(item,value.body))value={...value,...otherModel(value)};
 const art=document.createElement('span');
 art.className='sewn-sample';
 art.setAttribute('aria-hidden','true');
 container.append(art);
 renderAvatar(art,value,{decorative:true,thumbnail:true,framing:'slot',focusSlot:item.slot,
  outfit:{...value.equipped,[item.slot]:item.id}});
}

// Travel only on a genuine one-stage advance, not while browsing locked stops.
let previous;
export function rememberStop(current){
 previous=current;
}
export function movePin(portrait,levels,points,current,region){
 const at=levels.findIndex(l=>l.id===current);
 const from=previous;
 previous=current;
 if(at<=0||levels[at-1].id!==from||quiet()||!portrait.animate)return;
 const [x,y]=points[at], [a,b]=points[at-1];
 const dx=(a-x)*region.clientWidth/100,dy=(b-y)*region.clientHeight/100;
 portrait.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate('+dx*.5+'px,'+(dy*.5-18)+'px)',offset:.48},{transform:'none'}],{duration:610,easing:'ease-out'});
}

export function stageDrape(section,id,boss){
 const box=section.querySelector('.puzzle-box');
 const [sky,mist,accent,weather]=fabric(id);
 if(box.dataset.setting===id&&box.classList.contains('showdown')===boss)return;
 box.dataset.setting=id;
 box.classList.toggle('showdown',boss);
 box.style.setProperty('--sky',sky);
 box.style.setProperty('--mist',mist);
 box.style.setProperty('--thread',accent);
 let layer=box.querySelector('.wings');
 if(!layer){
  layer=document.createElement('div');layer.className='wings';layer.setAttribute('aria-hidden','true');
  box.prepend(layer);
 }
 layer.dataset.weather=weather;
 const motifs={
  wave:'<path d="M0 23Q12 11 24 23T48 23M8 32Q20 20 32 32T56 32" fill="none" stroke="currentColor" stroke-width="3"/>',
  snow:'<path d="M24 4v40M7 14l34 20M7 34l34-20M17 8l7 7 7-7M17 40l7-7 7 7" stroke="currentColor" stroke-width="3" fill="none"/>',
  star:'<path d="M24 0Q24 24 44 24Q24 24 24 48Q24 24 4 24Q24 24 24 0"/>',
  leaf:'<path d="M5 39Q4 8 41 6Q40 37 10 40L30 19Z"/>',
  petal:'<path d="M26 43Q-4 21 14 6L23 12L30 5Q48 20 26 43"/>'
 };
 layer.innerHTML=scenery(id,'curtain')+Array.from({length:compact?5:12},(_,i)=>
  `<svg viewBox="0 0 48 48" style="left:${(i*41+4)%94}%;top:${i%2?19+i%5*2:71+i%6*2}%;animation-delay:-${i*1.7}s;width:${14+i%4*7}px">${motifs[weather]}</svg>`).join('');
}

// On tall phones only, use the unused space above the board. The swatch
// measures saved progress, never provisional stars or a second currency.
let stopGoal;
export function stitchGoal(stage,next,wallet){
 stopGoal?.();
 stopGoal=null;
 if(!next)return;
 const item=activeItem(next.item,wallet);
 const shape=item.slot==='shoes'?'M6 11H23Q24 24 40 25L44 34 42 38H6Z':
  item.slot==='bottom'?'M13 6H35L43 40Q24 46 5 40Z':
  'M15 6Q24 17 33 6L45 15 38 24 35 21V42H13V21L10 24 3 15Z';
 const goal=document.createElement('div');
 goal.className='stitch-goal';
 const fill=Math.min(100,Math.round(100*next.done/next.target));
 goal.style.setProperty('--stitched',fill+'%');
 goal.dataset.sample=item.id;
 goal.innerHTML=`<svg viewBox="0 0 48 48" aria-hidden="true">
  <path d="${shape}" fill="#86678b" stroke="#fff0cd" stroke-width="2" stroke-dasharray="4 2"/>
  <path d="${shape}" fill="#ffce64" style="clip-path:inset(${100-fill}% 0 0 0)"/></svg>`;
 const name=document.createElement('span'),count=document.createElement('b');
 name.textContent=item.name;
 count.textContent=next.unit+' '+next.done+'/'+next.target;
 goal.append(name,count);
 stage.append(goal);

 // Container queries decide if there is space. A compact board incurs no
 // texture loads. Keep the vector as a fallback if the renderer is offline.
 function clearSample(){
  const art=goal.querySelector('.sewn-sample');
  if(art){releaseAvatar(art);art.remove();}
 }
 function refresh(){
  if(!goal.offsetHeight||document.hidden){clearSample();return;}
  if(!goal.querySelector('.sewn-sample'))dressSample(goal,{...wallet,dyes:undefined});
 }
 function resume(event){
  if(!event.detail?.target){
   if(!goal.querySelector('canvas'))clearSample();
   refresh();
  }
 }
 const size=new ResizeObserver(refresh);
 size.observe(goal);
 window.addEventListener('teum-avatar-art-ready',resume);
 stopGoal=()=>{
  size.disconnect();
  window.removeEventListener('teum-avatar-art-ready',resume);
  clearSample();goal.remove();
 };
}
