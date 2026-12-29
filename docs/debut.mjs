// Trial clothes never grant ownership. Only a successful one-time receipt does.
import {owns,itemById} from './avatar-data.mjs';
import {matchingOutfit} from './menswear.mjs';
import {validOutfit,outfitPrice} from './collection-core.mjs';

export const starterSets={
 berry:['top-coral','bottom-lilac','shoes-red'],
 lagoon:['top-mint','bottom-check','shoes-canvas'],
 dusk:['top-starlit','bottom-starlit','shoes-starlit']
};
export function starterPatch(body,key){
 if(typeof key!=='string'||!Object.hasOwn(starterSets,key))return null;
 return Object.fromEntries(starterSets[key].map(id=>{
  const item=itemById(body==='male'?'m-'+id:id);
  return [item.slot,item.id];
 }));
}
// welcomeLook controls the home invitation. Older skipped invitations have
// an explicit false and no receipt. Saves predating the offer have neither.
export const firstGiftAvailable=v=>typeof v.welcomeLook==='boolean'&&v.firstHair===undefined&&v.debut===undefined;
export function giftItems(v){
 if(v.debut===undefined)return [];
 const gift=v.debut;
 if(!gift||v.welcomeLook||!['male','female'].includes(gift.body)||!v.firstHair||
   itemById(v.firstHair)?.body!== (gift.body==='male'?'male':undefined))return null;
 const patch=starterPatch(gift.body,gift.set);
 if(!patch)return null;
 const ids=Object.values(patch);
 // Deferred choices can overlap earlier purchases. Keep their paid receipts.
 return ids.every(id=>owns(v.owned,id))?ids.filter(id=>!Object.hasOwn(v.purchases,id)):null;
}

export function validTarget(v,target){
 if(!target||!['male','female'].includes(target.body))return false;
 const outfit=target.outfit;
 return !!outfit&&validOutfit(outfit,Object.values(outfit).filter(Boolean))&&matchingOutfit(outfit,target.body)&&
  Object.values(outfit).every(id=>!id||owns(v.owned,id)||(!itemById(id).box&&!itemById(id).reward));
}
export function targetFor(v){
 const target=v.collection?.target;
 if(!target||target.body!==(v.body||'female')||!validTarget(v,target))return null;
 const cost=outfitPrice(v,target.outfit);
 const need=Math.max(0,cost-(v.welcome+v.earned-v.spent));
 return {...target,cost,need,rounds:Math.ceil(need/40)};
}
