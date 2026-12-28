// Separate, opt-in rehearsal. Nothing in server/main.mjs imports this file.
// Never accept DB_PATH, credentials or a payment provider from the host.
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {createApp} from '../server/main.mjs';
import {openDatabase,transaction} from '../server/database.mjs';
import {adminApp} from '../server/admin.mjs';
import {emptyAvatar} from '../docs/avatar-core.mjs';
import {starterPatch} from '../docs/debut.mjs';
import {changeModel} from '../docs/runway-core.mjs';
import {styleCode} from '../docs/style-code.mjs';
import {calendar,startRound,advance,pairs} from '../docs/fair-core.mjs';

function seed(path){
 const db=openDatabase(path);
 try{
  transaction(db,()=>{
   const {day,season}=calendar();
   for(const tag of ['a','b']){
    const identity=createHash('sha256').update('trial'+tag+'|demo-'+tag).digest('hex');
    const id=randomBytes(8).toString('hex');
    if(!db.prepare('INSERT OR IGNORE INTO players(id,identity) VALUES(?,?)').run(id,identity).changes)continue;
    db.prepare('INSERT INTO mail VALUES(?,?,?,?,?,?,NULL)').run(randomUUID(),id,'시험용 환영 선물','Trial welcome gift',2,Date.now());
    if(tag==='b'){
     // One explicitly fictional account to visit. No tracking fixtures.
     const v=changeModel(emptyAvatar(),'male').value;
     const style=styleCode({...v,equipped:{...v.equipped,...starterPatch('male','lagoon')}});
     db.prepare('UPDATE players SET style=? WHERE id=?').run(style,id);
     db.prepare('INSERT INTO entries VALUES(?,?,?,?)').run(season,id,style,Date.now());
     let run=startRound('daily',day);
     while(run.status==='playing')run=advance(run,...pairs(run)[0]).next;
     db.prepare('INSERT INTO scores VALUES(?,?,?)').run(day,id,run.progress);
    }
   }
  });
 }finally{db.close();}
}
export function rehearsal(folder,origin){
 if(process.env.NODE_ENV==='production')throw Error('Trial requires a separate development environment');
 const path=join(folder,'runway-sample.sqlite');
 mkdirSync(folder,{recursive:true,mode:0o700});seed(path);
 const login={};
 for(const tag of ['a','b']){
  login['trial'+tag]={
   start:state=>'/api/callback/trial'+tag+'?code=sample&state='+state,
   exchange:async()=> 'demo-'+tag
  };
 }
 const app=createApp({path,origin,login,env:{ANALYTICS:'on',COMMUNITY:'on',RELEASE_ID:'trial'}});
 return {path,app};
}
if(resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 const host=process.env.CODEX_PREVIEW_HOST;
 if(host&&!/^[a-z0-9.-]+$/i.test(host))throw Error('Invalid preview host');
 const origin=host?'https://'+host:'http://127.0.0.1:3000';
 const folder=fileURLToPath(new URL('../trial-data/',import.meta.url));
 const {path,app}=rehearsal(folder,origin);
 const url=origin+'/?account=1&lang=ko#read';
 app.listen(3000,host?'0.0.0.0':'127.0.0.1',()=>{
  console.log('Runway Pop · A/B sample only · no personal data\n'+url);
  if(!host&&process.argv.includes('--open')){
   const [cmd,args]=process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',url]]:
     [process.platform==='darwin'?'open':'xdg-open',[url]];
   execFile(cmd,args,err=>{if(err)console.log('Open the game address above in your browser.');});
  }
 });
 if(!host&&process.stdout.isTTY){
  const token=randomBytes(32).toString('hex');
  const admin=adminApp({path,dir:join(folder,'backups'),token,readOnly:false,actor:'trial'});
  admin.listen(3091,'127.0.0.1',()=>console.log('Trial admin · http://127.0.0.1:3091 · 30 min key\n'+token+'\nCtrl+C to stop'));
  setTimeout(()=>admin.close(),1800000).unref();
 }
}
