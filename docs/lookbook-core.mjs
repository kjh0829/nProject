import {wardrobeSets,collectionCount} from './wardrobe-core.mjs';

// Both the permanent frame and the seasonal decoration are derived from
// ownership. Trying clothes on or rewinding the clock never credits points.
export function albumFor(wallet,month=new Date().getMonth()){
 const season=Math.floor(((month+1)%12)/3);
 const featured=['cafe','blossom','coast','forest'][season];
 const rows=wardrobeSets.map(set=>{
  const count=collectionCount(set,wallet.owned);
  const cost=set.pieces.reduce((sum,p)=>sum+(wallet.owned.includes(p.id)?0:p.price),0);
  return {set,count,cost,featured:set.id===featured};
 });
 const total=rows.filter(r=>r.count===3).length;
 // New collections must never take back an earned Aurora frame.
 const milestones=[1,3,10,30];
 return {rows,season,total,tier:milestones.filter(n=>total>=n).length,
  next:milestones.find(n=>total<n),seasonal:rows.find(r=>r.featured)?.count===3};
}
