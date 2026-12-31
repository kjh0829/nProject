import {workerData,parentPort,isMainThread} from 'node:worker_threads';
import {snapshot,verifySnapshot} from './snapshot.mjs';

// SQLite integrity checks are CPU-bound. Keep them off the HTTP event loop.
export async function createVerifiedCopy({path,dir,kind,date}){
 const file=await snapshot(path,dir,kind,date,{hourly:24,daily:30,weekly:13,signup:5});
 await verifySnapshot(file);
 return file;
}
if(!isMainThread&&workerData?.path&&workerData?.dir&&workerData?.kind&&workerData?.date instanceof Date)
 parentPort.postMessage(await createVerifiedCopy(workerData));
