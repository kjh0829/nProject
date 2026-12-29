// Exercise the actual offline switch in a disposable directory, never in the live DB folder.
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,copyFileSync,mkdtempDisposableSync} from 'node:fs';
import {basename,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {replaceOffline} from './cloud-restore.mjs';
import {verifySnapshot} from '../server/snapshot.mjs';

export async function drill(source){
 const file=basename(source);
 const base=fileURLToPath(new URL('../trial-data/',import.meta.url));
 mkdirSync(base,{recursive:true,mode:0o700});
 const dir=mkdtempDisposableSync(join(base,'drill-'));
 try{
  const src=join(dir.path,'backups',file),dbName=join(dir.path,'members.sqlite');
  mkdirSync(join(dir.path,'backups'),{mode:0o700});
  for(const suffix of ['','.sha256'])copyFileSync(source+suffix,src+suffix);
  await verifySnapshot(src);
  copyFileSync(src,dbName);
  const previous=await replaceOffline(dir.path,file);
  await verifySnapshot(src);
  const db=new DatabaseSync(dbName,{readOnly:true});
  try{
   db.prepare('ATTACH DATABASE ? AS prior').run(previous);
   db.exec('PRAGMA query_only=ON');
   assert.equal(db.prepare('PRAGMA main.integrity_check').get().integrity_check,'ok');
   assert.equal(db.prepare('PRAGMA main.foreign_key_check').get(),undefined);
   const tables=db.prepare("SELECT name FROM prior.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
   for(const {name} of tables){
    assert.match(name,/^[a-z_0-9]+$/i);
    const count=schema=>db.prepare('SELECT count(*) n FROM '+schema+'.'+name).get().n;
    if(['sessions','challenges'].includes(name)){
     assert.equal(count('main'),0,name);
     continue;
    }
    assert.equal(count('main'),count('prior'),name);
    for(const [a,b] of [['prior','main'],['main','prior']]){
     const diff='SELECT * FROM '+a+'.'+name+' EXCEPT SELECT * FROM '+b+'.'+name;
     assert.equal(db.prepare('SELECT count(*) n FROM ('+diff+')').get().n,0,name);
    }
   }
   return tables.length;
  }finally{db.close();}
 }finally{dir.remove();}
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 if(!process.argv[2])throw Error('Supply a backup .sqlite file with its .sha256 alongside');
 console.log('Restore drill passed for',await drill(resolve(process.argv[2])),'tables including session invalidation');
}
