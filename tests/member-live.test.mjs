import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {mkdtempDisposableSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {service} from '../server/service.mjs';
import {liveOptions,provision} from '../server/live-members.mjs';
import {authAdmission} from '../server/member-access.mjs';
import {limitRequests,healthWindow} from '../server/runtime.mjs';
import {archive} from '../ops/member/archive.mjs';
import {prepareRecovery} from '../ops/member/recover.mjs';
import {diagnose} from '../ops/member/watch.mjs';

const origin='https://member.example',password='fixture-'+randomUUID(),pin='b'.repeat(64);
function client(api,cert){
 let cookie='';
 const headers={'content-type':'application/json',origin,'x-runway-certificate':cert};
 async function call(path,body){
  const r=await api.call({path,method:body?'POST':'GET',headers:{...headers,cookie},raw:Buffer.from(JSON.stringify(body||{}))});
  if(r.headers?.['Set-Cookie'])cookie=r.headers['Set-Cookie'].split(';')[0];
  return r;
 }
 return {call,headers,auth:(name,route='register')=>call(route,{name,password}),
  profile:async()=> (await call('profile')).body.member};
}
test('preview signups cannot bootstrap an operator',async t=>{
 const api=service({path:':memory:',origin,cloud:true,env:{MEMBER_MODE:'preview'}});
 t.after(()=>api.close());
 const p=client(api);
 await p.auth('newplayer');
 assert.equal((await p.profile()).admin,false);
 await assert.rejects(p.call('manage'),{status:403});
});

test('live launch, operator access, backup round trip and isolated restore',async t=>{
 const dir=mkdtempDisposableSync(join(tmpdir(),'rp-launch-'));
 t.after(()=>dir.remove());
 const path=join(dir.path,'new.sqlite');
 const id=await provision(path,'operator',password);
 await assert.rejects(provision(path,'replacement',password));
 const env={NODE_ENV:'production',MEMBER_MODE:'live',TRUST_LOCAL_PROXY:'1',
  DB_PATH:path,ORIGIN:origin,PORT:'3092',MAINTENANCE_FILE:join(dir.path,'down'),
  MEMBER_OPERATOR:id,MEMBER_CERT_SHA256:pin,ANALYTICS:'off',COMMUNITY:'on',RELEASE_ID:'f'.repeat(40),
  PUBLIC_OPERATOR:'Test studio',PUBLIC_PRIVACY:'Fixture notice',PUBLIC_SUPPORT_EMAIL:'contact@example.invalid'};
 const options=liveOptions(env);
 assert.equal(options.cloud,true);
 for(const key of ['MEMBER_OPERATOR','MEMBER_CERT_SHA256','PUBLIC_PRIVACY','PUBLIC_SUPPORT_EMAIL','MEMBER_MODE','DB_PATH'])
  assert.throws(()=>liveOptions({...env,[key]:''}),key);
 assert.throws(()=>liveOptions({...env,ORIGIN:'http://127.0.0.1'}));
 const api=service(options);
 const admin=client(api,pin),a=client(api),b=client(api),c=client(api);
 try{
  // A real password and the trusted proxy assertion must both be present.
  await assert.rejects(a.auth('operator','login'),{status:403});
  await assert.rejects(admin.call('login',{name:'operator',password:'wrong password'}),{status:401});
  const replies=await Promise.all([a.auth('member1'),b.auth('member2'),c.auth('member3'),admin.auth('operator','login')]);
  assert.ok(replies.every(r=>r.body.ok&&r.headers['Set-Cookie'].includes('; Secure')));
  assert.match(replies.at(-1).headers['Set-Cookie'],/Max-Age=900;/);
  assert.equal((await admin.profile()).admin,true);
  admin.headers['x-runway-certificate']='a'.repeat(64);
  await assert.rejects(admin.call('manage'),{status:403});
  admin.headers['x-runway-certificate']=pin;
  assert.ok((await admin.call('manage')).body.totals);
  for(const action of ['tester','attendance','unlock','reset','allitems'])
   await assert.rejects(admin.call('club',{owner:id,action,request:randomUUID(),reason:'fixture'}),{status:403});
  const users=await Promise.all([a.profile(),b.profile(),c.profile()]);
  assert.ok(users.every(x=>x.production&&!x.admin));
  await assert.rejects(a.call('admin'),{status:403});
  const batch={owner:id,action:'mail',target:'all',amount:1,message:'Gift',reason:'Launch',request:randomUUID()};
  await assert.rejects(admin.call('club',batch),{status:403});
  await assert.rejects(admin.call('club',{...batch,password:'invalid password'}),{status:403});
  await assert.rejects(admin.call('club',{...batch,action:'bar',target:users[1].owner}),{status:403});
  assert.ok((await admin.call('club',{...batch,password})).body.ok);
  await assert.rejects(admin.call('club',{...batch,password}),{status:409});
  const local=(await admin.call('admin')).body.backups;
  assert.ok(local.some(f=>f.ok&&f.members===4&&f.file.startsWith('signup-')));
  const target=join(dir.path,'archive'),conf={DB_PATH:path,BACKUP_DIR:target,BACKUP_S3:'s3://test-bucket/member/'};
  const storage=new Map();
  function remote(...args){
   if(args[0]==='s3api'){
    assert.ok(storage.has('s3://test-bucket/'+args[5]));
    return 'AES256';
   }
   const [, ,source,destination]=args;
   if(source.startsWith('s3://'))writeFileSync(destination,storage.get(source));
   else{
    assert.ok(args.includes('--sse')&&args.includes('AES256'));
    storage.set(destination,readFileSync(source));
   }
  }
  await assert.rejects(archive(conf,'scheduled',()=>{throw Error('storage unavailable');}));
  assert.ok(!existsSync(join(target,'verified-scheduled')));
  const file=await archive(conf,'scheduled',remote);
  assert.ok(Number(readFileSync(join(target,'verified-scheduled'),'utf8'))>0);
  const copy=join(target,'scheduled',file);
  const dest=join(dir.path,'staged.sqlite');
  const review={deleted:[users[0].owner],suspended:[users[1].owner],credentialsChanged:[users[2].owner],
   private:[],sha256:readFileSync(copy+'.sha256','utf8')};
  await assert.rejects(prepareRecovery(copy,dest,{...review,sha256:''}));
  await assert.rejects(prepareRecovery(copy,path,review));
  await prepareRecovery(copy,dest,review);
  const staged=new DatabaseSync(dest,{readOnly:true});
  try{
   assert.equal(staged.prepare('SELECT count(*) n FROM sessions').get().n,0);
   const audit=staged.prepare("SELECT reason FROM audit WHERE action='mail'").all();
   assert.equal(audit.length,1);
   assert.equal(JSON.parse(audit[0].reason).reason,'Launch');
   assert.equal(audit[0].reason.includes(password),false);
   assert.equal(staged.prepare('SELECT count(*) n FROM barred').get().n,2);
   assert.equal(staged.prepare('SELECT count(*) n FROM members').get().n,3);
   assert.deepEqual(JSON.parse(staged.prepare('SELECT wallet FROM members WHERE owner=?').get(users[2].owner).wallet),users[2].value);
  }finally{staged.close();}
  assert.equal((await a.profile()).owner,users[0].owner);
 }finally{api.close();}
 const again=service(liveOptions(env));
 try{
  const a=client(again);
  await a.auth('member1','login');
  assert.equal((await a.profile()).admin,false);
  // Wait until the startup copy queue has drained before disposing the fixture.
  const admin=client(again,pin);await admin.auth('operator','login');await admin.call('admin');
 }finally{again.close();}
});

test('separate sign-in capacity, queue bounds and network limits',async()=>{
 const admit=authAdmission();
 const hold=Promise.withResolvers();
 const waiting=Array.from({length:9},(_,i)=>admit('register','user'+i,()=>hold.promise));
 await assert.rejects(admit('register','overflow',()=>true),{status:429});
 assert.ok(await admit('login','existing',()=>true));
 hold.resolve(true);await Promise.all(waiting);
 for(let i=0;i<5;i++)await admit('reset','user',()=>true);
 await assert.rejects(admit('reset','user',()=>true),{status:429});
 assert.ok(await admit('login','user',()=>true));
 const allow=limitRequests({TRUST_LOCAL_PROXY:'1'});
 const req={socket:{remoteAddress:'127.0.0.1'},headers:{'x-real-ip':'192.0.2.8'}};
 for(let i=0;i<12;i++)assert.ok(allow(req,'/api/register'));
 assert.ok(!allow(req,'/api/register')&&allow(req,'/api/login'));
 req.headers['x-real-ip']='192.0.2.9';
 assert.ok(allow(req,'/api/register'));
});
test('monitor flags stale remote copy, error burst, maintenance and disk pressure',()=>{
 const now=12e6,system={freeMB:4096},h=healthWindow();
 for(const code of [200,403,503,503,500])h.add(code,now);
 const health=at=>({ok:true,...h.totals(at)});
 assert.deepEqual(diagnose(health(now),system,now,now).concerns,['5xx']);
 assert.deepEqual(diagnose(health(now+300000),system,now,now+300000).concerns,[]);
 assert.deepEqual(diagnose(null,{freeMB:255},now-3600001,now).concerns,['availability','resources','external-backup']);
});
