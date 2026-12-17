import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHmac} from 'node:crypto';
import {createApp} from '../server/main.mjs';
import {verifyIdentity} from '../server/providers.mjs';
import {pack} from '../docs/backup-core.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
import {emptyAvatar} from '../docs/avatar-core.mjs';
import {styleCode} from '../docs/style-code.mjs';
import {startRound,calendar,pairs,advance} from '../docs/fair-core.mjs';

const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const key={...publicKey.export({format:'jwk'}),kid:'test'};
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const timestamp=Math.floor(Date.now()/1000);
const content=encode({kid:key.kid,alg:'RS256'})+'.'+encode({iss:'issuer',aud:'client',nonce:'selected',exp:timestamp+300,iat:timestamp,sub:'subject'});
const jwt=content+'.'+sign('RSA-SHA256',Buffer.from(content),privateKey).toString('base64url');
assert.equal(verifyIdentity(jwt,[key],'issuer','client','selected'),'subject');
assert.throws(()=>verifyIdentity(jwt,[key],'issuer','client','other'));
const origin='http://127.0.0.1:9873';
const login={google:{start:s=>'https://example.invalid/?state='+s,exchange:async code=>code}};
const store={hook:'test-hook',amount:1200,checkout:async()=>'/test-checkout'};
const server=createApp({path:':memory:',origin,login,store});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
async function req(path,cookie='',data,expected=200,headers={}){
 const response=await fetch(url+'api/'+path,{method:data?'POST':'GET',headers:{cookie,origin,'content-type':'application/json',...headers},body:data&&JSON.stringify(data),redirect:'manual'});
 assert.equal(response.status,expected,path);
 return expected===303?response:response.json();
}
async function auth(name){
 const first=await req('auth/google','',null,303);
 const state=new URL(first.headers.get('location')).searchParams.get('state');
 const cookie='oidc='+state;
 const callback='callback/google?state='+state+'&code='+name;
 const next=await req(callback,cookie,null,303);
 await req(callback,cookie,null,403);
 const c=next.headers.getSetCookie()[0].split(';')[0];
 return {c,...(await req('status',c)).user};
}
try{
 assert.match(await (await fetch(url)).text(),/online.mjs/);
 const a=await auth('alice'),b=await auth('bob');
 await req('save','',null,401);
 const slots=readSlots({getItem:k=>k==='teum-avatar-v1'?JSON.stringify(emptyAvatar()):null});
 const copy=await pack(slots),save={copy,revision:0,id:a.id};
 await req('save',b.c,save,403);
 await req('save',a.c,save,403,{origin:'https://example.invalid'});
 await req('save',a.c,save);
 await req('save',a.c,save,409);
 assert.deepEqual((await req('save',a.c)).copy,copy);
 assert.equal((await req('save',b.c)).copy,null);
 await req('publish',a.c,{style:styleCode(emptyAvatar())});
 await req('publish',b.c,{style:'bad'},400);
 await req('publish',b.c,{style:styleCode(emptyAvatar())});
 for(const kind of ['vote','friend'])await req('connect',a.c,{other:b.id,kind,on:true});
 await req('connect',b.c,{other:a.id,kind:'friend',on:true});
 const friends=(await req('community',a.c)).list;
 assert.equal(friends.length,1);
 assert.equal(friends[0].votes,1);assert.equal(friends[0].received,1);
 let r=startRound('daily',calendar().day);
 while(r.status==='playing')r=advance(r,...pairs(r)[0]).next;
 await req('score',a.c,{key:r.key,path:[]},400);
 await req('score',a.c,{key:r.key,path:r.path,score:9999999});
 assert.equal((await req('community',b.c)).board[0].points,r.progress);
 await req('score',a.c,{key:r.key,path:r.path});
 assert.equal((await req('status',a.c)).user.stars,1);
 await req('exchange',a.c,{},409);
 const {season}=calendar();
 await req('season','',null,401);
 await req('season',a.c,{season:season-1,action:'join'},409);
 await req('season',a.c,{season,action:'join'});
 const entry=await req('season',a.c,{season,action:'enter'});
 assert.equal(entry.score[0].points,r.progress);
 await req('season',a.c,{season,action:'vote',other:a.id},400);
 const voted=await req('season',b.c,{season,action:'vote',other:a.id});
 assert.equal(voted.style[0].points,1);
 await req('report',a.c,{other:b.id,category:'style'});
 await req('connect',a.c,{other:b.id,kind:'block',on:true});
 assert.equal((await req('community',b.c)).list.length,0);
 assert.equal((await req('season',b.c)).style.length,0);
 await req('season',b.c,{season,action:'vote',other:a.id},403);
 await req('publish',a.c,{style:null});
 assert(!(await req('season',a.c)).joined);
 await req('metrics','',{id:crypto.randomUUID(),event:'visit'});
 assert.equal((await req('checkout',a.c,{})).url,'/test-checkout');
 async function transaction(type,valid=true){
  const payload={type,data:{object:{payment_intent:'pi_test',amount_total:store.amount,currency:'krw',mode:'payment',client_reference_id:a.id,metadata:{sku:'aurora'},payment_status:'paid'}}};
  const sig=createHmac('sha256',store.hook).update(timestamp+'.'+JSON.stringify(payload)).digest('hex');
  await req('payment','',payload,valid?200:400,{'stripe-signature':'t='+timestamp+',v1='+(valid?sig:'x')});
 }
 await transaction('checkout.session.completed',false);
 await transaction('checkout.session.completed');await transaction('checkout.session.completed');
 assert((await req('status',a.c)).user.frame);
 await transaction('charge.refunded');await transaction('checkout.session.completed');
 assert(!(await req('status',a.c)).user.frame);
 await req('delete',a.c,{});await req('save',a.c,null,401);
 await req('logout',b.c,{});await req('save',b.c,null,401);
 console.log('Local SQLite + simulated providers: identity, two accounts, isolated sync, conflicts, votes, rankings, refunds and cleanup PASS');
}finally{server.close();}
