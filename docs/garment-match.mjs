import {capsuleFit} from './capsule-fit.mjs';
// Keep the comparison independent of the checkout draft and of rack filters.
// Match by construction before colour. A translated name is never an item key.
import {itemById,regularId,designId} from './avatar-data.mjs';
import {isFor} from './menswear.mjs';
import {upperFit,lowerFit} from './avatar-garment-fit.mjs?v=2';
import {collectionCut} from './collection-cuts.mjs';

function traits(item){
 const custom=capsuleFit(item);
 const cut=item.regular&&collectionCut(item);
 const fit=item.slot==='top'?upperFit(item):item.slot==='bottom'?lowerFit(item):null;
 return {
  pattern:custom?'capsule-'+custom.cut:cut?.part||item.trim||item.plate||item.base||regularId(item.id),
  fit:custom?.family||fit?.silhouette||fit?.type||item.style,
  group:item.edition||item.theme,
  theme:!!item.regular
 };
}

export function closestOwned(value,model,piece){
 const desired=traits(piece);
 let best,score=-1;
 for(const id of value.owned){
  const item=itemById(id);
  if(!item||item.slot!==piece.slot||!isFor(item,model.body)||regularId(id)===regularId(piece.id))continue;
  // An unlocked alternate design is wearable even though the wallet keeps
  // just its regular ID. Prefer an exact shape over the active design.
  for(const candidate of new Set([id,designId(id,true)])){
   const option=itemById(candidate),other=traits(option);
   const weight=(desired.pattern===other.pattern?32:0)+
    (desired.fit&&desired.fit===other.fit?16:0)+
    (desired.group&&desired.group===other.group?8:0)+
    (desired.theme===other.theme?4:0)+
    (model.equipped[piece.slot]===candidate?2:0);
   if(weight>score){best=option;score=weight;}
  }
 }
 return best;
}
