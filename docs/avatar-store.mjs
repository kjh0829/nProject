import {starterPatch,validTarget,firstGiftAvailable} from './debut.mjs';
import {openBox} from './theme-boxes.mjs';
import {changeModel,stampOutfit} from './runway-core.mjs';
import {currentFair,updateFair} from './fair-core.mjs';
import {allowSave} from './backup-guard.mjs';
import {countGame,updateWeek,period} from './week-core.mjs';
import {isFor} from './menswear.mjs';
import {itemById,regularId,owns} from './avatar-data.mjs';
import {choiceKey,chosenPiece,migrateShared} from './outfit-choices.mjs';
import {milestones} from './stage-prizes.mjs';
import {collectionOf,unlockedPrizes} from './collection-core.mjs';
import {readJourney} from './journey-saves.mjs';
import {firstCuts,emptyAvatar,validAvatar,buyAvatarItem,wearAvatarItem,changeAvatarLook,grantAvatarReward,dressAvatar,wishAvatar,saveAvatarLook,loadAvatarLook} from './avatar-core.mjs';
import {gameReceipt} from './game-receipt.mjs';
export const AVATAR_KEY='teum-avatar-v1';
export function readAvatar(storage){try{storage??=globalThis.localStorage;const raw=storage.getItem(AVATAR_KEY);if(raw===null)return {value:emptyAvatar(),writable:true,exists:false};const value=migrateShared(JSON.parse(raw));if(!validAvatar(value))throw Error();return {value,writable:true,exists:true};}catch{return {value:emptyAvatar(),writable:false,exists:false};}}
async function transact(update,storage){
 const work=()=>{
  try{
   storage??=globalThis.localStorage;
   const current=readAvatar(storage);
   if(!allowSave(storage)||!current.writable)return {ok:false,reason:'storage',value:current.value};
   const result=update(current.value,current.exists);
   if(!result.ok)return result;
   // A newly saved outfit takes precedence over the temporary weekly look.
   if(result.value.routine?.trial&&result.value.equipped!==current.value.equipped){
    result.value={...result.value,routine:{...result.value.routine,trial:false}};
   }
   if(!validAvatar(result.value))return {ok:false,reason:'invalid',value:current.value};
   if(!current.exists||JSON.stringify(result.value)!==JSON.stringify(current.value)){
    storage.setItem(AVATAR_KEY,JSON.stringify(result.value));
   }
   if(typeof window!=='undefined')window.dispatchEvent(new Event('teum-avatar-changed'));
   return result;
  }catch{return {ok:false,reason:'storage',value:readAvatar(storage).value};}
 };
 try{return globalThis.navigator?.locks?.request?await navigator.locks.request(AVATAR_KEY,work):work();}
 catch{return {ok:false,reason:'storage',value:readAvatar(storage).value};}
}
export const ensureAvatar=storage=>transact((value,exists)=>({ok:true,value:exists?value:{...value,welcomeLook:true}}),storage);
export const openThemeBox=(action,storage)=>transact(v=>{
 const progress=readJourney(storage);
 if(!progress.writable)return {ok:false,value:v,reason:'storage'};
 return openBox(v,progress.value,action);
},storage);
export const purchaseAvatar=(id,storage)=>transact(v=>buyAvatarItem(v,id),storage);
export const equipAvatar=(slot,id,storage)=>transact(v=>wearAvatarItem(v,slot,id),storage);
// A deliberate choice after claiming. Switching models and equipping the
// claimed edition share one revision, without purchasing or consuming a slot.
export const wearPrize=(id,storage)=>transact(v=>{
 const item=itemById(regularId(id));
 if(!item?.reward||!owns(v.owned,id)||chosenPiece(v,item)!==item.id)
  return {ok:false,reason:'not-owned',value:v};
 const model=changeModel(v,item.body||'female');
 return model.ok?wearAvatarItem(model.value,item.slot,id):model;
},storage);
export const setDyes=(dyes,storage)=>transact(value=>({ok:true,value:{...value,dyes:{...dyes}}}),storage);
export const setAvatarLook=(key,id,storage)=>transact(v=>changeAvatarLook(v,key,id),storage);
export async function claimAvatarGame(game,storage){
 let receipt;
 try{
  receipt=game?.kind==='lab'?(await import('./avatar-reward-core.mjs')).avatarGameReceipt(game):gameReceipt(game);
 }catch{return {ok:false,reason:'ineligible'};}
 return receipt?transact(v=>countGame(grantAvatarReward(v,receipt)),storage):{ok:false,reason:'ineligible'};
}

