import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {service} from '../server/service.mjs';
import {openDatabase} from '../server/database.mjs';
import {privateDaily} from '../server/account.mjs';
import {snapshot,verifySnapshot} from '../server/snapshot.mjs';
import {chapters,order} from '../docs/campaign.mjs';
import {prizeLabels} from '../docs/stage-prizes.mjs';
import {emptyJourney} from '../docs/journey-saves.mjs';
import {avatarBalance,emptyAvatar,saveAvatarLook,validAvatar} from '../docs/avatar-core.mjs';
import {boxState,boxLedger} from '../docs/theme-boxes.mjs';

const region='evergreen',hoodie='m-evergreen-couture',cape='evergreen-couture';
const request=()=>randomUUID().replaceAll('-','');

// An existing complete region, including receipts issued before request IDs.
// Only two exclusives are missing. Keep a saved look and its dyes in the fixture.
function legacy(){
 const journey=emptyJourney();
 const v={...emptyAvatar(),choices:{},boxes:{},dyes:{hair:5,top:3,shoes:6}};
 for(const id of order){
  journey.records[id]={stars:3,moves:5,score:14200};
  v.claims['journey:'+id]={kind:'journey',amount:80};
  v.earned+=80;
 }
 for(const slot of Object.keys(prizeLabels(chapters.find(c=>c.id===region)))){
  const id=region+'-'+slot;
  v.owned.push(id,'m-'+id);
  v.choices[id]=id;
  v.boxes['m-'+id]={via:'points',repeats:0};
  v.spent+=120;
 }
 v.owned.push('evergreen-jewel');
 v.boxes['evergreen-jewel']={via:'free',repeats:1};
 v.spent+=120;
 const look=saveAvatarLook(v,0,'Forest',{accessory:'evergreen-jewel'});
 assert.ok(look.ok&&validAvatar(look.value));
 return {wallet:look.value,journey};
}

