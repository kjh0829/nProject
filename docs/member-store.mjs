import {queueScore} from './member-rank.mjs';
import {syncServerClock} from './week-core.mjs';
import {rewardKey,attemptData} from './journey-play.mjs';
import {salePrice,outfitPrice} from './collection-core.mjs';
import {itemById,owns} from './avatar-data.mjs';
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
async function request(action,args,retry=true,displayedPrice,styling){
 const fail=reason=>({ok:false,value:m.value,reason});
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const r=await fetch('/api/wallet',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
   body:JSON.stringify({owner:m.owner,rev:m.rev,action,args,styling,
    quoteWeek:displayedPrice===undefined?undefined:m.pricing?.week,
    quoteWish:displayedPrice===undefined?undefined:m.pricing?.wishSale?.id,
    quote:displayedPrice??(action==='purchaseAvatar'?salePrice(itemById(args[0])):undefined)})});
  if(r.status===401){m.signOut();return fail('pending');}
  if(r.status===403){
   const profile=await (await fetch('/api/profile',{signal:controller.signal})).json();
   if(profile.member?.owner!==m.owner){location.replace('/');return fail('pending');}
  }
  if(!r.ok)return fail(r.status>=500||[408,409,429].includes(r.status)?'pending':'invalid');
  const result=await r.json();
  syncServerClock(result.serverTime);
  if(result.pricing)m.pricing=result.pricing;
  if(result.acquired&&result.rev>=m.rev)m.acquired=result.acquired;
  if(result.replayWeek&&result.rev>=m.rev)m.replayWeek=result.replayWeek;
  if(result.reason==='price')window.dispatchEvent(new Event('teum-avatar-changed'));
  if(result.rev!==m.rev){
   Object.assign(m,{value:result.value,rev:result.rev,seed:result.seed,records:result.records});
   try{localStorage.setItem(AVATAR_KEY,JSON.stringify(result.value));}catch{}
   window.dispatchEvent(new Event('teum-avatar-changed'));
   if(result.reason==='stale'){
    // Another device or a lost acknowledgement may already have consumed
    // this serial. Use the server snapshot above and never replay it as new.
    if(action==='saveFair'&&args[0]?.type==='round'&&result.value.fair?.serial>args[0].serial)return result;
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
// All festival modes share one server serial. An in-flight round must settle
// before another one can start, even after a reload or if its dialog closed.
function queuedFair(){
 for(const [key,entry] of pending){
  if(entry.action==='saveFair'&&entry.input?.type==='round')return {key,entry};
 }
}
m.pendingFair=()=>{
 const queued=queuedFair();
 if(!queued)return;
 const {key,entry}=queued;
 return {key,mode:entry.input.mode,busy:!!entry.running,volatile:!!entry.volatile};
};
m.retryFair=()=>{
 const queued=queuedFair();
 if(queued)return attempt(queued.key,queued.entry);
};
export function saveFair(action){
 if(action.type!=='round')return fair(action);
 if(queuedFair())return Promise.resolve({ok:false,reason:'waiting'});
 if(action.mode==='daily')queueScore(action);
 return submit('reward:fair:'+action.serial,'saveFair',action);
}
m.rewardCount=()=>pending.size;
m.retryRewards=flush;
m.pendingScore=()=>pending.has('reward:score:'+m.seed);
window.addEventListener('online',flush);
window.addEventListener('pageshow',flush);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush();});
if(navigator.onLine)flush();
export const ensureAvatar=send('ensureAvatar',0);
// Store a lookup key only, never a reusable instruction to spend. The tab's
// session storage is already scoped to this member and trial epoch.
const boxKey='box-check-v1';
let opening;
try{
 const id=sessionStorage.getItem(boxKey);
 if(id&&/^[a-f0-9]{32}$/.test(id))opening={id};
}catch{}
function rememberOpening(order){
 opening=order;
 try{
  if(order)sessionStorage.setItem(boxKey,order.id);
  else sessionStorage.removeItem(boxKey);
 }catch{}
}
m.boxPending=()=>!!opening;
async function verifyBox(){
 if(!opening)return {ok:false,reason:'unconfirmed'};
 const record={id:opening.id},rev=m.rev;
 if(!await readWallet(record))return unresolved();
 rememberOpening(null);
 if(m.rev!==rev)window.dispatchEvent(new Event('teum-avatar-changed'));
 if(!record.receipt)return {ok:false,reason:'unconfirmed',value:m.value};
 const {item,ribbons}=record.receipt;
 return {ok:true,reconciled:true,value:m.value,item:itemById(item),delta:ribbons,duplicate:ribbons===3};
}
m.checkBox=()=>enqueue(verifyBox);
export function openThemeBox(action,shownRev=m.rev){
 return enqueue(async()=>{
  if(opening)return unresolved();
  if(m.rev!==shownRev)return {ok:false,reason:'stale',value:m.value};
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  rememberOpening({id});
  const result=await request('openThemeBox',[{...action,requestId:id}],false);
  if(result.reason==='pending')return verifyBox();
  rememberOpening(null);
  return result;
 });
}
// A lost response does not imply a failed purchase. Reconcile through a
// read-only profile lookup. Never replay a payment when the connection returns.
let checkout=null,checking=null,checkTimer;
m.purchasePending=()=>!!checkout;
const unresolved=()=>({ok:false,value:m.value,reason:'checking'});
// One read-only reconciliation path for purchases, saved looks and first gifts.
// Do not replace a newer wallet or let a response cross account/test boundaries.
async function readWallet(box){
 const owner=m.owner,epoch=m.testEpoch;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
 try{
  const r=await fetch('/api/profile'+(box?'?box='+box.id:''),{cache:'no-store',signal:controller.signal});
  if(r.status===401){m.signOut();return false;}
  if(!r.ok)return false;
  const {member,box:receipt}=await r.json();
  if(!member||member.owner!==owner||member.testEpoch!==epoch||m.owner!==owner||m.testEpoch!==epoch){
   location.replace('/');return false;
  }
  if(!Number.isSafeInteger(member.rev)||member.rev<m.rev||!member.value)return false;
  if(box){
   if(receipt===undefined||receipt&&(!itemById(receipt.item)||receipt.rev>member.rev))return false;
   box.receipt=receipt;
  }
  syncServerClock(member.serverTime);
  if(member.rev>m.rev||box){
   Object.assign(m,member);
   try{localStorage.setItem(AVATAR_KEY,JSON.stringify(m.value));}catch{}
  }
  return true;
 }catch{return false;}
 finally{clearTimeout(timeout);}
}
m.confirmWallet=()=>enqueue(async()=>{
 const rev=m.rev;
 if(!await readWallet())return false;
 if(m.rev!==rev)window.dispatchEvent(new Event('teum-avatar-changed'));
 return true;
});
async function verifyPurchase(){
 const order=checkout;
 if(!order)return;
 try{
  if(!await readWallet()||m.rev<order.rev)return unresolved();
  const owned=order.items.every(id=>owns(m.value.owned,id));
  const worn=!order.patch||Object.entries(order.patch).every(([key,id])=>m.value.equipped[key]===id);
  checkout=null;
  window.dispatchEvent(new CustomEvent('teum-avatar-changed',{detail:{purchase:owned&&worn}}));
  return {ok:owned&&worn,reason:owned?'owned':'unconfirmed',value:m.value,reconciled:true};
 }catch{return unresolved();}
 finally{
  if(checkout===order&&navigator.onLine){
   clearTimeout(checkTimer);
   checkTimer=setTimeout(recheck,order.delay);
   order.delay=Math.min(order.delay*2,60000);
  }
 }
}
function recheck(){
 if(!checkout||checking)return checking;
 clearTimeout(checkTimer);
 checking=enqueue(verifyPurchase).then(result=>{
  if(result)window.dispatchEvent(new CustomEvent('runway-purchase-checked',{detail:result}));
  return result;
 }).finally(()=>{checking=null;});
 return checking;
}
m.checkPurchase=recheck;
window.addEventListener('online',recheck);
window.addEventListener('pageshow',recheck);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)recheck();});
function purchase(action,args,cost,styling){
 const {rev,pricing}=m;
 return enqueue(async()=>{
  if(checkout)return unresolved();
  // A queued wallet action may change the entitlement even if the amount
  // stays the same. Only send the quote the player actually confirmed.
  if(rev!==m.rev||pricing?.week!==m.pricing?.week||pricing?.wishSale?.id!==m.pricing?.wishSale?.id)
   return {ok:false,reason:'stale',value:m.value};
  const result=await request(action,args,false,cost,styling);
  if(result.reason!=='pending'||cost===0)return result;
  const patch=action==='purchaseAndWearAvatar'?args[0]:null;
  const items=patch?Object.values(patch).filter(Boolean):[args[0]];
  checkout={items,patch,rev,delay:3000};
  window.dispatchEvent(new Event('runway-purchase-checking'));
  return verifyPurchase();
 });
}
export const purchaseAvatar=id=>purchase('purchaseAvatar',[id],salePrice(itemById(id)));
export const equipAvatar=send('equipAvatar',2);
export const wearPrize=send('wearPrize',1);
export const setDyes=send('setDyes',1);
export const setAvatarLook=send('setAvatarLook',2);
export const claimWardrobeRewards=send('claimWardrobeRewards',1);
export const purchaseAndWearAvatar=(patch,displayedPrice=outfitPrice(m.value,patch),styling)=>
 purchase('purchaseAndWearAvatar',[patch],displayedPrice,styling);
export const toggleFavorite=send('toggleFavorite',1);
export const setAvatarWish=send('setAvatarWish',1);
export const setOutfitTarget=send('setOutfitTarget',1);
// Do not apply an old slot selection after a queued change to the wallet.
function editLook(action,args,styling){
 const rev=m.rev;
 return enqueue(()=>rev===m.rev?request(action,args,false,undefined,styling):{ok:false,reason:'stale',value:m.value});
}
export const saveLook=(index,name,patch,styling)=>editLook('saveLook',[index,name,patch],styling);
export const loadLook=(index,styling)=>editLook('loadLook',[index],styling);
export const setAvatarBackground=send('setAvatarBackground',1);
export const saveFirstLook=send('saveFirstLook',1);
export const skipFirstLook=send('skipFirstLook',0);
export const claimWeek=send('claimWeek',1);
// A check-in has no user inputs to overwrite. Retry once on a stale revision,
// including a concurrent check-in by another tab of the same member.
export const claimVisit=()=>enqueue(()=>request('claimVisit',[]));
export const switchModel=send('switchModel',1);
export const earnStamp=send('earnStamp',1);
