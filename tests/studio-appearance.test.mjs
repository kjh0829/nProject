import assert from 'node:assert/strict';
import {service} from '../server/service.mjs';
import {emptyAvatar,validAvatar,saveAvatarLook,loadAvatarLook,changeAvatarLook} from '../docs/avatar-core.mjs';
import {studioFaces,eyeShapes} from '../docs/avatar-data.mjs';
import {changeModel,runwayLooks} from '../docs/runway-core.mjs';
import {AVATAR_KEY,readAvatar,setAvatarLook} from '../docs/avatar-store.mjs';
import {styleCode,decodeStyle} from '../docs/style-code.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
import {pack,verify} from '../docs/backup-core.mjs';

const base={...emptyAvatar(),skin:'honey',dyes:{eyes:8,hair:2,tips:0,fade:1}};
const legacy=saveAvatarLook(base,0,'이전 코디').value;
delete legacy.collection.looks[0].eyeShape;
legacy.collection.looks.length=3;
const original=JSON.stringify(legacy);
const storage={getItem:key=>key===AVATAR_KEY?original:null,setItem:()=>assert.fail('unexpected write')};
assert.deepEqual(readAvatar(storage).value,legacy);
assert(!Object.hasOwn(legacy,'eyeShape'));
assert(!Object.hasOwn(legacy.collection.looks[0],'eyeShape'));
assert.equal((await setAvatarLook('eyeShape','sharp',storage)).reason,'storage');
const named=(v,key,id)=>{
 const r=changeAvatarLook(v,key,id);assert(r.ok);return r.value;
};
const edited=named(named(legacy,'eyeShape','soft'),'face','wink');
const woman=saveAvatarLook(edited,5,'윙크').value;
const old=loadAvatarLook(woman,0).value;
assert.equal(old.face,'smile');assert.equal(old.eyeShape,'classic');
assert.deepEqual(old.dyes,base.dyes);
assert.deepEqual(loadAvatarLook(old,5).value,woman);
assert.equal(JSON.stringify(legacy),original);
const male=changeModel(woman,'male').value;
assert.equal(male.eyeShape,'classic');
const man=saveAvatarLook(named(named(male,'face','chic'),'eyeShape','sharp'),5,'런웨이').value;
const back=changeModel(man,'female').value;
assert.equal(back.eyeShape,'soft');assert.equal(back.face,'wink');
assert.deepEqual(back.collection,woman.collection);
assert.deepEqual(changeModel(back,'male').value,man);
assert.equal(runwayLooks(back).find(v=>v.name==='런웨이').eyeShape,'sharp');
assert.equal(runwayLooks(back).find(v=>v.name==='윙크').eyeShape,'soft');
assert(!validAvatar({...back,eyeShape:null}));
assert(!validAvatar({...back,partner:{...back.partner,eyeShape:2}}));
for(const key of ['partner','collection']){
 const bad=structuredClone(back);bad[key].looks[5].eyeShape='fake';assert(!validAvatar(bad));
}
for(const invalid of [['eyeShape','bogus'],['face','soft'],['pose','wave'],['__proto__','classic']]){
 assert(!changeAvatarLook(woman,...invalid).ok);
}
assert.deepEqual(studioFaces.map(f=>f.id),['smile','sparkle','calm','wink','chic','surprise']);
assert.deepEqual(eyeShapes.map(f=>f.id),['classic','soft','sharp']);
for(const model of [base,male])for(const {id:eyeShape} of eyeShapes)for(const {id:face} of studioFaces){
 const value={...model,eyeShape,face};
 assert(validAvatar(value));
 const code=styleCode(value),decoded=decodeStyle(code);
 assert.equal(decoded.eyeShape||'classic',eyeShape);
 assert.equal(decoded.face,face);assert.deepEqual(decoded.equipped,model.equipped);
 assert.deepEqual(decoded.dyes??{},model.dyes);
 assert.equal(styleCode(decoded),code);
}
for(const [idx,v] of [emptyAvatar(),male,base,woman].entries()){
 const code=styleCode(v);assert(code.startsWith('AK'+(idx+1)+'.'));assert(decodeStyle(code));
}
assert.equal(decodeStyle(styleCode(woman).replace('.soft.','.other.')),null);
for(const v of [legacy,back]){
 const slots=readSlots({getItem:key=>key===AVATAR_KEY?JSON.stringify(v):null});
 await verify(await pack(slots));
}

// Exercise the same member command allowlist, CAS and validation as the private game.
const origin='https://example.test';
const api=service({path:':memory:',origin,cloud:true,login:{},env:{}});
let cookie='';
const call=async(path,data)=>api.call({path,method:data?'POST':'GET',headers:{cookie,origin,
 'content-type':'application/json'},raw:Buffer.from(JSON.stringify(data||{}))});
const me=async()=>(await call('profile')).body.member;
async function update(action,...args){
 const {rev,owner}=await me();
 return (await call('wallet',{action,args,rev,owner})).body;
}
try{
 const auth=await call('register',{name:'testeye',password:'test-member-111'});
 cookie=auth.headers['Set-Cookie'].split(';')[0];
 for(const args of [['purchaseAvatar','hat-beret'],['equipAvatar','hat','hat-beret'],['setDyes',base.dyes],
  ['setAvatarLook','eyeShape','soft'],['setAvatarLook','face','wink'],['saveLook',4,'인사',{}]]){
  assert((await update(...args)).ok,args[0]);
 }
 const saved=await me();
 for(const args of [['eyeShape','oops'],['pose','victory'],['face','bogus']]){
  assert.equal((await update('setAvatarLook',...args)).ok,false);
 }
 assert.deepEqual((await me()).value,saved.value);
 for(const args of [['switchModel','male'],['setAvatarLook','face','surprise'],['setAvatarLook','eyeShape','sharp'],
  ['saveLook',4,'놀람',{}],['switchModel','female'],['setAvatarLook','eyeShape','classic'],
  ['setAvatarLook','face','chic'],['setDyes',{}],['loadLook',4]])assert((await update(...args)).ok,args[0]);
 const latest=(await me()).value;
 for(const prop of ['face','eyeShape','equipped','dyes','collection','earned','spent','purchases']){
  assert.deepEqual(latest[prop],saved.value[prop],prop);
 }
 assert(saved.value.owned.every(id=>latest.owned.includes(id)));
 assert.equal(latest.partner.looks[4].face,'surprise');
 assert.equal(latest.partner.looks[4].eyeShape,'sharp');
 assert(!Object.hasOwn(latest,'pose'));
}finally{api.close();}
console.log('Appearance, old saves, 36 style codes, model isolation, member storage and backups passed');
