// IndexedDB is local to this browser. Keep automatic copies out of the small
// localStorage quota used for gameplay and its short restore journal.
import {pack,rotate,verify} from './backup-core.mjs';
import {readSlots,epoch,equalSlots,allowSave} from './backup-guard.mjs';

let opening;
function database(){
 if(!opening){
  opening=new Promise((resolve,reject)=>{
   const request=indexedDB.open(globalThis.runway?'rp-backups-'+runway.owner+(runway.testEpoch?'-trial-'+runway.testEpoch:''):'teum-backups',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('game');
   request.onerror=request.onblocked=()=>reject(Error('unavailable'));
   request.onsuccess=()=>{
    const db=request.result;
    db.onversionchange=()=>{db.close();opening=null;};
    db.onclose=()=>{opening=null;};
    resolve(db);
   };
  }).catch(error=>{opening=null;throw error;});
 }
 return opening;
}

async function access(update){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('game',update?'readwrite':'readonly');
  const store=tx.objectStore('game'),request=store.get('history');
  let value;
  request.onsuccess=()=>{
   try{
    const previous=request.result;
    value=update?update(previous):previous;
    if(update&&value!==previous)store.put(value,'history');
   }catch(error){tx.abort();reject(error);}
  };
  tx.oncomplete=()=>resolve(value);
  tx.onabort=()=>reject(Error('unavailable'));
 });
}
export const readHistory=()=>access();
export async function checkpoint(storage){
 if(!allowSave(storage))throw Error('unavailable');
 const revision=epoch(storage),slots=readSlots(storage);
 const history=await readHistory();
 if(history?.revision===revision&&history.latest&&equalSlots(history.latest.slots,slots)){
  await verify(history.latest);
  return history;
 }
 const copy=await pack(slots);
 return access(previous=>{
  if(!allowSave(storage)||revision!==epoch(storage)||!equalSlots(slots,readSlots(storage)))throw Error('stale');
  return rotate(previous,copy,revision);
 });
}
