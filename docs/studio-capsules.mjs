// Tailored parts use absolute coordinates in the same 680 × 1060 camera as
// the studio plates. No paths, colours or choices are stored in the wallet.
import {mensCapsule} from './mens-capsule.mjs';
import {womensCapsule} from './womens-capsule.mjs';
import {rewardTrim} from './reward-tailoring.mjs';

export function tailoredParts(items,male){
 const parts={};
 for(const [slot,item] of Object.entries(items)){
  const pattern=(male?mensCapsule:womensCapsule)(item)||rewardTrim(item);
  if(pattern)parts[slot]=pattern;
 }
 return parts;
}

export function partFrame(part){
 const [x,y,w,h]=part.bounds;
 const edge=Math.max(w,h)*.065;
 return [x-edge,y-edge,w+2*edge,h+2*edge];
}

// The photographic cuts are shared by regular and runway rewards.
// Only the solid front of a long skirt goes over the tops of the boots.
const longFronts=new Set(['look-skirt-gown','look-skirt-clock','look-skirt-moon',
 'look-skirt-ball','look-skirt-veil']);

// Resolve the front and back independently. Keep the studio sleeves and
// waistband for embroidered trims, replace them only for complete new cuts.
export function tailorOrder(order,{parts,outfit,cuts,front,card,focus,rim}){
 const joint=outfit.top+'_'+outfit.bottom;
 const custom={};
 for(const [slot,part] of Object.entries(parts)){
  if(card&&focus!==slot)continue;
  const base=outfit[slot];
  const layer=slot==='top'?front||cuts.top?.part:cuts[slot]?.part;
  let i=order.indexOf(layer||base);
  if(i<0&&slot!=='shoes')i=order.indexOf(joint);
  if(i<0)continue;
  const key='pattern-'+slot;
  if(part.draw)order.splice(i,1,key);
  else order.splice(i+1,0,key);
  custom[key]=[slot,part.draw||part.adorn];
  if(part.back){
   order.unshift(key+'-back');
   custom[key+'-back']=[slot,part.back];
  }
 }
 const hem=cuts.bottom?.part||'pattern-bottom';
 if(!card&&order.includes(hem)&&(longFronts.has(hem)||parts.bottom?.overBoot||parts.bottom?.overShoe&&!rim)){
  // Move the complete shoe behind the hem. Do not raise its train or
  // change the order of the waistband, jacket and exposed legs.
  const footwear=new Set([outfit.shoes,cuts.shoes?.part,'pattern-shoes']);
  const group=order.filter(k=>footwear.has(k));
  for(const key of group)order.splice(order.indexOf(key),1);
  order.splice(order.indexOf(hem),0,...group);
  if(parts.shoes?.underHem&&(longFronts.has(hem)||parts.bottom?.tuckCuff))
   custom['pattern-shoes']=['shoes',parts.shoes.underHem];
 }
 return custom;
}

export function drawPart(ctx,[slot,paint],fabric,skin,card,rim,motion){
 const dye=fabric[slot];
 const color=dye?.custom||dye?.fair?dye.color:undefined;
 const [y,near,far=386]=rim||[];
 ctx.save();
 try{
  ctx.lineJoin='round';
  ctx.lineCap='round';
  paint(ctx,color,skin,card,!card&&rim?{rim:y,near,far}:undefined,motion);
 }finally{ctx.restore()}
}
