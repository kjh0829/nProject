import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {emptyAvatar,validAvatar,avatarBalance,dressAvatar,saveAvatarLook} from '../docs/avatar-core.mjs';
import {changeModel,dressCode,stampOutfit,runwayLooks} from '../docs/runway-core.mjs';
import {styleCode,decodeStyle} from '../docs/style-code.mjs';
import {catalog} from '../docs/wardrobe-core.mjs';
import {validDyes} from '../docs/atelier-color.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {AVATAR_KEY} from '../docs/avatar-store.mjs';
import {readSlots} from '../docs/backup-guard.mjs';
const initial=emptyAvatar();
initial.owned=initial.owned.filter(id=>id!=='hair-part');
assert(validAvatar(initial));
const original=saveAvatarLook({...initial,dyes:{tips:2,fade:0}},5,'봄').value;
const male=changeModel(original,'male').value;
assert(validAvatar(male));
assert.equal(male.equipped.hair,'hair-part');
assert.equal(avatarBalance(male),avatarBalance(initial));
const bought=dressAvatar(male,{hair:'hair-shadow'});
assert(bought.ok);
const saved=saveAvatarLook(bought.value,5,'달').value;
const back=changeModel(saved,'female').value;
assert(validAvatar(back));
assert.deepEqual(back.collection,original.collection);
assert.deepEqual(back.equipped,original.equipped);
assert.deepEqual(back.dyes,original.dyes);
assert.equal(avatarBalance(back),avatarBalance(bought.value));
assert.equal(back.partner.looks[5].name,'달');
assert.equal(runwayLooks(back).length,4);
assert.deepEqual(changeModel(back,'male').value,saved);
for(const state of [initial,back,saved]){
 const code=styleCode(state);
 const look=decodeStyle(' '+code+' ');
 assert.equal(look.body??'female',state.body??'female');
 assert.deepEqual(look.equipped,state.equipped);
}
assert.equal(decodeStyle('AK2.male'),null);
for(const patch of [{body:'female'},{dyes:{tips:12}},{looks:[]},{equipped:initial},{skin:'missing'}])
 assert(!validAvatar({...back,partner:{...back.partner,...patch}}));
for(const invalid of [{fade:1},{tips:1,fade:3},{tips:0,fade:-1}])assert(!validDyes(invalid));
const themes=new Set();
let v=saved;
for(let day=20;day<27;day++){
 const t=day*86400000,code=dressCode(v,t);
 themes.add(code.id);
 assert(!stampOutfit(v,day,t).ok);
 const dyes=Object.fromEntries(code.rules.map(({slot,index})=>[slot,index]));
 assert(validDyes(dyes));
 const look={...v,dyes};
 assert(!stampOutfit(look,day,t+86400000).ok);
 const result=stampOutfit(look,day,t+86399999);
 assert(result.ok);
 v=result.value;
 assert(validAvatar(v));
 assert(!stampOutfit(changeModel(v,'female').value,day,t).ok);
}
assert.equal(themes.size,7);
assert.equal(v.stamps.total,7);
await verify(await pack(readSlots({getItem:k=>k===AVATAR_KEY?JSON.stringify(v):null})));
const root=new URL('../docs/assets/studio-wardrobe/',import.meta.url);
const book=Object.assign({},...['manifest.json','long-hair-v2.json'].map(f=>JSON.parse(readFileSync(new URL(f,root)))));
for(const cut of catalog.filter(i=>i.slot==='hair'&&i.id!=='hair-silver')){
 for(const id of cut.style==='long'?[cut.id,cut.id+'-back']:[cut.id]){
  const [file,x,y,,,w,h]=book[id+'@2'];
  const [,ax,ay,,,aw,ah]=book[id];
  assert.deepEqual([x,y,w,h],[ax,ay,2*aw,2*ah],id);
  assert(existsSync(new URL(file,root)));
 }
}
console.log('Runway model switch, shared spending, dual outfits, backup, seven UTC themes, HD registration PASS');
