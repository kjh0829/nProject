import {motionAllowed,playGesture} from './studio-movement.mjs';
import {signature} from './showcase-core.mjs';
import {itemById} from './avatar-data.mjs';
import {period,trialOutfit} from './week-core.mjs';
import {msg} from './locale.mjs';
// A DOM boundary around optional, bounded Canvas artwork. No SVG mesh enters UI.
let renderer=null,pending=null,failed=false,notified=false,suspended=false;
const records=new Map();
const signal=target=>window.dispatchEvent(new CustomEvent('teum-avatar-art-ready',{detail:{target}}));
function notice(){
 if(notified)return;notified=true;
 const box=document.createElement('div');box.id='avatar-render-notice';box.className='avatar-render-notice';box.setAttribute('role','status');
 const copy=document.createElement('span');copy.textContent=msg('캐릭터 미리보기를 불러오지 못했어요. 게임과 기록은 계속 이용할 수 있습니다.');
 const retry=document.createElement('button');retry.type='button';retry.textContent=msg('다시 불러오기');retry.onclick=()=>location.reload();
 box.append(copy,retry);document.querySelector('header')?.after(box);
}
const fallback=(target,state)=>{const el=document.createElement('span');el.className='avatar-render-fallback';el.dataset.avatarRenderState=state;el.textContent=state==='failed'?msg('미리보기를 불러오지 못했어요.'):msg('캐릭터를 불러오는 중…');target.replaceChildren(el);};
function drop(canvas){if(canvas)canvas.width=canvas.height=0;}
function release(record,retain=false){
 const {target}=record;
 if(records.get(target)!==record)return;
 record.play?.dispose(false);
 record.idle?.dispose();
 records.delete(target);
 const still=record.canvas||record.still;
 // Keep one last painted frame on the mirror while the next garment loads.
 // Its markers and accessible name must never represent the new selection.
 if(retain&&still?.width&&target.contains(still)){
  still.dataset.avatarRenderState='previous';
  still.setAttribute('aria-hidden','true');
  still.replaceChildren();
  return still;
 }
 drop(still);
 if(record.still)target.removeAttribute('aria-busy');
 target.replaceChildren();
}
function retireStill(record){
 if(!record.still)return;
 drop(record.still);record.still=null;
 record.target.removeAttribute('aria-busy');
}
export function releaseAvatar(container){for(const record of records.values())if(record.target===container||container.contains(record.target))release(record);container.replaceChildren();}
export const isAvatarArtReady=()=>!!renderer&&!failed;
export const hasAvatarPreview=target=>records.get(target)?.canvas?.width>0;
export function ensureAvatarArt(){
 if(failed)return Promise.reject(Error(msg('캐릭터 미리보기를 다시 불러온 뒤 시도해 주세요.')));
 if(!pending)pending=import('./avatar-wardrobe-renderer.mjs?v=44').then(module=>{if(typeof module.renderAvatarCanvas!=='function')throw Error('Missing avatar renderer');renderer=module;queueMicrotask(()=>signal(null));return module;}).catch(error=>{failed=true;notice();signal(null);throw Error(msg('캐릭터 미리보기를 다시 불러온 뒤 시도해 주세요.'),{cause:error});});
 return pending;
}
export async function createAvatarImage(value,options={}){try{const module=await ensureAvatarArt();return await module.renderAvatarCanvas(value,options);}catch(error){throw Error(msg('캐릭터 미리보기를 다시 불러온 뒤 시도해 주세요.'),{cause:error});}}
export const avatarPreviewStats=()=>({activePreviews:records.size,motionPixels:[...records.values()].reduce((n,r)=>n+(r.idle?.pixels||0)+(r.play?.pixels||0),0),canvasPixels:[...records.values()].reduce((n,r)=>{const c=r.canvas||r.still;return n+(c?.width||0)*(c?.height||0)},0)});
export function renderAvatar(target,value={},options={}){
 if(suspended)return;
 if(!options.outfit&&value.routine?.trial&&value.routine.week===period().week&&
    target.matches('[data-home-avatar],[data-avatar-mini],.map-player,#result-player')){
  options={...options,outfit:{...value.equipped,...trialOutfit(value.routine.week,value.routine.trialTheme)}};
 }
 if(target.matches('[data-home-avatar],#avatar-stage,#result-player,.catwalk .mix-model,[data-avatar-mini]')){
  const pieces=Object.values(options.outfit||value.equipped||{}).map(itemById);
  target.classList.toggle('rare-look',pieces.some(p=>p?.box||p?.reward==='gold'));
  target.dataset.signature=signature(value).level;
 }
 const framing=options.framing||'full';
 const size=options.thumbnail?{width:192,height:192}:options.mini?{width:152,height:280}:framing==='slot'?{width:420,height:420}:framing==='portrait'?{width:400,height:650}:options.zoom?{width:656,height:1536}:{width:560,height:1312};
 const key=JSON.stringify([value.body,value.skin,value.eyeShape||'classic',value.face,options.pose||'idle',options.replay,value.dyes,options.frame,!!options.upperBody,!!options.floor,!!options.fitting,!!options.mini,value.fair?.style,value.equipped,options.outfit,framing,options.focusSlot,!!options.zoom,!!options.thumbnail]);
 const previous=records.get(target);if(previous?.key===key){if(previous.canvas)options.onReady?.();return;}
 let gesture;
 if((target.matches('[data-home-avatar],#result-player,.catwalk .mix-model,.reward-lineup>div,.bx-model')||
    (target.id==='avatar-zoom-stage'&&!options.frame&&options.replay))&&['wave','victory','runway'].includes(options.pose)){
  gesture=options.pose;
 }else if(target.id==='avatar-stage'&&previous&&(!options.frame||options.fitting)&&options.pose==='idle'){
  const before=previous.options.outfit||previous.value.equipped,after=options.outfit||value.equipped;
  if(after?.shoes!==before?.shoes)gesture='shoes';
  else if(after?.top!==before?.top||after?.bottom!==before?.bottom)gesture='fit';
 }
 const mirror=target.id==='avatar-stage'||target.id==='avatar-zoom-stage';
 const still=previous&&release(previous,mirror);
 const record={target,key,canvas:null,still,value,options};
 records.set(target,record);
 if(still)target.setAttribute('aria-busy','true');
 else fallback(target,'loading');
 const isCurrent=()=>records.get(target)===record&&target.isConnected&&!target.closest('[hidden]');
 void (async()=>{
  const module=await ensureAvatarArt();if(!isCurrent())return;
  let rig;
  const onPoseRig=gesture&&motionAllowed()?r=>{rig=r}:undefined;
  const image=await module.renderAvatarCanvas(value,{...options,...size,isCurrent,onPoseRig,
   warmHome:!!window.runway&&target.matches('[data-home-avatar]')});
  if(!isCurrent()){rig?.close();image.width=image.height=0;return;}
  image.className='avatar-sprite avatar-raster';image.dataset.avatarRenderState='ready';
  if(options.decorative)image.setAttribute('aria-hidden','true');else{image.setAttribute('role','img');image.setAttribute('aria-label',msg('내 캐릭터 · ')+[...image.children].map(el=>el.dataset.item).join(', '));}
  record.canvas=image;target.replaceChildren(image);retireStill(record);
  if(rig)record.play=playGesture(image,gesture,rig,isCurrent);
  options.onReady?.();signal(target);
  if(target.matches('[data-home-avatar],#avatar-stage,#avatar-zoom-stage') && isCurrent()){
   // Motion is optional. A missing animation module must not hide the still.
   void import('./home-expression.mjs?v=2').then(({greet})=>{
    if(isCurrent())record.idle=greet(image,active=>module.prepareAvatarMotion(image,value,{
     ...options,...size,isCurrent:()=>isCurrent()&&active()
    }));
   }).catch(()=>{});
  }
 })().catch(error=>{if(error.name==='AbortError'||!isCurrent())return;retireStill(record);fallback(target,'failed');notice();signal(target);});
}
// The result may first request a costume sheet while the device is offline.
if(window.runway)window.addEventListener('online',()=>{
 const retry=[...records.values()].filter(r=>r.target.querySelector('[data-avatar-render-state="failed"]'));
 if(!retry.length)return;
 if(failed){failed=false;pending=null;}
 document.getElementById('avatar-render-notice')?.remove();
 notified=false;
 for(const record of retry){
  release(record);
  if(record.target.isConnected)renderAvatar(record.target,record.value,record.options);
 }
});
function releaseHidden(){for(const record of records.values())if(!record.target.isConnected||record.target.closest('[hidden]'))release(record);}
new MutationObserver(releaseHidden).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
function suspend(){
 if(suspended)return;
 suspended=true;
 for(const record of records.values())release(record);
 renderer?.clearAvatarTextureCache();
}
function resume(){if(suspended){suspended=false;signal(null);}}
window.addEventListener('teum-language-changing',suspend);
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume();});
