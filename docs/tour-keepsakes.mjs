// Souvenirs and weekly prompts are views of existing records. Never write
// flags on an account, spend any currency or alter a profile frame.
import {order} from './campaign.mjs';
import {setsFor,collectionCount} from './wardrobe-core.mjs';
import {calendar} from './fair-core.mjs';
import {memberNow} from './week-core.mjs';
import {regionPrizes,validOutfit} from './collection-core.mjs';
import {isFor,matchingOutfit} from './menswear.mjs';
import {changeModel} from './runway-core.mjs';
import {itemById} from './avatar-data.mjs';

// The second model's free starter clothes need not yet be written into
// the wallet. Use the same temporary entitlement as the dressing room.
export function canPhotograph(wallet,look){
 if(!look?.equipped)return false;
 const model=changeModel(wallet,look.body);
 return model.ok&&matchingOutfit(look.equipped,look.body)&&validOutfit(look.equipped,model.value.owned);
}

const completeSets=(wallet,body)=>setsFor({body}).filter(set=>collectionCount(set,wallet.owned)===3);
export function tourMilestones(wallet,records={}){
 const tour=order.slice(0,156);
 const clears=tour.filter(id=>records[id]).length;
 const stars=tour.reduce((n,id)=>n+(records[id]?.stars||0),0);
 const female=completeSets(wallet,'female').length,male=completeSets(wallet,'male').length;
 return {clears,stars,female,male,tour:clears===156,perfect:clears===156&&stars===468,closet:Math.max(female,male)>=31};
}

// Use the same Monday 09:00 KST rollover as the weekly seals. Ordering by
// region (not by photo timestamp) keeps the suggestion stable after a save.
export function weeklyCover(covers,now=memberNow()){
 const available=regionPrizes.filter(p=>covers.some(c=>c.region===p.id));
 return available.length?available[calendar(now).week%available.length]:null;
}

export const coverTones=[null,4,7,8,9];
export function restyleOptions(wallet,looks){
 const options={looks:[],sets:[],tops:[]};
 for(const [index,look] of looks.entries()){
  options.looks.push({index,id:'look',name:look.name,slot:look.slot});
  if(look.slot)continue;
  for(const set of completeSets(wallet,look.body)){
   options.sets.push({index,id:'set:'+set.id,name:set.name,patch:set.patch});
  }
  for(const id of wallet.owned){
   const item=itemById(id);
   if(item?.slot==='top'&&isFor(item,look.body)){
    options.tops.push({index,id:'top:'+id,name:item.name,patch:{top:id}});
   }
  }
 }
 return options;
}

// Both preview and API resolve the same explicit identifiers. Clients
// cannot supply an arbitrary wardrobe patch, appearance or special dye.
export function restyledCover(wallet,looks,index,choice){
 if(!choice||!coverTones.includes(choice.tone))return null;
 const options=restyleOptions(wallet,looks);
 const selected=Object.values(options).flat().find(o=>o.index===index&&o.id===choice.id);
 if(!selected)return null;
 const base=looks[index];
 const dyes={...base.dyes};
 if(choice.tone!==null)dyes.top=choice.tone;
 return {...base,equipped:{...base.equipped,...selected.patch},dyes};
}
