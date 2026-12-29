import {signature} from './showcase-core.mjs';
import {giftItems,validTarget} from './debut.mjs';
import {boxLedger} from './theme-boxes.mjs';
import {isFor,matchingOutfit} from './menswear.mjs';
import {validRunway} from './runway-core.mjs';
import {validDyes} from './atelier-color.mjs';
import {validFair} from './fair-core.mjs';
import {validRoutine,routinePoints} from './week-core.mjs';
import {questHour,validQuestClaim} from './quest-data.mjs';
import {collectionOf,validCollection,validOutfit,outfitPrice} from './collection-core.mjs';
import {regularId,owns,avatarItems,avatarSlots,itemById,starterOutfit,studioSkins as skins,studioFaces,eyeShapes,validAppearance} from './avatar-data.mjs';
export const WELCOME_POINTS=100;
const mensWelcome=['hair-part','hair-dandy','hair-comma'];
export const welcomeHair=['hair-cocoa','hair-peach','hair-lilac'];
export const firstCuts=body=>body==='male'?mensWelcome:welcomeHair;
export const emptyAvatar=()=>({version:1,welcome:WELCOME_POINTS,earned:0,spent:0,owned:avatarItems.filter(i=>!i.price).map(i=>i.id),equipped:{...starterOutfit},skin:'peach',face:'smile',claims:{},purchases:{}});
export const avatarBalance=v=>v.welcome+v.earned-v.spent;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function validAvatar(v){
 if(!v||!validDyes(v.dyes)||v.version!==1||v.welcome!==WELCOME_POINTS||!['earned','spent'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0&&v[k]<1e9)||!Array.isArray(v.owned)||new Set(v.owned).size!==v.owned.length||!v.owned.every(id=>!!itemById(id)&&regularId(id)===id)||!object(v.equipped)||!object(v.claims)||!object(v.purchases)||!validAppearance(v)||avatarBalance(v)<0)return false;
 if(!validRunway(v)||v.collection!==undefined&&!validCollection(v.collection,v.owned))return false;
 const rose=look=>look?.dyes?.top===12;
 if((rose(v)||rose(v.partner)||v.collection?.looks.some(rose)||v.partner?.looks.some(rose))&&signature(v).level<2)return false;
 const gifts=giftItems(v);
 if(!gifts||v.collection?.target!==undefined&&!validTarget(v,v.collection.target))return false;
 if(v.firstHair!==undefined&&((!welcomeHair.includes(v.firstHair)&&!mensWelcome.includes(v.firstHair))||!v.owned.includes(v.firstHair)||(!v.debut&&Object.hasOwn(v.purchases,v.firstHair))))return false;

 if(!avatarItems.filter(i=>!i.price).every(i=>v.owned.includes(i.id)))return false;
 if(Object.keys(v.equipped).length!==avatarSlots.length||!avatarSlots.every(({id})=>{const value=v.equipped[id];return ['hat','accessory'].includes(id)&&value===null||owns(v.owned,value)&&itemById(value)?.slot===id;}))return false;
 if(v.routine!==undefined&&!validRoutine(v.routine))return false;
 if(v.fair!==undefined&&!validFair(v.fair))return false;
 const ledger=boxLedger(v);if(!ledger)return false;
 let earned=(v.stamps?.credit||0)+(v.routine?routinePoints(v.routine):0)+(v.fair?.credit||0),spent=ledger.spend;
 if(v.club!==undefined){
  const c=v.club;
  if(!c||![c.credit,c.debit].every(n=>Number.isSafeInteger(n)&&n>=0)||!Array.isArray(c.items)||
    new Set(c.items).size!==c.items.length||!c.items.every(id=>itemById(id)?.price&&v.owned.includes(id)&&!Object.hasOwn(v.purchases,id)))return false;
  earned+=c.credit;spent+=c.debit;
 }
 for(const [id,r]of Object.entries(v.claims)){
  if(r?.kind==='quest'){
   if(!validQuestClaim(id,r))return false;
   earned+=r.amount*r.count;
   continue;
  }
  if(!object(r)||!['journey','stage','daily','score','lab'].includes(r.kind)||!id.startsWith(r.kind+':')||id.length>130||!Number.isInteger(r.amount)||!(r.kind==='journey'?r.amount===80:r.kind==='score'?r.amount>=40&&r.amount<=80&&r.amount%5===0:r.amount===50))return false;earned+=r.amount;}
 for(const [id,r]of Object.entries(v.purchases)){const item=itemById(id);if(!item?.price||!object(r)||r.price!==item.price||!v.owned.includes(id))return false;spent+=r.price;}
 return earned===v.earned&&spent===v.spent&&v.owned.every(id=>!itemById(id).price||v.firstHair===id||gifts.includes(id)||v.club?.items.includes(id)||(Object.hasOwn(v.purchases,id)||v.tailored?.includes(id)));
}
const fail=(value,reason)=>({ok:false,value,reason});
export function buyAvatarItem(value,id){id=regularId(id);const item=itemById(id);if(!validAvatar(value)||!item)return fail(value,'invalid');if(item.reward||item.box)return fail(value,'locked');if(!isFor(item,value.body))return fail(value,'invalid');if(!item.price&&!value.owned.includes(id))return {ok:true,value:{...value,owned:[...value.owned,id]}};if(value.owned.includes(id))return fail(value,'owned');if(avatarBalance(value)<item.price)return fail(value,'funds');const next={...value,owned:[...value.owned,id],spent:value.spent+item.price,purchases:{...value.purchases,[id]:{price:item.price}}};return {ok:true,value:next};}
export function wearAvatarItem(value,slot,id){if(!validAvatar(value)||!avatarSlots.some(s=>s.id===slot)||!(id===null&&['hat','accessory'].includes(slot)||owns(value.owned,id)&&itemById(id)?.slot===slot&&isFor(itemById(id),value.body)))return fail(value,'not-owned');return {ok:true,value:{...value,equipped:{...value.equipped,[slot]:id}}};}
export function changeAvatarLook(value,key,id){
 const choices=key==='skin'?skins:key==='face'?studioFaces:key==='eyeShape'?eyeShapes:[];
 if(!validAvatar(value)||!choices.some(option=>option.id===id))return fail(value,'invalid');
 return {ok:true,value:{...value,[key]:id}};
}
export function grantAvatarReward(value,receipt){if(!validAvatar(value)||!receipt)return fail(value,'invalid');if(receipt.kind==='quest'){
 const {id,kind,amount,hour,completedAt}=receipt,previous=value.claims[id];
 // A stale tab cannot reclaim an old quest or start another in its clear hour.
 if(previous&&hour<=questHour(previous.completedAt))return {ok:true,duplicate:true,value,receipt:previous};
 const entry={kind,amount,hour,completedAt,count:(previous?.count||0)+1};
 const next={...value,earned:value.earned+amount,claims:{...value.claims,[id]:entry}};
 return validAvatar(next)?{ok:true,value:next,receipt:entry}:fail(value,'invalid');
}
if(Object.hasOwn(value.claims,receipt.id))return {ok:true,duplicate:true,value,receipt:value.claims[receipt.id]};const next={...value,earned:value.earned+receipt.amount,claims:{...value.claims,[receipt.id]:{kind:receipt.kind,amount:receipt.amount}}};return validAvatar(next)?{ok:true,value:next,receipt}:{ok:false,value,reason:'invalid'};}

