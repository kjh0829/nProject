// Offline only. Keep the complete previous DB and never use a caller-supplied destination.
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {existsSync,renameSync,linkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {restore} from '../server/snapshot.mjs';

export async function replaceOffline(folder,file){
 if(!/^(daily|release|hourly|weekly|signup)-[0-9TZ-]+\.sqlite$/.test(file))throw Error('Choose a backup file name');
 const live=join(folder,'members.sqlite'),next=join(folder,'restore-'+randomUUID()+'.sqlite');
 if(!existsSync(live))throw Error('Missing original member DB');
 await restore(join(folder,'backups',file),next);
 const copy=new DatabaseSync(next,{readOnly:true});
 try{
  copy.prepare('SELECT owner,wallet,journey,rev FROM members LIMIT 1').get();
  copy.prepare('SELECT id FROM activity LIMIT 1').get();
 }finally{copy.close();}
 const db=new DatabaseSync(live);
 try{
  if(db.prepare('PRAGMA journal_mode=DELETE').get().journal_mode!=='delete')throw Error('Database busy');
 }finally{db.close();}
 if(['-wal','-shm','-journal'].some(s=>existsSync(live+s)))throw Error('Database still active');
 const previous=join(folder,'before-restore-'+randomUUID()+'.sqlite');
 linkSync(live,previous);
 renameSync(next,live);
 return previous;
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 const guard=createServer(socket=>socket.destroy());
 await new Promise((ok,no)=>guard.once('error',no).listen(3000,'0.0.0.0',ok));
 try{
  const folder=fileURLToPath(new URL('../trial-data/cloud/',import.meta.url));
  console.log('Previous database:',await replaceOffline(folder,process.argv[2]));
 }finally{guard.close();}
}
