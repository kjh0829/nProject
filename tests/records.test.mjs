import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {service} from '../server/service.mjs';
import {calendar} from '../docs/fair-core.mjs';

const dir=mkdtempSync(join(tmpdir(),'runway-pages-'));
const origin='https://preview.example',path=join(dir,'fixture.sqlite');
const app=service({path,origin,env:{MEMBER_MODE:'fixture'},cloud:true,login:{}});
async function register(name){
 const headers={origin,'content-type':'application/json'};
 const session=await app.call({path:'register',headers,method:'POST',raw:Buffer.from(JSON.stringify({name,password:'test-account-password'}))});
 headers.cookie=session.headers['Set-Cookie'].split(';')[0];
 const get=async url=>{
  const [path,search]=url.split('?');
  return (await app.call({path,headers,method:'GET',query:new URLSearchParams(search)})).body;
 };
 const {owner,currentStyle}=await get('club');
 return {get,owner,currentStyle};
}
try{
 const {get,owner,currentStyle}=await register('운영회원');
 const guest=await register('일반회원');
 const db=new DatabaseSync(path);
 try{
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const dayMs=86400000,now=Date.now(),{week,day,season}=calendar();
  db.exec('BEGIN');
  for(let i=1;i<=63;i++){
   const id='fixture'+String(i).padStart(4,'0');
   run('INSERT INTO players(id,identity,style) VALUES(?,?,?)',id,id,currentStyle);
   run('INSERT INTO members SELECT ?,?,salt,verifier,0,wallet,journey,seed,rev FROM members WHERE owner=?',id,id,guest.owner);
   run('INSERT INTO profiles(owner,nick,joined) VALUES(?,?,?)',id,'코디회원'+i,now);
   run('INSERT INTO scores VALUES(?,?,?)',day,id,i);
   run('INSERT INTO entries VALUES(?,?,?,?)',season,id,currentStyle,i);
   run('INSERT INTO shows VALUES(?,?,?,?)',week,id,currentStyle,i);
   run('INSERT INTO audit VALUES(NULL,?,?,?,?,?)',now-(i+0.5)*dayMs,owner,'give',id,'기록'+i);
   run('INSERT INTO ledger VALUES(?,?,?,?,?)',owner,'mail:'+i,'star',1,now-i);
   run('INSERT INTO logins VALUES(?,?,?,?,?)','login'+i,owner,null,now-3600000-i,'모바일');
   run('INSERT INTO activity VALUES(NULL,?,?,?,?,?,?,?)',owner,now-(i+0.5)*dayMs,'equipAvatar','내역'+i,0,100,i);
  }
  run('INSERT INTO scores VALUES(?,?,?)',day,owner,5);
  run('INSERT INTO connections VALUES(?,?,?)',owner,'fixture0063','block');
  run('INSERT INTO connections VALUES(?,?,?)','fixture0001',owner,'friend');
  db.exec('COMMIT');
 }finally{db.close();}
 const records=(kind,more='')=>get('records?kind='+kind+more);
 const p1=await records('points'),p2=await records('points','&page=1');
 assert.equal(p1.rows.length,10);
 assert.equal(new Set([...p1.rows,...p2.rows].map(r=>r.detail)).size,20);
 assert.equal((await records('stars','&page=6')).rows.length,3);
 assert.equal((await records('stars','&page=99')).index,6);
 assert.equal((await records('logins')).rows.length,5);
 assert.equal((await records('logins')).rows[0].current,1);
 assert((await records('closet')).count>0);
 assert.equal((await records('members')).count,65);
 assert.equal((await records('members','&q=코디회원63')).rows[0].name,'fixture0063');
 assert.equal((await records('members','&q=%25')).count,0);
 assert.equal((await records('audit','&days=7')).count,6);
 assert.equal((await records('audit','&q=fixture0012')).rows[0].targetName,'fixture0012');
 assert.equal((await records('transactions','&q=운영회원&days=7')).count,7);
 assert.equal((await get('admin?users=1&history=1')).history.length,10);
 assert.equal((await records('reports')).count,0);
 for(const kind of ['members','transactions','audit','reports'])await assert.rejects(guest.get('records?kind='+kind),{status:403});
 assert.equal((await guest.get('records?kind=stars&owner='+owner)).count,0);
 for(const q of ['&page=-1','&page=NaN','&days=99'])await assert.rejects(records('members',q),{status:400});
 const community=(section,q='')=>get('community?section='+section+q);
 for(const section of ['week','looks','season']){
  const first=await community(section);
  assert.equal(first.count,62);
  assert.equal(first.rows.length,4);
  assert.equal((await community(section,'&page=10&size=6')).rows.length,2);
 }
 assert.equal((await community('friends','&group=received')).rows.length,1);
 for(const period of ['day','week','season']){
  const page=await community('ranks','&period='+period+'&page=5');
  assert.equal(page.rows.length,10);
  assert.equal(page.rows.some(r=>r.owner==='fixture0063'),false);
  if(period!=='season')assert.equal(page.mine.placement,59);
 }
 console.log('PASS isolated member records, period filters, moderation, blocked players and rankings beyond 50');
}finally{
 app.close();rmSync(dir,{recursive:true,force:true});
}