test('box receipts survive lost responses, rollback, cross-device replay and backup',async t=>{
 const origin='https://test.example',dir=mkdtempSync(join(tmpdir(),'rp-box-')),path=join(dir,'fixture.sqlite');
 const api=service({path,origin,cloud:true,login:{},env:{MEMBER_MODE:'fixture',ANALYTICS:'off',COMMUNITY:'on'}});
 const db=openDatabase(path);
 t.after(()=>{db.close();api.close();rmSync(dir,{recursive:true,force:true});});
 async function client(name,password=randomUUID(),login=false){
  let cookie='';
  const call=async(path,data,params)=>{
   const result=await api.call({path,method:data?'POST':'GET',headers:{cookie,origin,'content-type':'application/json'},
    raw:Buffer.from(JSON.stringify(data||{})),query:new URLSearchParams(params)});
   if(result.headers?.['Set-Cookie'])cookie=result.headers['Set-Cookie'].split(';')[0];
   return result.body;
  };
  await call(login?'login':'register',{name,password});
  const profile=box=>call('profile',null,box?{box}:undefined);
  const {owner}=(await profile()).member;
  if(!login){
   const {wallet,journey}=legacy();
   db.prepare('UPDATE members SET wallet=?,journey=? WHERE owner=?')
     .run(JSON.stringify(wallet),JSON.stringify(journey),owner);
  }
  return {call,owner,profile};
 }
 const password=randomUUID();
 const a=await client('forest_a',password),b=await client('forest_b');
 const secondDevice=await client('forest_a',password,true);
 assert.equal(secondDevice.owner,a.owner);
 await a.call('admin'); // Finish all queued signup snapshots before the test.
 const {owner}=a;
 for(let i=0;i<5;i++)privateDaily(db,owner,i);
 const quote=await a.call('ribbon',{owner,action:'quote'});
 await a.call('ribbon',{owner,action:'exchange',...quote});
 const before=(await a.profile()).member;
 const {covers}=await a.call('covers',{owner,action:'save',region,rev:before.rev,index:0,pose:'wave',previous:0});
 assert.equal(covers.length,1);
 const ledger=db.prepare('SELECT * FROM ledger WHERE owner=?').all(owner);
 const rows=()=>db.prepare("SELECT rev,delta,balance FROM activity WHERE owner=? AND action='openThemeBox' ORDER BY rev").all(owner);
 const offer=(m,requestId,id,kind='points')=>{
  const {key}=boxState(m.value,m,region);
  return {action:'openThemeBox',rev:m.rev,owner:m.owner,args:[{requestId,key,region,id,kind}]};
 };
 const first=request(),second=request();
 const buy=offer(before,first,hoodie);
 assert.equal((await a.profile(first)).box,null);
 await assert.rejects(a.profile('bogus'),{status:400});
 await assert.rejects(b.call('wallet',buy),{status:403});
 await assert.rejects(a.call('wallet',offer(before,'bad',hoodie)),{status:400});
 assert.equal((await a.call('wallet',offer(before,first,'evergreen-jewel'))).reason,'invalid');
 const stale=offer(before,first,hoodie);
 stale.args[0].key='old-offer';
 assert.equal((await a.call('wallet',stale)).reason,'stale');

 // Receipt failure after updating the wallet must roll back every change.
 db.exec("CREATE TRIGGER fail_receipt BEFORE INSERT ON box_receipts BEGIN SELECT RAISE(ABORT,'receipt failure'); END");
 await assert.rejects(a.call('wallet',buy),/receipt failure/);
 db.exec('DROP TRIGGER fail_receipt');
 const unchanged=await a.profile(first);
 assert.equal(unchanged.box,null);
 assert.equal(unchanged.member.rev,before.rev);
 assert.deepEqual(unchanged.member.value,before.value);
 assert.deepEqual(rows(),[]);

 // Ignore the successful reply. A read using the same request ID must recover
 // the exact item and delta, even after a second transaction for this member.
 await a.call('wallet',buy);
 const {member:paid,box:receipt}=await secondDevice.profile(first);
 assert.deepEqual({...receipt},{rev:before.rev+1,item:hoodie,ribbons:1});
 assert.equal((await b.profile(first)).box,null);
 assert.equal(avatarBalance(paid.value),avatarBalance(before.value)-120);
 assert.equal(boxLedger(paid.value).ribbons,boxLedger(before.value).ribbons+1);
 assert.equal((await a.call('wallet',buy)).reason,'stale');
 assert.equal((await a.call('wallet',offer(paid,first,cape))).reason,'stale');
 assert.equal(rows().length,1);
 // Same request ID belongs to a different namespace on another account.
 const other=(await b.profile()).member;
 assert.ok((await b.call('wallet',offer(other,first,cape))).ok);
 assert.equal((await b.profile(first)).box.item,cape);
 assert.equal((await a.profile(first)).box.item,hoodie);

 const pick=offer(paid,second,cape,'pick');
 const attempts=await Promise.allSettled([a.call('wallet',pick),secondDevice.call('wallet',pick)]);
 assert.equal(attempts.filter(r=>r.value?.ok).length,1);
 assert.ok(attempts.some(r=>r.reason?.status===409||r.value?.reason==='stale'));
 const {member:latest,box:picked}=await a.profile(second);
 assert.deepEqual({...picked},{rev:paid.rev+1,item:cape,ribbons:-5});
 const repeated=await a.profile(first);
 assert.deepEqual(repeated.box,receipt);
 assert.equal(repeated.member.rev,latest.rev);
 const expected=structuredClone(before.value);
 expected.spent+=120;
 expected.owned.push(hoodie,cape);
 expected.boxes[hoodie]={via:'points',repeats:0};
 expected.boxes[cape]={via:'pick',repeats:0};
 assert.deepEqual(latest.value,expected);
 assert.deepEqual(latest.records,before.records);
 assert.deepEqual(rows().map(r=>r.delta),[-120,0]);
 assert.deepEqual(db.prepare('SELECT * FROM ledger WHERE owner=?').all(owner),ledger);
 assert.deepEqual((await a.call('covers',{owner,action:'list'})).covers,covers);

 const backup=await snapshot(path,join(dir,'checked'),'release');
 await verifySnapshot(backup);
 const copy=openDatabase(backup);
 try{
  assert.deepEqual(JSON.parse(copy.prepare('SELECT wallet FROM members WHERE owner=?').get(owner).wallet),expected);
  assert.deepEqual(copy.prepare('SELECT * FROM ledger WHERE owner=?').all(owner),ledger);
  assert.deepEqual(copy.prepare('SELECT request FROM box_receipts WHERE owner=? ORDER BY rev').all(owner).map(r=>r.request),[first,second]);
  assert.deepEqual(copy.prepare('SELECT * FROM private_covers WHERE owner=?').all(owner),
   db.prepare('SELECT * FROM private_covers WHERE owner=?').all(owner));
 }finally{copy.close();}
});
