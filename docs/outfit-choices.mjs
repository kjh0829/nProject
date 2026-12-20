// A chapter entitlement is shared by two distinct item IDs. The receipt does
// not change when a future non-stage source grants the other piece.
import {itemById,maleStarter} from './avatar-data.mjs';
import {forBody,garmentSlots,matchingOutfit} from './menswear.mjs';

export const choiceKey=item=>item.source||item.id;
export function chosenPiece(v,item){
 const key=choiceKey(item);
 return v.choices?.[key] || (v.owned.includes(key)?key:v.owned.includes('m-'+key)?'m-'+key:null);
}
export function validChoices(v){
 const choices=v.choices;
 if(choices!==undefined){
  if(!choices||typeof choices!=='object'||Array.isArray(choices))return false;
  for(const [key,id] of Object.entries(choices)){
   const it=itemById(id);
   if(!it?.reward||choiceKey(it)!==key||!v.owned.includes(id))return false;
  }
 }
 if(v.tailored!==undefined&&(!Array.isArray(v.tailored)||!v.tailored.every(id=>{
  const it=itemById(id);
  return it?.body==='male'&&v.owned.includes(it.source)&&v.owned.includes(id);
 })))return false;
 return true;
}
export function validCloset(body,equipped,looks){
 return matchingOutfit(equipped,body)&&(!looks||Array.isArray(looks)&&
   looks.every(look=>look===null||matchingOutfit(look?.equipped,body)));
}
export const maleBasics=Object.values(maleStarter).filter(Boolean);
export function adaptOutfit(outfit,body){
 const copy={...outfit};
 for(const slot of garmentSlots){
  if(outfit[slot])copy[slot]=forBody(itemById(outfit[slot]),body);
 }
 return copy;
}
// Only garments actually worn or saved on a pre-split male character are
// grandfathered. Never blanket-grant every counterpart of an owned reward.
export function migrateShared(v){
 if(v.separate||!(v.body==='male'||v.partner?.body==='male'))return v;
 const active=v.body==='male', source=active?v:v.partner;
 if(!Array.isArray(v.owned)||new Set(v.owned).size!==v.owned.length||v.owned.some(id=>!itemById(id)))throw Error('Invalid legacy collection');
 const owned=new Set(v.owned);
 const tailored=new Set();
 const convert=outfit=>{
  if(!outfit||!matchingOutfit(outfit,'female'))throw Error('Invalid legacy outfit');
  const next=adaptOutfit(outfit,'male');
  for(const slot of garmentSlots){
   const key=outfit[slot],id=next[slot];
   if(!owned.has(key)||itemById(key)?.slot!==slot)throw Error('Invalid legacy garment');
   owned.add(id);
   if(!maleBasics.includes(id))tailored.add(id);
  }
  return next;
 };
 const equipped=convert(source.equipped);
 const looks=(active?v.collection?.looks:source.looks)?.map(look=>look===null?null:{...look,equipped:convert(look.equipped)});
 const migrated={...v,separate:true,owned:[...new Set([...owned,...maleBasics])],tailored:[...tailored]};
 if(!active)return {...migrated,partner:{...source,equipped,looks}};
 return {...migrated,equipped,...(v.collection?{collection:{...v.collection,looks}}:{})};
}
