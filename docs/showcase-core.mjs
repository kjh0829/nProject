import {chapters} from './campaign.mjs';

// A choice of either model counts once. A box duplicate never advances a tier.
export function signature(value){
 const owned=new Set(value.owned);
 let best={chapter:chapters[0],level:0};
 for(const chapter of chapters){
  let level=0;
  for(const part of ['shoe','skirt','top','gold']){
   const id=chapter.id+'-'+part;
   if(owned.has(id)||owned.has('m-'+id))level++;
  }
  if(level>best.level)best={chapter,level};
 }
 return best;
}
export const hasSky=value=>(value.stamps?.total||0)>=3;
