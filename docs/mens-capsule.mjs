// Each drawing uses the same studio origin as the photographed garments.
import {mensJackets} from './mens-jackets.mjs';
import {mensTrousers} from './mens-legwear.mjs';
import {mensFootwear} from './mens-footwear.mjs';
export function mensCapsule(item){
  if(item?.body!=='male')return null;
  if(item.slot==='bottom')return mensTrousers(item);
  if(item.slot==='shoes')return mensFootwear(item);
  if(item.slot==='top'&&!item.regular)return mensJackets[item.edition]||null;
  return null;
}