// Purchases and the complete outfit are committed together by avatar-store.
export function dressAvatar(value,patch) {
 if (!validAvatar(value) || !patch || typeof patch !== 'object' ||
     !Object.keys(patch).every(slot => avatarSlots.some(s => s.id === slot))) return fail(value,'invalid');
 const cost = outfitPrice(value,patch);
 if (cost === null) return fail(value,'invalid');
 if (avatarBalance(value) < cost) return fail(value,'funds');
 let next = value;
 for (const id of Object.values(patch).filter(Boolean)) {
  if (!owns(next.owned,id)) {
   const purchase = buyAvatarItem(next,id);
   if (!purchase.ok) return purchase;
   next = purchase.value;
  }
 }
 return {ok:true,value:{...next,equipped:{...next.equipped,...patch}}};
}
export function wishAvatar(value,id) {
 const item=itemById(id);
 if (!validAvatar(value) || id !== null && (!item || item.slot==='hair' && !isFor(item,value.body))) return fail(value,'invalid');
 const {target,...collection}=collectionOf(value);
 return {ok:true,value:{...value,collection:{...collection,wish:id}}};
}
export function saveAvatarLook(value,index,name,patch={}) {
 if (!validAvatar(value) || !Number.isInteger(index) || index < 0 || index > 5 ||
     typeof name !== 'string' || !name.trim() || name.trim().length > 30) return fail(value,'invalid');
 const equipped = {...value.equipped,...patch};
 if (!matchingOutfit(equipped,value.body)||!validOutfit(equipped,value.owned)) return fail(value,'not-owned');
 const looks = [...collectionOf(value).looks];
 looks[index] = {name:name.trim(),skin:value.skin,face:value.face,eyeShape:value.eyeShape||'classic',dyes:{...value.dyes},fabric:value.fair?.style||0,equipped};
 return {ok:true,value:{...value,collection:{...collectionOf(value),looks}}};
}
export function loadAvatarLook(value,index) {
 if (!validAvatar(value) || !Number.isInteger(index) || index < 0 || index > 5) return fail(value,'invalid');
 const look = collectionOf(value).looks[index];
 if (!validAvatar(value) || !look || !validOutfit(look.equipped,value.owned)) return fail(value,'invalid');
 const next={...value,skin:look.skin,face:look.face,eyeShape:look.eyeShape||'classic',dyes:{...look.dyes},equipped:{...look.equipped}};
 if(value.fair&&look.fabric!==undefined&&(!look.fabric||value.fair.unlocked&(1<<(5+look.fabric)))){
  next.fair={...value.fair,style:look.fabric};
 }
 return {ok:true,value:next};
}
