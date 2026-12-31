// Applies an operator-reviewed, snapshot-specific safety list in a new staged DB.
// Never promote this file, replace an existing database or infer deletions here.
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {existsSync,readFileSync,mkdtempDisposableSync,linkSync} from 'node:fs';
import {join,dirname,isAbsolute} from 'node:path';
import {randomBytes} from 'node:crypto';
import {restore} from '../../server/snapshot.mjs';
import {transaction} from '../../server/database.mjs';

export async function prepareRecovery(source,dest,review){
 if(!isAbsolute(dest)||['','-shm','-wal','-journal'].some(s=>existsSync(dest+s)))throw Error('Choose a new absolute path');
 if(review?.sha256!==readFileSync(source+'.sha256','utf8').trim())throw Error('Review the selected snapshot first');
 const lists=['deleted','suspended','credentialsChanged','private'];
 for(const key of lists)if(!Array.isArray(review[key])||review[key].some(id=>typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id)))
  throw Error('Review all safety lists');
 const folder=mkdtempDisposableSync(join(dirname(dest),'.recover-'));
 try{
  const stage=join(folder.path,'restored.sqlite');
  await restore(source,stage);
  const db=new DatabaseSync(stage);
  try{
   db.exec('PRAGMA foreign_keys=ON');
   const run=(sql,...args)=>db.prepare(sql).run(...args);
   transaction(db,()=>{
    for(const id of new Set(lists.flatMap(k=>review[k]))){
     const member=db.prepare('SELECT admin FROM members WHERE owner=?').get(id);
     if(!member||member.admin)throw Error('Reconcile unknown IDs and operators offline');
     if(review.deleted.includes(id)){
      run("UPDATE audit SET target='deleted' WHERE target=?",id);
      run('DELETE FROM players WHERE id=?',id);
      continue;
     }
     if(review.credentialsChanged.includes(id)){
      // Even if a suspension is lifted, obsolete passwords and recovery
      // codes cannot be used. Re-enrol only after identity verification.
      run('UPDATE members SET verifier=? WHERE owner=?',randomBytes(64),id);
      run('UPDATE profiles SET recovery=NULL WHERE owner=?',id);
     }
     if(review.credentialsChanged.includes(id)||review.suspended.includes(id))
      run('INSERT OR IGNORE INTO barred VALUES(?)',id);
     run('UPDATE players SET style=NULL WHERE id=?',id);
     run('INSERT OR IGNORE INTO hidden_scores VALUES(?)',id);
     for(const table of ['entries','shows'])run('DELETE FROM '+table+' WHERE owner=?',id);
     run("DELETE FROM connections WHERE other=? AND kind='vote'",id);
    }
   });
   if(db.prepare('PRAGMA foreign_key_check').get()||db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')
    throw Error('Staged restore failed verification');
  }finally{db.close();}
  linkSync(stage,dest);
 }finally{folder.remove();}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 const [, ,source,dest,review]=process.argv;
 await prepareRecovery(source,dest,JSON.parse(readFileSync(review,'utf8')));
 console.log('Staged for offline review. Live DB unchanged.');
}
