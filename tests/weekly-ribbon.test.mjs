import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {service} from '../server/service.mjs';
import {openDatabase} from '../server/database.mjs';
import {privateDaily} from '../server/account.mjs';
import {snapshot,verifySnapshot} from '../server/snapshot.mjs';
import {boxState,boxLedger,boxGoal,openBox} from '../docs/theme-boxes.mjs';
import {emptyAvatar,validAvatar} from '../docs/avatar-core.mjs';
import {chapters} from '../docs/campaign.mjs';

test('Ribbon exchange is atomic, scoped, quoted, independent of the frame and preserved by a snapshot',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'rp-ribbon-')),path=join(dir,'test.sqlite');
 const origin='https://test.example',api=service({path,origin,cloud:true,login:{},
  env:{MEMBER_MODE:'fixture',ANALYTICS:'off',COMMUNITY:'on'}});
 const db=openDatabase(path);
 const real=Date.now;
 t.after(()=>{Date.now=real;db.close();api.close();rmSync(dir,{recursive:true,force:true})});
 const day=86400000;
 let now=day*(3000*7-3)-1,cookie='';
 Date.now=()=>now;
 const call=async(path,data)=>{
  const result=await api.call({path,method:data?'POST':'GET',headers:{cookie,origin,'content-type':'application/json'},
   raw:Buffer.from(JSON.stringify(data||{}))});
  if(result.headers?.['Set-Cookie'])cookie=result.headers['Set-Cookie'].split(';')[0];
  return result.body;
 };
 await call('register',{name:'리본검사',password:randomUUID()});
 await call('admin'); // Drain the isolated fixture's signup snapshot queue.
 const {owner,value}= (await call('profile')).member;
 const ask=()=>call('ribbon',{owner,action:'quote'});
 const redeem=quote=>call('ribbon',{owner,action:'exchange',...quote});
 const zero=await ask();assert.equal(zero.ribbons,0);
 await assert.rejects(redeem(zero),{status:409});
 await assert.rejects(redeem({...zero,owner:'unrelated'}),{status:403});
 for(let i=0;i<16;i++)privateDaily(db,owner,i);
 const quote=await ask();assert.equal(quote.week,2999);
 await assert.rejects(redeem({...quote,stars:7}),{status:409});
 await assert.rejects(redeem({...quote,rev:9}),{status:409});
 db.exec("CREATE TRIGGER reject_change BEFORE UPDATE OF wallet ON members BEGIN SELECT RAISE(ABORT,'test failure'); END");
 await assert.rejects(redeem(quote),/test failure/);
 assert.deepEqual(await ask(),quote);
 db.exec('DROP TRIGGER reject_change');
 const trades=await Promise.all([redeem(quote),redeem(quote)]);
 assert.equal(trades.filter(t=>t.duplicate).length,1);
 assert.equal((await ask()).stars,11);
 now++;
 await assert.rejects(redeem(quote),{status:409});
 const next=await ask();
 assert.equal(next.week,3000);
 assert.equal(next.used,false);
 await call('exchange',{owner});
 await assert.rejects(redeem(next),{status:409});
 await redeem(await ask());
 const after=await ask();assert.equal(after.stars,1);
 assert.equal(after.ribbons,2);
 const latest=(await call('profile')).member.value;
 assert.deepEqual(latest,{...value,ribbonWeeks:[2999,3000]});
 assert(!validAvatar({...latest,ribbonWeeks:[2999,2999]}));
 assert(!validAvatar({...latest,ribbonWeeks:[1.5]}));
 const backup=await snapshot(path,join(dir,'backups'),'release');
 await verifySnapshot(backup);
 const copy=openDatabase(backup);
 try{
  assert.deepEqual(JSON.parse(copy.prepare('SELECT wallet FROM members WHERE owner=?').get(owner).wallet),latest);
  assert.equal(copy.prepare("SELECT sum(delta) total FROM ledger WHERE owner=? AND ref LIKE 'ribbon:%'").get(owner).total,-10);
 }finally{copy.close();}
});

test('Exact box goal odds, free regions and last garment, including pre-trade saves',()=>{
 const region='citrus-lane',target='m-citrus-lane-shoe';
 const v=emptyAvatar(),progress={records:{}};
 const ledger=boxLedger(v);
 assert.equal(ledger.ribbons,0);
 assert.equal(boxGoal(v,progress,target),null);
 assert.equal(boxGoal(v,progress,'top-mint'),null);
 for(const c of chapters.slice(0,5))for(const id of c.levelIds)progress.records[id]={stars:3};
 v.owned.push('citrus-lane-shoe');
 const goal=w=>boxGoal(w,progress,target);
 assert.equal(goal(v).chance,0);
 assert.equal(goal(v).freeReady,4);
 const draw=(w,kind,random=0,id=target)=>openBox(w,progress,{region,kind,id,key:boxState(w,progress,region).key},()=>random).value;
 const one=draw(v,'free');
 assert.equal(goal(one).chance,4);
 one.owned.push(...['top','gold','skirt'].map(k=>region+'-'+k));
 assert.equal(goal(one).chance,7);
 assert.equal(goal(one).need,4);
 const enough={...one,ribbonWeeks:[1,2,3,4]};
 assert(goal(enough).canPick);
 const picked=draw(enough,'pick');
 assert.equal(boxLedger(picked).ribbons,0);
 assert.equal(goal(picked),null);
 const almost={...one,ribbonWeeks:Array.from({length:24},(_,i)=>i+1)};
 let state=almost;
 for(const item of boxState(almost,progress,region).missing)if(item.id!==target)state=draw(state,'pick',0,item.id);
 assert.equal(goal(state).chance,1);
 assert.equal(goal(state).ribbons,0);
});
