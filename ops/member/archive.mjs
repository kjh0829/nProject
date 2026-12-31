// Run outside the HTTP server under a restricted role with no remote delete.
// Confirm the stored encryption and compare the retrieved DB with the original.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,isAbsolute,basename} from 'node:path';
import {mkdtempDisposableSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {snapshot,verifySnapshot} from '../../server/snapshot.mjs';

const aws=(...args)=>execFileSync('aws',args,{timeout:150000,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
export async function archive(env,kind,run=aws){
 const {DB_PATH:path,BACKUP_DIR:dir,BACKUP_S3:prefix}=env;
 if(!['release','scheduled'].includes(kind)||!isAbsolute(path)||!isAbsolute(dir)||
    !/^s3:\/\/[a-z0-9.-]+\/[a-z0-9_/-]+\/$/i.test(prefix))throw Error('Invalid archive settings');
 const {hostname:bucket,pathname}=new URL(prefix);
 const start=Date.now();
 const source=await snapshot(path,join(dir,kind),'release',new Date(start),{release:kind==='scheduled'?48:5});
 await verifySnapshot(source);
 const file=basename(source),remote=prefix+kind+'/'+file;
 const test=mkdtempDisposableSync(join(dir,'.retrieval-'));
 try{
  const received=join(test.path,file);
  for(const suffix of ['','.sha256']){
   run('s3','cp',source+suffix,remote+suffix,'--sse','AES256','--only-show-errors');
   const enc=run('s3api','head-object','--bucket',bucket,'--key',pathname.slice(1)+kind+'/'+file+suffix,
    '--query','ServerSideEncryption','--output','text');
   if(enc!=='AES256')throw Error('Remote encryption not confirmed');
   run('s3','cp',remote+suffix,received+suffix,'--only-show-errors');
  }
  await verifySnapshot(received);
  if(readFileSync(received+'.sha256','utf8')!==readFileSync(source+'.sha256','utf8'))throw Error('Remote checksum differs');
  const mark=join(dir,'verified-'+kind);
  writeFileSync(mark+'.next',String(start),{mode:0o600,flush:true});
  renameSync(mark+'.next',mark);
  return file;
 }finally{test.remove();}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 console.log('Verified external copy',await archive(process.env,process.argv[2]));
}
