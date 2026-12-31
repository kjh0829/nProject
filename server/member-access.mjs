// A full password derivation must never start in an unbounded request queue.
// Login retains two slots even during a burst of registrations or resets.
export function authAdmission(){
 const limits={login:[12,80],register:[6,36],reset:[5,15]};
 const groups={login:{active:0,max:2,queue:[]},enroll:{active:0,max:1,queue:[]}};
 const windows=new Map();
 let sweep=0;
 const refuse=()=>{throw Object.assign(Error('Try again later'),{status:429});};
 function count(key,max,now){
  let entry=windows.get(key);
  if(!entry||entry.until<=now){
   entry={until:now+60000,count:0};
   windows.set(key,entry);
  }
  if(++entry.count>max)refuse();
 }
 return async function admit(route,name,job){
  const now=Date.now();
  if(sweep<=now){
   for(const [key,entry] of windows)if(entry.until<=now)windows.delete(key);
   sweep=now+60000;
  }
  const [account,total]=limits[route];
  // Reject repeated attempts against one account before consuming shared slots.
  const key=route+':'+name;
  // Only allocate new buckets when the route has available capacity.
  const known=windows.has(key);
  if(known)count(key,account,now);
  count(route,total,now);
  if(!known)count(key,account,now);
  const group=groups[route==='login'?'login':'enroll'];
  if(group.active>=group.max){
   if(group.queue.length>=8)refuse();
   await new Promise(resume=>group.queue.push(resume));
  }else group.active++;
  try{
   if(Date.now()-now>8000)refuse();
   return await job();
  }finally{
   // Hand this slot straight to the next job so callers cannot jump the line.
   if(group.queue.length)group.queue.shift()();
   else group.active--;
  }
 };
}
