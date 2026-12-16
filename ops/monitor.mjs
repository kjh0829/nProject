import {sample} from './runtime.mjs';
import {readdirSync,statSync} from 'node:fs';
const path='/var/backups/alchankki/';
const system=sample(path);
const latest=Math.max(0,...readdirSync(path).filter(s=>/^daily-.*\.sqlite$/.test(s)).map(s=>statSync(path+s).mtimeMs));
const ok=await fetch('http://127.0.0.1:3090/healthz',{signal:AbortSignal.timeout(3000)}).then(r=>r.json()).then(s=>s.ok&&!s.maintenance).catch(()=>false);
const stale=Date.now()-latest>36*3600000;
console.log(JSON.stringify({...system,ok,stale}));
if(!ok||stale||system.warning)process.exitCode=1;
