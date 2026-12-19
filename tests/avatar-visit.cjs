// Navigation tests must begin after today's real check-in. The clock and
// receipt are produced by the same store used on Home, not a mock ledger.
module.exports=async function checkedIn(value){
 const {claimVisit,AVATAR_KEY}=await import('../docs/avatar-store.mjs');
 const data=new Map([[AVATAR_KEY,JSON.stringify(value)]]);
 const result=await claimVisit({getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v)});
 if(!result.ok)throw Error('Cannot prepare the daily check-in');
 return result.value;
};
