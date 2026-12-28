import {DatabaseSync,backup} from 'node:sqlite';
import {mkdirSync,existsSync,readdirSync,unlinkSync,renameSync,chmodSync,linkSync,rmSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {createReadStream,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

function check(db){
 if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Database integrity check failed');
 for(const name of ['players','sessions','orders','scores','challenges'])db.prepare('SELECT 1 FROM '+name+' LIMIT 1').get();
}
async function hash(path){
 const digest=createHash('sha256');
 for await(const part of createReadStream(path))digest.update(part);
 return digest.digest('hex');
}
export async function verifySnapshot(path){
 if(await hash(path)!==readFileSync(path+'.sha256','utf8').trim())throw Error('Checksum mismatch');
 const db=new DatabaseSync(path,{readOnly:true});
 try{check(db);}finally{db.close();}
}
export function retain(dir,limits){
 for(const [kind,max] of Object.entries(limits??{daily:7,weekly:4,release:5})){
  const files=readdirSync(dir).filter(name=>new RegExp('^'+kind+'-[0-9TZ-]+[.]sqlite$').test(name)).sort().reverse();
  for(const f of files.slice(max)){
   unlinkSync(join(dir,f));
   rmSync(join(dir,f+'.sha256'),{force:true});
  }
 }
}
export async function snapshot(source,dir,kind='daily',now=new Date(),limits){
 if(!['daily','weekly','release','hourly','signup'].includes(kind))throw Error('Invalid kind');
 mkdirSync(dir,{recursive:true,mode:0o700});
 const time=now.toISOString().replace(/[:.]/g,'-');
 const dest=join(dir,kind+'-'+(['release','signup'].includes(kind)?time:time.slice(0,kind==='hourly'?13:10))+'.sqlite');
 const tmp=dest+'.'+randomUUID();
 const db=new DatabaseSync(source,{readOnly:true});
 try{
  check(db);
  await backup(db,tmp);
  chmodSync(tmp,0o600);
  const copy=new DatabaseSync(tmp);
  try{copy.exec('PRAGMA journal_mode=DELETE');check(copy);}finally{copy.close();}
  writeFileSync(tmp+'.sha256',await hash(tmp),{mode:0o600,flush:true});
  renameSync(tmp,dest);renameSync(tmp+'.sha256',dest+'.sha256');
  retain(dir,limits);
  return dest;
 }finally{db.close();rmSync(tmp,{force:true});rmSync(tmp+'.sha256',{force:true});}
}
// Always restore to a new file. Switch paths only after stopping the running app.
export async function restore(source,dest){
 if(existsSync(dest)||existsSync(dest+'-wal')||existsSync(dest+'-shm'))throw Error('Restore target must be unused');
 if(await hash(source)!==readFileSync(source+'.sha256','utf8').trim())throw Error('Checksum mismatch');
 const tmp=dest+'.'+randomUUID();
 const src=new DatabaseSync(source,{readOnly:true});
 try{
  check(src);await backup(src,tmp);chmodSync(tmp,0o600);
  const db=new DatabaseSync(tmp);
  try{db.exec('PRAGMA journal_mode=DELETE; DELETE FROM sessions; DELETE FROM challenges;');check(db);}
  finally{db.close();}
  linkSync(tmp,dest);
 }finally{src.close();rmSync(tmp,{force:true});}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 const [mode='daily',from,to]=process.argv.slice(2);
 if(mode==='restore')await restore(resolve(from),resolve(to));
 else{
  const db=resolve(process.env.DB_PATH||'./festival.sqlite');
  const dir=process.env.BACKUP_DIR||join(dirname(db),'snapshots');
  const now=new Date();
  for(const kind of mode==='daily'&&now.getUTCDay()===0?['daily','weekly']:[mode]){
   const path=await snapshot(db,dir,kind,now);
   if(process.env.BACKUP_S3){
    if(!/^s3:\/\/[a-z0-9.-]+\/[\w/-]*\/$/.test(process.env.BACKUP_S3))throw Error('Invalid backup prefix');
    for(const f of [path,path+'.sha256'])execFileSync('aws',['s3','cp',f,process.env.BACKUP_S3,'--sse','AES256','--only-show-errors'],{timeout:120000});
   }
   console.log(path);
  }
 }
}
