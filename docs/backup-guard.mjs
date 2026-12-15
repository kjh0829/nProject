// The restore journal is also the one-step undo copy. Only the seven named
// save slots can be written, even during crash recovery. No site-wide clear.
export const gameKeys=['teum-avatar-v1','teum-journey-v1','teum-puzzle-score-v1','teum-profile-v1',
 'teum-quest-v1-1','teum-quest-v1-2','teum-quest-v1-3'];
export const journalKey='teum-restore-before-v1',epochKey='teum-restore-epoch-v1';
export function readSlots(storage){
 return Object.fromEntries(gameKeys.map(k=>[k,storage.getItem(k)]));
}
export function validSlots(slots){
 return slots&&typeof slots==='object'&&!Array.isArray(slots)&&Object.keys(slots).length===gameKeys.length&&
  gameKeys.every(k=>Object.hasOwn(slots,k)&&(slots[k]===null||typeof slots[k]==='string'));
}
export const equalSlots=(a,b)=>gameKeys.every(k=>a[k]===b[k]);
export const epoch=storage=>storage.getItem(epochKey)||'';

let originalEpoch='',pending=false;
if(typeof window!=='undefined'){
 try{
  originalEpoch=epoch(localStorage);
  const raw=localStorage.getItem(journalKey);
  if(raw)pending=JSON.parse(raw).id!==originalEpoch;
 }catch{pending=true;}
 const check=()=>{
  try{if(epoch(localStorage)!==originalEpoch)location.reload();}catch{}
 };
 window.addEventListener('storage',e=>{if(e.key===epochKey)check();});
 window.addEventListener('pageshow',e=>{if(e.persisted)check();});
}

// An old tab must not save a pre-restore board while its reload is queued.
export function allowSave(storage){
 if(typeof window==='undefined'||storage!==globalThis.localStorage)return true;
 return !pending&&epoch(storage)===originalEpoch;
}

function replace(storage,next){
 const current=readSlots(storage);
 const delta=k=>(next[k]?.length||0)-(current[k]?.length||0);
 for(const key of [...gameKeys].sort((a,b)=>delta(a)-delta(b))){
  if(current[key]===next[key])continue;
  if(next[key]===null)storage.removeItem(key);
  else storage.setItem(key,next[key]);
 }
 if(!equalSlots(next,readSlots(storage)))throw Error('Incomplete restore');
}

export function journal(storage){
 const raw=storage.getItem(journalKey);
 if(raw===null)return null;
 const entry=JSON.parse(raw);
 if(entry?.version!==1||!entry.id||typeof entry.id!=='string'||!validSlots(entry.before)||
   typeof entry.previous!=='string'||!Number.isSafeInteger(entry.at))throw Error('Unknown journal');
 return entry;
}

export function recoverInterrupted(storage){
 const entry=journal(storage);
 if(!entry||entry.id===epoch(storage))return false;
 if(entry.previous!==epoch(storage))throw Error('Unexpected restore version');
 replace(storage,entry.before);
 storage.removeItem(journalKey);
 return true;
}

export function replaceSlots(storage,before,next,previous,id,at,checksum){
 const old=storage.getItem(journalKey);
 const entry=journal(storage);
 if(!allowSave(storage)||previous!==epoch(storage)||(entry&&entry.id!==previous)||
   !equalSlots(before,readSlots(storage)))throw Error('stale');
 if(!validSlots(next)||!validSlots(before)||!id||id===previous)throw Error('Invalid restore');
 storage.setItem(journalKey,JSON.stringify({version:1,previous,id,at,before,checksum}));
 try{
  replace(storage,next);
  storage.setItem(epochKey,id);
  if(typeof window!=='undefined'&&storage===globalThis.localStorage)originalEpoch=id;
 }catch(error){
  // Leave the journal in place if a blocked storage area prevents rollback.
  try{
   replace(storage,before);
   if(old===null)storage.removeItem(journalKey);
   else storage.setItem(journalKey,old);
  }catch{pending=true;}
  throw error;
 }
}
