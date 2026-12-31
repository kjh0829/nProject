// Dedicated live entry point. Never fall back to preview, guest or OAuth mode.
import {fileURLToPath} from 'node:url';
import {isAbsolute,dirname,join,sep} from 'node:path';
import {existsSync,statSync,realpathSync,chmodSync,mkdtempDisposableSync,linkSync,readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase,transaction} from './database.mjs';
import {members} from './member.mjs';
import {createApp} from './main.mjs';
import {config} from './runtime.mjs';

function check(ok,reason){if(!ok)throw Error(reason);}

// Offline only. Publish a complete new DB atomically and never promote a
// previously self-registered account. No password or session in the output.
export async function provision(path,name,password){
 check(isAbsolute(path)&&!['','-wal','-shm','-journal'].some(s=>existsSync(path+s)),'Choose a new absolute DB path');
 check(typeof password==='string'&&password.length>=16&&password.length<=128,'Operator password needs 16–128 characters');
 const temp=mkdtempDisposableSync(join(dirname(path),'.provision-'));
 try{
  const source=join(temp.path,'new.sqlite');
  const db=openDatabase(source);
  let account;
  try{
   const app=members(db,':memory:',()=>'',{NODE_ENV:'production'});
   try{
    await app.auth('register',{name,password},'','Offline setup');
    account=transaction(db,()=>{
     const {owner}=db.prepare('SELECT owner FROM members').get();
     db.exec('DELETE FROM sessions; DELETE FROM logins;');
     db.prepare('UPDATE members SET admin=1 WHERE owner=?').run(owner);
     db.prepare("INSERT INTO audit VALUES(NULL,?,'offline','provision',?,'New member database')").run(Date.now(),owner);
     return owner;
    });
   }finally{app.close();}
   db.exec('PRAGMA journal_mode=DELETE');
  }finally{db.close();}
  chmodSync(source,0o600);
  linkSync(source,path);
  return account;
 }finally{temp.remove();}
}

export function liveOptions(env){
 check(env.NODE_ENV==='production'&&env.MEMBER_MODE==='live'&&env.TRUST_LOCAL_PROXY==='1',
  'Require production member mode behind the dedicated local proxy');
 const options=config(env);
 check(isAbsolute(env.MAINTENANCE_FILE)&&env.ANALYTICS==='off'&&['on','off'].includes(env.COMMUNITY),
  'Verify maintenance, analytics and community settings');
 check(/^[a-f0-9]{16}$/.test(env.MEMBER_OPERATOR||'')&&/^[a-f0-9]{64}$/.test(env.MEMBER_CERT_SHA256||''),
  'Pin the operator account and verified client certificate');
 check(/^[a-f0-9]{40}$/.test(env.RELEASE_ID||''),'Pin a tested release');
 check(env.PUBLIC_OPERATOR?.trim()&&env.PUBLIC_PRIVACY?.trim()&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(env.PUBLIC_SUPPORT_EMAIL||''),
  'Supply the public operator, private support address and privacy details');
 const docs=realpathSync(fileURLToPath(new URL('../docs/',import.meta.url)))+sep;
 check(!realpathSync(options.path).startsWith(docs)&&!env.CODEX_PREVIEW_HOST,'Use dedicated storage and host');
 const info=statSync(options.path);
 check(info.isFile()&&!(info.mode&0o077),'Member database must be a private file');
 const db=new DatabaseSync(options.path,{readOnly:true});
 try{
  const admins=db.prepare('SELECT m.owner,p.test,p.leaveAt FROM members m JOIN profiles p USING(owner) WHERE m.admin<>0').all();
  check(admins.length===1&&admins[0].owner===env.MEMBER_OPERATOR&&!admins[0].test&&!admins[0].leaveAt,
   'Require one previously verified operator');
  check(!db.prepare('SELECT 1 FROM barred WHERE owner=?').get(env.MEMBER_OPERATOR),'Operator is suspended');
  check(!db.prepare('SELECT 1 FROM sessions WHERE owner=? AND expires>?').get(env.MEMBER_OPERATOR,Date.now()+900000),
   'Restore an isolated copy with old sessions invalidated');
 }finally{db.close();}
 return {...options,cloud:true,login:{},store:null};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 check(Number(process.versions.node.split('.')[0])>=24,'Node.js 24+ required');
 if(process.argv[2]==='init'){
  check(!process.stdin.isTTY,'Provide password on stdin from secure storage');
  const id=await provision(process.argv[3],process.argv[4],readFileSync(0,'utf8').replace(/\r?\n$/,''));
  console.log('MEMBER_OPERATOR='+id);
 }else{
  check(!process.argv[2],'Unknown command');
  const options=liveOptions(process.env);
  const app=createApp(options);
  app.listen(options.port,'127.0.0.1');
  process.once('SIGTERM',()=>app.close());
 }
}
