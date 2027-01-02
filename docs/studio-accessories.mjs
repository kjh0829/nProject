import {atelier} from './studio-accessories-paint.mjs';
import {handbag} from './studio-accessories-bags.mjs';
import {brooch} from './studio-accessories-pins.mjs';
export {drawSatchel} from './studio-accessories-bags.mjs';

// Same 680 × 1060 camera as the studio. Pins are centred at (365,308)
// before the garment-specific lapel offset. Bags retain a short handle
// in the product photograph and add a cross-body strap when worn.
const bag=card=>({frame:[185,216,235,380],card});
const pin=(w,h)=>({frame:[365-w/2,308-h/2,w,h],card:[365-w/2,308-h/2,w,h]});
export const accessoryCuts={
 'acc-blossom':bag([200,428,136,148]),
 'acc-coast':bag([201,429,139,141]),
 'acc-starlit':bag([201,429,144,154]),
 'acc-forest':bag([194,427,152,143]),
 'acc-cafe':bag([194,433,151,133]),
 'citrus-lane-jewel':pin(44,52),
 'lemon-fair-jewel':pin(54,30),
 'apple-pier-jewel':pin(44,46),
 'melon-market-jewel':pin(54,36),
 'brass-tower-jewel':pin(46,44),
 'rose-gate-jewel':pin(44,48),
 'starlight-station-jewel':pin(42,58),
 'aurora-jewel':pin(52,44)
};
export function drawAccessory(ctx,id,male,card,motion,sash){
 if(!Object.hasOwn(accessoryCuts,id))return;
 ctx.save();
 try{
  const pen=atelier(ctx);
  if(id.endsWith('-jewel'))brooch(pen,id);
  else handbag(pen,id,male,card,motion,sash);
 }finally{ctx.restore()}
}
