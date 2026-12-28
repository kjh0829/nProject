import {fileURLToPath} from 'node:url';
import {mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createApp} from '../server/main.mjs';
import {snapshot} from '../server/snapshot.mjs';

process.umask(0o077);
process.env.TZ='Asia/Seoul';
const host=process.env.CODEX_PREVIEW_HOST;
if(!/^[a-z0-9-]+--3000--preview\.chatgpt\.site$/.test(host))throw Error('Private preview host required');
const folder=fileURLToPath(new URL('../trial-data/cloud/',import.meta.url));
const path=join(folder,'members.sqlite'),dir=join(folder,'backups');
mkdirSync(dir,{recursive:true,mode:0o700});
const app=createApp({path,origin:'https://'+host,login:{},cloud:true,
 env:{ANALYTICS:'off',COMMUNITY:'on',RELEASE_ID:'runway-members-v1'}});
app.listen(3000,'0.0.0.0');
let day='';
async function daily(){
 const today=new Date().toISOString().slice(0,10);
 if(today===day)return;
 try{
  if(!existsSync(join(dir,'daily-'+today+'.sqlite.sha256')))await snapshot(path,dir);
  day=today;
 }catch{console.error('Daily database backup failed');}
}
await daily();
setInterval(daily,3600000).unref();
process.once('SIGTERM',()=>app.close());
