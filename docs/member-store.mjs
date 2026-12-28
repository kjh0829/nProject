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
async function request(action,args){
 try{
  const r=await fetch('/api/wallet',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({owner:m.owner,rev:m.rev,action,args})});
  if(r.status===401)location.replace('/');
  if(!r.ok)throw Error();
  const result=await r.json();
  if(result.rev!==m.rev){
   Object.assign(m,{value:result.value,rev:result.rev,seed:result.seed,records:result.records});
   localStorage.setItem(AVATAR_KEY,JSON.stringify(result.value));
   window.dispatchEvent(new Event('teum-avatar-changed'));
  }
  return result;
 }catch{return {ok:false,value:m.value,reason:'storage'};}
}
const send=(action,n)=>(...args)=>{
 const values=Array.from({length:n},(_,i)=>args[i]);
 tail=tail.then(()=>request(action,values));
 return tail;
};
export const ensureAvatar=send('ensureAvatar',0);
export const openThemeBox=send('openThemeBox',1);
export const purchaseAvatar=send('purchaseAvatar',1);
export const equipAvatar=send('equipAvatar',2);
export const setDyes=send('setDyes',1);
export const setAvatarLook=send('setAvatarLook',2);
export const claimAvatarGame=send('claimAvatarGame',1);
export const claimWardrobeRewards=send('claimWardrobeRewards',1);
export const purchaseAndWearAvatar=send('purchaseAndWearAvatar',1);
export const toggleFavorite=send('toggleFavorite',1);
export const setAvatarWish=send('setAvatarWish',1);
export const setOutfitTarget=send('setOutfitTarget',1);
export const saveLook=send('saveLook',3);
export const loadLook=send('loadLook',1);
export const setAvatarBackground=send('setAvatarBackground',1);
export const saveFirstLook=send('saveFirstLook',1);
export const skipFirstLook=send('skipFirstLook',0);
export const claimWeek=send('claimWeek',1);
export const saveFair=send('saveFair',1);
export const claimVisit=send('claimVisit',0);
export const switchModel=send('switchModel',1);
export const earnStamp=send('earnStamp',1);
