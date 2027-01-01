import {matchingOutfit} from './menswear.mjs';
import {validDyes} from './atelier-color.mjs';
import {regions} from './journey-content/expansion.mjs';
import {msg} from './locale.mjs';
import {regularId,owns,avatarSlots,itemById,validAppearance} from './avatar-data.mjs';
import {journeyCatalog} from './campaign.mjs';

export const collectionDefaults = () => ({wish:null,looks:Array(6).fill(null),background:'studio'});
export function collectionOf(value) {
 const c=value.collection || collectionDefaults();
 // Expand only on a subsequent save. Reading a legacy wallet never rewrites it.
 return c.looks.length===3 ? {...c,looks:[...c.looks,null,null,null]} : c;
}
export const regionPrizes = [
 {id:'citrus-lane',name:msg('귤빛 골목'),background:msg('햇살 우체국'),badge:msg('첫 편지 배달부'),prop:msg('황금 편지함'),symbol:'✉'},
 {id:'glass-garden',name:msg('유리 온실'),background:msg('초록빛 온실'),badge:msg('온실의 정원사'),prop:msg('유리 꽃 화분'),symbol:'❋'},
 {id:'starlight-station',name:msg('밤하늘 정거장'),background:msg('별빛 승강장'),badge:msg('별빛 여행자'),prop:msg('별빛 랜턴'),symbol:'✦'},
 {id:'prism-workshop',name:msg('프리즘 공방'),background:msg('프리즘 작업실'),badge:msg('빛의 장인'),prop:msg('프리즘 오브제'),symbol:'◇'},
 ...regions.map(r=>({id:r.id,name:r.name,background:r.name,badge:msg('{0} 여행자',r.motif),prop:r.motif,symbol:r.icon}))
];
export function unlockedPrizes(progress) {
 return regionPrizes.filter(prize => {
  const chapter = journeyCatalog.chapters.find(region => region.id === prize.id);
  return chapter && chapter.legacy.every(id => progress.records[id]);
 });
}
export function validOutfit(outfit,owned) {
 return outfit && typeof outfit === 'object' && !Array.isArray(outfit) && Object.keys(outfit).length === avatarSlots.length &&
  avatarSlots.every(({id}) => outfit[id] === null && ['hat','accessory'].includes(id) ||
   owns(owned,outfit[id]) && itemById(outfit[id])?.slot === id);
}
export function validCollection(collection,owned) {
 return collection && (collection.favorites===undefined || Array.isArray(collection.favorites) &&
   new Set(collection.favorites).size===collection.favorites.length && collection.favorites.every(id=>!!itemById(id))) &&
  (collection.wish === null || !!itemById(collection.wish)) &&
  ['studio',...regionPrizes.map(p => p.id)].includes(collection.background) &&
  Array.isArray(collection.looks) && [3,6].includes(collection.looks.length) && collection.looks.every(look => look === null ||
   look && validDyes(look.dyes) && (look.fabric===undefined||[0,1,2,3].includes(look.fabric)) && typeof look.name === 'string' && look.name.trim().length > 0 && look.name.length <= 30 &&
   validAppearance(look) && validOutfit(look.equipped,owned));
}
// Base catalog prices remain immutable for historical receipts and offline saves.
export function salePrice(item){
 const id=regularId(item.id),list=globalThis.runway?.pricing?.list;
 return list&&Object.hasOwn(list,id)?list[id]:item.price;
}
// Preview only. The member service recalculates this against its own active
// prices and entitlement before it debits a single item or an outfit.
export function weeklyWishPrice(item,pricing=globalThis.runway?.pricing){
 if(!pricing?.wishSale||pricing.wishSale.used||!item||item.reward||item.box)return null;
 const id=regularId(item.id),base=itemById(id);
 if(!(base?.price>=300))return null;
 if(Object.hasOwn(pricing.list,id))return pricing.wishSale.id===id?pricing.list[id]:null;
 return Math.floor(base.price*.8);
}
export function outfitPrice(value,patch) {
 const outfit = {...value.equipped,...patch};
 if (!matchingOutfit(outfit,value.body)||!validOutfit(outfit, Object.values(outfit).filter(Boolean))) return null;
 let total=0;
 for(const id of Object.values(outfit))if(id&&!owns(value.owned,id)){
  const price=salePrice(itemById(id));
  if(price===null)return null;
  total+=price;
 }
 return total;
}
