import {drill} from "../scripts/check-cloud-restore.mjs";
import {service} from '../server/service.mjs';
import {DatabaseSync} from 'node:sqlite';
import {replaceOffline} from '../scripts/cloud-restore.mjs';
import {copyFileSync,writeFileSync} from 'node:fs';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {createCampaignPuzzle,createScorePuzzle,bestHint,applyMove} from '../docs/puzzle-core.mjs';
import {currentLevel} from '../docs/campaign.mjs';
import assert from 'node:assert/strict';
mkdirSync('trial-data',{recursive:true,mode:0o700});
const dir=mkdtempSync('trial-data/check-'),path=dir+'/test.sqlite',origin='https://example.test';
mkdirSync(dir+'/backups');
const api=service({path,origin,cloud:true,login:{},env:{MEMBER_MODE:'fixture'}});
let cookie='';
const call=(path,data,c=cookie)=>api.call({path,headers:{cookie:c,origin,'content-type':'application/json'},method:data?'POST':'GET',raw:Buffer.from(JSON.stringify(data||{}))});
const register=async name=>{
 const r=await call('register',{name,password:'test-pass-55'},'');
 assert.match(r.headers['Set-Cookie'],/HttpOnly.*Secure/);
 cookie=r.headers['Set-Cookie'].split(';')[0];
 return cookie;
};
const me=async()=> (await call('profile')).body.member;
async function wallet(action,...args){
 const {rev,owner}=await me();
 return (await call('wallet',{action,args,rev,owner})).body;
}
function win(s){
 const swaps=[];
 while(s.status==='playing'){
  const pair=bestHint(s).pair;swaps.push(pair);s=applyMove(s,...pair).state;
 }
 assert.equal(s.status,'won');
 return {...s,swaps};
}
try{
 const a=await register('alice');
 assert.equal((await me()).admin,true);
 await assert.rejects(call('register',{name:'ALICE',password:'test-pass-55'}),{status:409});
 await assert.rejects(call('login',{name:'alice',password:'incorrect'}),{status:401});
 assert.equal((await wallet('equipAvatar','hat','hat-beret')).ok,false);
 assert.equal((await wallet('purchaseAvatar','hat-beret')).value.spent,60);
 assert.equal((await wallet('purchaseAvatar','hat-beret')).ok,false);
 assert.equal((await wallet('purchaseAvatar','hair-peach')).ok,false);
 assert.equal((await wallet('equipAvatar','hat','hat-beret')).ok,true);
 const state=win(createCampaignPuzzle(currentLevel({records:{}})));
 await assert.rejects(wallet('claimAvatarGame',{kind:'journey',state:{...state,score:999999}}),{status:400});
 await assert.rejects(wallet('claimAvatarGame',{kind:'journey',state:{...state,swaps:[]}}),{status:400});
 const claim=()=>wallet('claimAvatarGame',{kind:'journey',state});
 const results=await Promise.allSettled([claim(),claim()]);
 assert(results.some(r=>r.value?.ok));
 assert.equal((await claim()).duplicate,true);
 assert.equal((await me()).value.earned,80);
 const score=win(createScorePuzzle((await me()).seed,'free-v2'));
 assert((await wallet('claimAvatarGame',{kind:'score',state:score})).ok);
 assert((await wallet('claimAvatarGame',{kind:'score',state:score})).duplicate);
 // One receipt still equips either cut. Persist a themed skirt and
 // independent dye channels across account changes and SQLite restore.
 const skirt='bottom-nocturne',variant=skirt+'-theme';
 assert.equal((await wallet('equipAvatar','bottom',variant)).ok,false);
 assert.equal((await wallet('purchaseAvatar',skirt)).ok,true);
 assert.equal((await wallet('equipAvatar','bottom',variant)).ok,true);
 // Rose gold is still locked for a new account.
 assert.equal((await wallet('setDyes',{top:12})).ok,false);
 const dyes={top:6,bottom:3,shoes:7};
 assert.equal((await wallet('setDyes',dyes)).ok,true);
 assert.equal((await wallet('saveLook',0,'밤하늘',{})).ok,true);
 const alice=await me();
 assert.equal(alice.value.equipped.bottom,variant);
 assert(alice.value.owned.includes(skirt)&&!alice.value.owned.includes(variant));
 assert.deepEqual(alice.value.dyes,dyes);
 assert.deepEqual(alice.value.collection.looks[0].dyes,dyes);
 const b=await register('bobby');
 await assert.rejects(call('admin'),{status:403});
 await assert.rejects(call('wallet',{owner:alice.owner,rev:0,action:'claimVisit',args:[]}),{status:403});
 assert.equal((await wallet('equipAvatar','hat','hat-beret')).ok,false);
 assert.equal((await me()).value.earned,0);
 await call('logout',{});
 assert.equal(await me(),null);
 await assert.rejects(call('admin',null,b),{status:401});
 cookie=(await call('login',{name:'alice',password:'test-pass-55'})).headers['Set-Cookie'].split(';')[0];
 assert.deepEqual((await me()).value,alice.value);
 const {history,backups}= (await call('admin')).body;
 assert(backups.every(b=>b.ok&&b.at>0&&b.activities>=b.members));
 for(const kind of ['signup','daily','weekly','hourly'])assert(backups.some(b=>b.file.startsWith(kind)));
 assert(backups.some(b=>b.file.startsWith('signup')&&b.members===2));
 assert.equal(history.filter(h=>h.action==='claimAvatarGame').length,2);
 const {file}=(await call('admin',{owner:alice.owner,action:'backup'})).body;
 assert.ok(await drill(dir+'/backups/'+file));
 copyFileSync(dir+'/backups/'+file,dir+'/members.sqlite');
 const previous=await replaceOffline(dir,file);
 const old=new DatabaseSync(previous,{readOnly:true});
 assert(old.prepare('SELECT count(*) n FROM sessions').get().n>0);
 old.close();
 const db=new DatabaseSync(dir+'/members.sqlite');
 assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,0);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,2);
 assert.deepEqual(JSON.parse(db.prepare('SELECT wallet FROM members WHERE name=?').get('alice').wallet),alice.value);
 assert.equal(db.prepare('SELECT length(verifier) n FROM members').get().n,64);
 db.close();
 writeFileSync(dir+'/backups/'+file+'.sha256','invalid');
 assert.equal((await call('admin')).body.backups.find(b=>b.file===file).ok,false);
 await assert.rejects(replaceOffline(dir,file),/Checksum mismatch/);
 console.log('PASS members, ownership, verified replay, duplicate, isolation, login, admin, backup/restore');
}finally{api.close();rmSync(dir,{recursive:true,force:true});}
