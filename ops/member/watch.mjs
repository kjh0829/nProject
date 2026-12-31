import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {sample} from '../../server/runtime.mjs';

export function diagnose(health,system,latest,now=Date.now()){
 const {errors=0,requests=0}=health||{};
 const ratio=requests?errors/requests:0;
 const stale=!Number.isSafeInteger(latest)||latest<=0||latest>now||now-latest>3600000;
 const concerns=[];
 if(!health?.ok||health.maintenance)concerns.push('availability');
 if(errors>=3&&ratio>=0.01)concerns.push('5xx');
 if(system.warning||system.freeMB<512)concerns.push('resources');
 if(stale)concerns.push('external-backup');
 return {concerns,requests,errors,ratio,freeMB:system.freeMB,verifiedAt:latest||null};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {DB_PATH,BACKUP_DIR}=process.env;
 const health=await fetch('http://127.0.0.1:3092/ops/health',{signal:AbortSignal.timeout(3000)})
  .then(r=>r.json()).catch(()=>null);
 let latest=0;
 try{latest=Number(readFileSync(join(BACKUP_DIR,'verified-scheduled'),'utf8'));}catch{}
 const system=sample(DB_PATH),disk=sample(BACKUP_DIR);
 const result=diagnose(health,{warning:system.warning||disk.warning,freeMB:Math.min(system.freeMB,disk.freeMB)},latest);
 console.log(JSON.stringify(result));
 if(result.concerns.length)process.exitCode=1;
}
