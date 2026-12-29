import {queueScore} from './member-rank.mjs';
import {rewardKey,attemptData} from './journey-play.mjs';
import {salePrice,outfitPrice} from './collection-core.mjs';
import {itemById} from './avatar-data.mjs';
import {validAvatar,emptyAvatar} from './avatar-core.mjs';
// Same API as avatar-store.mjs, served only in the private member environment.
export const AVATAR_KEY='teum-avatar-v1';
const m=window.runway;
export function readAvatar(storage){
 if(storage&&storage!==window.localStorage){
  const value=JSON.parse(storage.getItem(AVATAR_KEY));
  return {value:value||emptyAvatar(),writable:!value||validAvatar(value),exists:!!value};
 }
 return {value:structuredClone(m.value),writable:true,exists:true};
}
let tail=Promise.resolve();
function enqueue(fn){
 const run=tail.then(fn);
 tail=run.catch(()=>{});
 return run;
}
async function request(action,args,retry=true,displayedPrice){
 const fail=reason=>({ok:false,value:m.value,reason});
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const r=await fetch('/api/wallet',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
   body:JSON.stringify({owner:m.owner,rev:m.rev,action,args,
    quote:displayedPrice??(action==='purchaseAvatar'?salePrice(itemById(args[0])):undefined)})});
  if(r.status===401){m.signOut();return fail('pending');}
  if(r.status===403){
   const profile=await (await fetch('/api/profile',{signal:controller.signal})).json();
   if(profile.member?.owner!==m.owner){location.replace('/');return fail('pending');}
  }
  if(!r.ok)return fail(r.status>=500||[408,409,429].includes(r.status)?'pending':'invalid');
  const result=await r.json();
  if(result.pricing)m.pricing=result.pricing;
  if(result.reason==='price')window.dispatchEvent(new Event('teum-avatar-changed'));
  if(result.rev!==m.rev){
   Object.assign(m,{value:result.value,rev:result.rev,seed:result.seed,records:result.records});
   try{localStorage.setItem(AVATAR_KEY,JSON.stringify(result.value));}catch{}
   window.dispatchEvent(new Event('teum-avatar-changed'));
   if(result.reason==='stale'){
    if(retry)return request(action,args,false);
    if(action==='claimAvatarGame'||(action==='saveFair'&&args[0]?.type==='round'))return fail('pending');
   }
  }
  return result;
 }catch{return fail('pending');}
 finally{clearTimeout(timeout);}
}
const send=(action,n)=>(...args)=>{
 const values=Array.from({length:n},(_,i)=>args[i]);
 return enqueue(()=>request(action,values,false));
};

// Store replay inputs before starting the request. Only the server computes the grant.
const pending=new Map();
let timer,delay=3000;
for(const key of localStorage.keys().filter(k=>k.startsWith('reward:'))){
 try{
  const item=JSON.parse(localStorage.getItem(key));
  if(item.owner===m.owner&&['claimAvatarGame','saveFair'].includes(item.action))pending.set(key,item);
 }catch{}
}
function schedule(){
 if(!pending.size||!navigator.onLine||timer)return;
 timer=setTimeout(()=>{timer=null;flush();},delay);
 delay=Math.min(60000,delay*2);
}
function attempt(key,entry){
 if(entry.running)return entry.running;
 entry.running=enqueue(async()=>{
  const result=await request(entry.action,[entry.input]);
  if(result.reason==='pending'){
   entry.running=null;
   schedule();
  }else{
   pending.delete(key);
   try{localStorage.removeItem(key);}catch{}
   delay=3000;
   window.dispatchEvent(new CustomEvent('runway-reward',{detail:{key,result}}));
  }
  window.dispatchEvent(new Event('runway-pending'));
  return result;
 });
 return entry.running;
}
function flush(){
 for(const [key,item] of [...pending].sort((a,b)=>a[1].at-b[1].at))attempt(key,item);
}
function submit(key,action,input){
 if(pending.has(key))return attempt(key,pending.get(key));
 const entry={owner:m.owner,action,input,at:Date.now()};
 pending.set(key,entry);
 try{localStorage.setItem(key,JSON.stringify(entry));}catch{entry.volatile=true;}
 return attempt(key,entry).then(result=>entry.volatile&&result.reason==='pending'?{...result,volatile:true}:result);
}
export function claimAvatarGame({kind,state,date}){
 const {seed,level,stage,quest,hour,variant,swaps,score}=state;
 const key=rewardKey(kind,state);
 return submit(key,'claimAvatarGame',{kind,date,state:{seed,level,stage,quest,hour,variant,swaps,score,...attemptData(state)}});
}
const fair=send('saveFair',1);
export function saveFair(action){
 if(action.type==='round'&&action.mode==='daily')queueScore(action);
 return action.type==='round'?submit('reward:fair:'+action.serial,'saveFair',action):fair(action);
}
m.rewardCount=()=>pending.size;
m.retryRewards=flush;
m.pendingScore=()=>pending.has('reward:score:'+m.seed);
window.addEventListener('online',flush);
window.addEventListener('pageshow',flush);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush();});
if(navigator.onLine)flush();
export const ensureAvatar=send('ensureAvatar',0);
export const openThemeBox=send('openThemeBox',1);
export const purchaseAvatar=send('purchaseAvatar',1);
export const equipAvatar=send('equipAvatar',2);
export const setDyes=send('setDyes',1);
export const setAvatarLook=send('setAvatarLook',2);
export const claimWardrobeRewards=send('claimWardrobeRewards',1);
export const purchaseAndWearAvatar=(patch,displayedPrice=outfitPrice(m.value,patch))=>
 enqueue(()=>request('purchaseAndWearAvatar',[patch],false,displayedPrice));
export const toggleFavorite=send('toggleFavorite',1);
export const setAvatarWish=send('setAvatarWish',1);
export const setOutfitTarget=send('setOutfitTarget',1);
export const saveLook=send('saveLook',3);
export const loadLook=send('loadLook',1);
export const setAvatarBackground=send('setAvatarBackground',1);
export const saveFirstLook=send('saveFirstLook',1);
export const skipFirstLook=send('skipFirstLook',0);
export const claimWeek=send('claimWeek',1);
export const claimVisit=send('claimVisit',0);
export const switchModel=send('switchModel',1);
export const earnStamp=send('earnStamp',1);
