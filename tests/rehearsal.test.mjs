import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openDatabase,schema} from '../server/database.mjs';
import {balance,claimMail,weekBoard,recordScore} from '../server/account.mjs';
import {change} from '../server/admin.mjs';
import {restore,snapshot} from '../server/snapshot.mjs';
import {calendar} from '../docs/fair-core.mjs';

import {preflight} from '../server/preflight.mjs';

const dir=mkdtempSync(join(tmpdir(),'runway-mail-'));
const path=join(dir,'trial.sqlite');
let db=openDatabase(path);
try{
 db.exec("INSERT INTO players(id,identity) VALUES('a','A'),('b','B'),('c','C')");
 // Last release before mail. Keep accounts and a previous backup readable.
 db.exec('DROP TABLE mail; PRAGMA user_version=3;');
 db.close();
 const previous=await snapshot(path,dir,'release');
 db=openDatabase(path);
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,schema);
 const environment={NODE_ENV:'production',DB_PATH:path,MAINTENANCE_FILE:join(dir,'maintenance'),ORIGIN:'https://example.org',
  GOOGLE_CLIENT_ID:'demo',GOOGLE_CLIENT_SECRET:'fixture-private',ANALYTICS:'off',COMMUNITY:'off',TRUST_LOCAL_PROXY:'1',BACKUP_S3:'s3://example/backup/'};
 const report=preflight(environment);
 assert(report.every(r=>r.ok));
 assert(!JSON.stringify(report).includes('fixture-private'));
 assert(!preflight({...environment,DB_PATH:'',GOOGLE_CLIENT_SECRET:'',STRIPE_SECRET_KEY:'test'}).every(r=>r.ok));
 const letter={action:'mail',target:'a',ko:'선물',en:'Gift',amount:2,reason:'Fixture',ref:randomUUID()};
 for(const amount of [0,11,1.5])assert.throws(()=>change(db,'ops',{...letter,amount}));
 assert.throws(()=>change(db,'ops',{...letter,en:''}));
 change(db,'ops',letter);
 assert.throws(()=>change(db,'ops',letter));
 assert.equal(claimMail(db,'b',letter.ref),false);
 assert.equal(balance(db,'a'),0);
 assert.equal(claimMail(db,'a',letter.ref),true);
 assert.equal(claimMail(db,'a',letter.ref),false);
 assert.equal(balance(db,'a'),2);
 const {week,day}=calendar(Date.parse('2026-01-05T00:00Z'));
 for(const [offset,score] of [[-1,500],[0,100],[0,90],[6,80],[7,700]])recordScore(db,'a',day+offset,score);
 recordScore(db,'b',day,180);recordScore(db,'c',day,190);
 const board=()=>weekBoard(db,week,'a').rows.map(r=>[r.owner,r.points,r.placement]);
 assert.deepEqual(board(),[['c',190,1],['a',180,2],['b',180,2]]);
 assert.equal(weekBoard(db,week,'a').ends,(day+7)*86400000);
 assert.equal(weekBoard(db,week+1,'a').rows[0].points,700);
 db.exec("INSERT INTO connections VALUES('c','a','block'); INSERT INTO barred VALUES('b')");
 assert.deepEqual(board(),[['a',180,2]]);
 const copy=await snapshot(path,dir);
 db.close();
 const next=join(dir,'restored.sqlite');
 await restore(copy,next);
 db=openDatabase(next);
 assert.equal(claimMail(db,'a',letter.ref),false);
 assert.equal(balance(db,'a'),6);
 assert.deepEqual(board(),[['a',180,2]]);
 db.close();
 const old=join(dir,'old.sqlite');
 await restore(previous,old);
 db=openDatabase(old);
 assert.equal(db.prepare('SELECT count(*) n FROM players').get().n,3);
 assert.equal(balance(db,'a'),0);
 console.log('Schema upgrade, old snapshot, weekly boundary, blocks, gift limits and restore PASS');
}finally{if(db.isOpen)db.close();rmSync(dir,{recursive:true,force:true});}