function grantPieces(v,items,storage){
 const rewards=items.filter(i=>i?.reward&&!v.owned.includes(i.id));
 if(!rewards.length)return {ok:true,value:v};
 const progress=readJourney(storage);
 if(!progress.writable||rewards.some(i=>!milestones(i.edition,progress.value)?.[i.reward]))return {ok:false,reason:'locked',value:v};
 const choices={...v.choices};
 for(const item of rewards){
  const key=choiceKey(item);
  if(chosenPiece(v,item)||choices[key]&&choices[key]!==item.id)return {ok:false,reason:'chosen',value:v};
  choices[key]=item.id;
 }
 return {ok:true,value:{...v,choices,owned:[...v.owned,...new Set(rewards.map(i=>i.id))]}};
}
export const claimWardrobeRewards=(ids,storage)=>transact(v=>{
 const items=Array.isArray(ids)?ids.map(id=>itemById(regularId(id))):[];
 if(!items.length||items.some(i=>!i?.reward))return {ok:false,reason:'invalid',value:v};
 return grantPieces(v,items,storage);
},storage);
export const purchaseAndWearAvatar=(patch,storage)=>transact(v=>{
 // Previewing or applying a look must never use up a stage choice.
 if(Object.values(patch||{}).some(id=>itemById(id)?.reward&&!owns(v.owned,id)))return {ok:false,reason:'locked',value:v};
 return dressAvatar(v,patch);
},storage);
export const toggleFavorite=(id,storage)=>transact(v=>{
 const item=itemById(id);
 if(!item||item.slot==='hair'&&!isFor(item,v.body))return {ok:false,reason:'invalid',value:v};
 const collection=collectionOf(v),ids=new Set(collection.favorites||[]);
 if(!ids.delete(id))ids.add(id);
 return {ok:true,value:{...v,collection:{...collection,favorites:[...ids],wish:collection.wish===id&&!ids.has(id)?null:collection.wish}}};
},storage);
export const setAvatarWish=(id,storage)=>transact(v=>wishAvatar(v,id),storage);
export const setOutfitTarget=(outfit,storage)=>transact(v=>{
 const target={body:v.body||'female',outfit};
 if(!validTarget(v,target))return {ok:false,reason:'invalid',value:v};
 return {ok:true,value:{...v,collection:{...collectionOf(v),wish:null,target}}};
},storage);
export const saveLook=(index,name,patch,storage)=>transact(v=>saveAvatarLook(v,index,name,patch),storage);
export const loadLook=(index,storage)=>transact(v=>loadAvatarLook(v,index),storage);
export const setAvatarBackground=(id,storage,journeyStorage)=>transact(v=>{
 const progress=readJourney(journeyStorage ?? storage);
 if (id !== 'studio' && (!progress.writable || !unlockedPrizes(progress.value).some(p=>p.id===id))) {
  return {ok:false,reason:'locked',value:v};
 }
 return {ok:true,value:{...v,collection:{...collectionOf(v),background:id}}};
},storage);

export const saveFirstLook=({body,hair,face,skin,set='berry',keepOutfit=false},storage)=>transact(current=>{
 body??=current.body||'female';
 const switched=changeModel(current,body),v=switched.value;
 const patch=starterPatch(body,set);
 if(!switched.ok||!patch||!firstGiftAvailable(current)||!firstCuts(body).includes(hair))
  return {ok:false,value:current,reason:'invalid'};
 const next=keepOutfit===true?current:{...v,skin,face,equipped:{...v.equipped,...patch,hair}};
 const owned=[...new Set([...next.owned,hair,...Object.values(patch)])];
 return {ok:true,value:{...next,owned,firstHair:hair,debut:{body,set},welcomeLook:false}};
},storage);
export const skipFirstLook=storage=>transact(v=>({ok:true,value:v.welcomeLook?{...v,welcomeLook:false}:v}),storage);

export const claimWeek=(action,storage)=>transact((v,exists)=>updateWeek(exists?v:{...v,welcomeLook:true},action),storage);

export const saveFair=(action,storage)=>transact(v=>{
 const journey=readJourney(storage);
 if(!journey.writable)return {ok:false,reason:'storage',value:v};
 // Tapping the selected swatch is never a request to erase custom colors.
 if(action.type==='style'&&action.id===(v.fair?.style||0)&&action.restoreDyes===undefined)return {ok:true,value:v};
 const result=updateFair(v,action,journey.value.records);
 if(result.ok&&action.type==='style'&&action.restoreDyes!==undefined){
  result.value={...result.value,dyes:action.restoreDyes};
  return result;
 }
 if(result.ok&&action.type==='style'&&v.dyes){
  const {top,bottom,shoes,...dyes}=v.dyes;
  result.value={...result.value,dyes};
 }
 return result;
},storage);

// Re-read both clocks and both balances inside the same wallet lock.
// Old saves start their return clock on the first eligible visit.
export const claimVisit=(storage,clock=Date.now)=>transact((value,exists)=>{
 const now=clock(),today=period(now);
 const wallet=exists?value:{...value,welcomeLook:true};
 const stamp=updateWeek(wallet,{...today,key:'checkin'},now);
 const checked=stamp.ok?stamp.value:wallet;
 const f=currentFair(checked,now);
 const visit=updateFair(checked,{type:f.returning?'return':'visit'},{},now);
 if(!visit.ok)return visit;
 return {...visit,attendance:stamp.points||0,returnBonus:visit.pay};
},storage);

export const switchModel=(body,storage)=>transact(v=>changeModel(v,body),storage);
export const earnStamp=(day,storage,clock=Date.now)=>transact(v=>stampOutfit(v,day,clock()),storage);
