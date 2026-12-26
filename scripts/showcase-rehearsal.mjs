// Always use a disposable database. Never read an account, provider key or live DB.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openDatabase} from '../server/database.mjs';
import {snapshot,restore} from '../server/snapshot.mjs';
import {balance,simulate} from '../server/account.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
import {ensureAvatar,saveFirstLook,AVATAR_KEY} from '../docs/avatar-store.mjs';
import {styleCode,decodeStyle} from '../docs/style-code.mjs';

const dir=mkdtempSync(join(tmpdir(),'runway-rehearsal-'));
const file=join(dir,'demo.sqlite'),copy=join(dir,'recovered.sqlite');
let db;
try{
 const items=new Map(),storage={getItem:key=>items.get(key)??null,setItem:(key,v)=>items.set(key,v)};
 await ensureAvatar(storage);
 const first=await saveFirstLook({body:'male',hair:'hair-dandy',skin:'ivory',face:'calm',set:'dusk'},storage);
 assert(first.ok);
 const look=styleCode({...first.value,dyes:{hair:0,tips:3,eyes:8,top:7}});
 const save=await pack(readSlots(storage));
 db=openDatabase(file);
 db.prepare("INSERT INTO players(id,identity,style,save) VALUES('demo','fixture',?,?)").run(look,JSON.stringify(save));
 const day=86400000,start=20000*day;
 const season={start,end:start+7*day,item:'top-mint'};
 const exercise=(action,id,time=start,offer=season)=>simulate(db,'demo',action,id,time,offer);
 for(const [i,id] of ['first','first','second','third','fourth'].entries())
  assert.equal(exercise('rewarded-view',id),[1,0,1,1,0][i]);
 assert.equal(exercise('rewarded-view','first',start+day),0);
 assert.equal(exercise('rewarded-view','new',start+day),1);
 assert.throws(()=>exercise('season-pass','empty'));
 assert(exercise('credit','test'));assert(!exercise('credit','test'));
 assert(exercise('season-pass','receipt'));assert(!exercise('season-pass','other'));
 assert(!exercise('top-mint','receipt'));
 assert.throws(()=>exercise('top-mint','late',season.end));
 assert(exercise('top-mint','jacket'));
 assert.throws(()=>exercise('refund','test'));
 assert(exercise('credit','second'));
 assert(exercise('season-pass','next',season.end,{...season,start:season.end,end:season.end+day}));
 assert.equal(balance(db,'demo','test-credit'),5);
 const path=await snapshot(file,dir,'release');
 db.close();db=null;
 await restore(path,copy);
 db=openDatabase(copy);
 const player=db.prepare('SELECT style,save FROM players WHERE id=?').get('demo');
 assert.equal(decodeStyle(player.style).dyes.top,7);
 await verify(JSON.parse(player.save));
 assert.equal(player.save,JSON.stringify(save));
 assert.equal(balance(db,'demo'),4);
 assert.equal(balance(db,'demo','test-credit'),5);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM inventory').get().n,3);
 assert.equal(JSON.parse(storage.getItem(AVATAR_KEY)).spent,0);
 console.log('Disposable SQLite: backup, restore, outfit, 3 ads/day, season rollover, cosmetics, duplicate orders and balance isolation PASS');
}finally{db?.close();rmSync(dir,{recursive:true,force:true});}
