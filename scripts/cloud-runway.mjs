import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createApp} from '../server/main.mjs';

process.umask(0o077);
process.env.TZ='Asia/Seoul';
const host=process.env.CODEX_PREVIEW_HOST;
if(!/^[a-z0-9-]+--3000--preview\.chatgpt\.site$/.test(host))throw Error('Private preview host required');
const folder=fileURLToPath(new URL('../trial-data/cloud/',import.meta.url));
const path=join(folder,'members.sqlite'),dir=join(folder,'backups');
mkdirSync(dir,{recursive:true,mode:0o700});
const app=createApp({path,origin:'https://'+host,login:{},cloud:true,
 env:{MEMBER_MODE:'preview',ANALYTICS:'off',COMMUNITY:'on',RELEASE_ID:'runway-accessories-v29'}});
app.listen(3000,'0.0.0.0');
process.once('SIGTERM',()=>app.close());
