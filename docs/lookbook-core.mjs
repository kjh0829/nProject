import {salePrice} from './collection-core.mjs';
import {setsFor,collectionCount} from './wardrobe-core.mjs';

// Both the permanent frame and the seasonal decoration are derived from
// ownership. Trying clothes on or rewinding the clock never credits points.
export function albumFor(wallet,month=new Date().getMonth()){
 const season=Math.floor(((month+1)%12)/3);
 const featured=['cafe','blossom','coast','forest'][season];
 const rows=setsFor(wallet).map(set=>{
  const count=collectionCount(set,wallet.owned);
  const prices=set.pieces.filter(p=>!wallet.owned.includes(p.id)).map(salePrice);
  const cost=prices.includes(null)?null:prices.reduce((sum,price)=>sum+price,0);
  return {set,count,cost,featured:set.id===featured};
 });
 const total=rows.filter(r=>r.count===3).length;
 // New collections must never take back an earned Aurora frame.
 const opposite=setsFor({body:wallet.body==='male'?'female':'male'});
 const best=Math.max(total,opposite.filter(set=>collectionCount(set,wallet.owned)===3).length);
 const milestones=[1,3,10,30];
 return {rows,season,total,tier:milestones.filter(n=>best>=n).length,
  next:milestones.find(n=>best<n),seasonal:rows.find(r=>r.featured)?.count===3};
}
