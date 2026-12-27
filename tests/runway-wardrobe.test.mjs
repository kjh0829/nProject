import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {emptyAvatar,validAvatar,avatarBalance,dressAvatar,saveAvatarLook} from '../docs/avatar-core.mjs';
import {changeModel,dressCode,stampOutfit,runwayLooks} from '../docs/runway-core.mjs';
import {styleCode,decodeStyle} from '../docs/style-code.mjs';
import {catalog,visibleItems} from '../docs/wardrobe-core.mjs';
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
const fitted=catalog.filter(i=>i.slot==='hair'&&i.body==='male');
assert.equal(fitted.length,10);
const shop=visibleItems({value:male,tab:'shop',slot:'hair',query:'',sort:'catalog'});
const available=fitted.filter(i=>!male.owned.includes(i.id));
assert.deepEqual(shop,available);
const maleCuts=fitted.map(i=>({...i,id:'male-'+i.id}));
const originalCuts=catalog.filter(i=>i.slot==='hair'&&(!i.body||book[i.id]));
for(const cut of [...originalCuts,...maleCuts]){
 // Six historical IDs also have an unused shared plate. New men's cuts have only male assets.
 if(cut.id.startsWith('male-'))assert.notEqual(book[cut.id][0],book[cut.id.slice(5)]?.[0]);
 for(const id of cut.style==='long'?[cut.id,cut.id+'-back']:[cut.id]){
  const [file,x,y,,,w,h]=book[id+'@2'];
  const [,ax,ay,,,aw,ah]=book[id];
  assert.deepEqual([x,y,w,h],[ax,ay,2*aw,2*ah],id);
  assert(existsSync(new URL(file,root)));
 }
}
console.log('Runway model switch, shared spending, dual outfits, backup, seven UTC themes, HD registration PASS');

for(const hair of ['hair-lilac','hair-part','hair-chocolate','hair-peach','hair-dandy','hair-silver','hair-comma','hair-shadow','hair-ronin','hair-frost',...maleCuts.map(i=>i.id)]){
 for(const hat of catalog.filter(item=>item.slot==='hat')){
  const key=hair+'_'+hat.id;
  const [,x,y,,,w,h]=book[key];
  const [file]=book[key+'@2'];
  assert.deepEqual(book[key+'@2'],[file,x,y,0,0,2*w,2*h]);
  assert.deepEqual(book[key+'-dye@2'],[file,x,y,2*w+4,0,2*w,2*h]);
  assert(existsSync(new URL(file,root)));
 }
}
// A theme brooch must have its own cell at both densities. Cape ties
// replace the hoodie strings and need a separate clean exposure too.
const trims=Object.keys(book).filter(key=>/^(?:.*-jewel|(?:mantle|cape)-\d)$/.test(key));
assert.equal(trims.filter(key=>key.endsWith('-jewel')).length,20);
assert.equal(trims.length,30);
assert.equal(new Set(trims.map(key=>book[key].join(','))).size,trims.length);
for(const key of [...trims,'mens-jacket3-yoke']){
 const [normal,x,y,u,v,w,h]=book[key];
 const [hd,...placement]=book[key+'@2'];
 assert.deepEqual(placement,[x,y,u*2,v*2,w*2,h*2],key);
 assert.notEqual(normal,hd);
 for(const file of [normal,hd])assert(existsSync(new URL(file,root)),file);
}
for(const suffix of ['', '@2'])assert.notDeepEqual(book['mens-jacket3'+suffix],book['mens-jacket3-yoke'+suffix]);
console.log('Enamel brooches, cape fittings and hood underlayer at both densities PASS');
const [,rx,ry,,,rw,rh]=book['hair-silver'];
const [ribbon]=book['hair-silver@2'];
assert(book['hair-silver-dye']);
assert.deepEqual(book['hair-silver-dye@2'],[ribbon,rx,ry,2*rw+4,0,2*rw,2*rh]);
console.log('Portrait hair and matched 2x hat stencils PASS');

for(const skin of ['peach','rose','honey','cocoa']){
 for(const face of ['smile','sparkle','calm']){
  for(const suffix of ['','-male']){
   const key=skin+'-face-'+face+suffix;
   const [base,x,y,u,v,w,h]=book[key];
   const [hd,...placement]=book[key+'@3'];
   assert.deepEqual(placement,[x,y,u*3,v*3,w*3,h*3],key);
   assert.notEqual(base,hd);
   for(const file of [base,hd])assert(existsSync(new URL(file,root)),file);
  }
 }
}
console.log('Both portraits, 3 expressions and 4 base skin tones at 1x and 3x PASS');

const suits=JSON.parse(readFileSync(new URL('outfits-v1.json',root)));
const coats=Object.keys(suits).filter(k=>k.startsWith('top-night_bottom-')&&!k.includes('@'));
assert(coats.includes('top-night_bottom-overall')&&coats.length>=10);
for(const suffix of ['', '@2']){
 assert.deepEqual(book['top-night-wool'+suffix].slice(1),book['top-night'+suffix].slice(1));
}
for(const key of ['mens-jacket2','top-night','top-night-wool',...coats]){
 const atlas=coats.includes(key)?suits:book;
 const [normal,x,y,,,w,h]=atlas[key];
 const [detail,...bounds]=atlas[key+'@2'];
 assert.deepEqual(bounds,[x,y,0,0,w*2,h*2],key);
 assert.notEqual(normal,detail);
 assert(w*2<=1600 && h*2<=1600 && 4*w*h<=1_600_000,key);
 for(const file of [normal,detail])assert(existsSync(new URL(file,root)),file);
}
console.log('Blazer light channels and '+coats.length+' night coat combinations at 1x and 2x PASS');

// The new male dress form has dedicated hands and a matching zoom plate
// for each garment. A fallback is only for old caches or network failures.
const mensPlates=new Set(catalog.filter(i=>i.body==='male'&&i.slot!=='hair').map(i=>i.plate));
for(const tone of ['peach','honey','rose','cocoa'])mensPlates.add('mens-hands-'+tone);
for(const id of mensPlates){
 const [,x,y,,,w,h]=book[id];
 const [file,...rect]=book[id+'@2'];
 assert.deepEqual(rect,[x,y,0,0,w*2,h*2],id);
 assert(existsSync(new URL(file,root)));
}
assert(mensPlates.size>=16);
console.log('Male camera plates, four hand tones and HD registration PASS');
