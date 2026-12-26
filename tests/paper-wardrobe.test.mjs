import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dressAvatar,emptyAvatar,loadAvatarLook,saveAvatarLook,validAvatar} from '../docs/avatar-core.mjs';
import {setDyes,readAvatar,AVATAR_KEY} from '../docs/avatar-store.mjs';
import {collectionOf} from '../docs/collection-core.mjs';
import {catalog,wardrobeSets} from '../docs/wardrobe-core.mjs';
import {albumFor} from '../docs/lookbook-core.mjs';
import {palette,validDyes} from '../docs/atelier-color.mjs';

const base=emptyAvatar();
const old={...base,collection:{background:'studio',wish:null,looks:[
 {name:'첫 코디',skin:base.skin,face:base.face,equipped:{...base.equipped}},null,null]}};
const original=JSON.stringify(old);
assert(validAvatar(old));
assert.equal(collectionOf(old).looks.length,6);
assert.equal(JSON.stringify(old),original);
assert.equal(palette.length,12);
const dyes={hair:0,tips:4,eyes:11,top:5,bottom:8,shoes:10};
for(const invalid of [null,[],{hair:12},{eyes:'1'},{tips:-1},{shoes:.5},{earned:1}]){
 assert(!validDyes(invalid));
 assert(!validAvatar({...old,dyes:invalid}));
}
const memory=new Map([[AVATAR_KEY,original]]);
const store={getItem:key=>memory.get(key)??null,setItem:(key,v)=>memory.set(key,v)};
assert.equal((await setDyes({top:99},store)).ok,false);
assert.equal(memory.get(AVATAR_KEY),original);
assert((await setDyes(dyes,store)).ok);
const wallet=readAvatar(store).value;
const last=saveAvatarLook(wallet,5,'새 옷');
assert(last.ok&&validAvatar(last.value));
assert.equal(last.value.spent,0);
assert.equal(last.value.collection.looks[0].name,'첫 코디');
assert(!saveAvatarLook(wallet,6,'잘못된 칸').ok);
assert(!saveAvatarLook(wallet,4,'미보유',{bottom:'bottom-nocturne'}).ok);
const first=loadAvatarLook(last.value,0).value;
assert.deepEqual(first.dyes,{});
assert.deepEqual(loadAvatarLook(first,5).value.dyes,dyes);
const corrupt=structuredClone(last.value);
corrupt.collection.looks[5].dyes.eyes=12;
assert(!validAvatar(corrupt));
const set=wardrobeSets.find(s=>s.id==='nocturne');
assert.equal(set.pieces.length,3);
assert.equal(dressAvatar(base,set.patch).reason,'funds');
const skirt=dressAvatar(base,{bottom:'bottom-nocturne'});
assert(skirt.ok&&validAvatar(skirt.value)&&skirt.value.spent===100);
const previous=wardrobeSets.filter(s=>s.id!=='nocturne');
assert.equal(albumFor({owned:previous.flatMap(s=>Object.values(s.patch))}).tier,4);
const load=file=>JSON.parse(readFileSync(new URL('../docs/assets/studio-wardrobe/'+file,import.meta.url)));
const parts={...load('manifest.json'),...load('long-hair-v2.json')};
const outfits=load('outfits-v1.json');
const slot=id=>catalog.filter(i=>i.slot===id&&!i.body);
let pairs=0;
for(const top of slot('top'))for(const bottom of slot('bottom')){
 const key=(top.base||top.id)+'_'+(bottom.base||bottom.id);
 assert(outfits[key],key);
 assert(parts[(top.base||top.id)+'-waist'],top.id);
 pairs++;
}
const cuts=catalog.filter(item=>item.slot==='hair');
const plate=item=>item.slot==='hair'&&item.body==='male'?'male-'+item.id:item.plate||item.base||item.id;
for(const hair of cuts)for(const hat of slot('hat')){
 const key=plate(hair)+'_'+hat.id;
 assert(parts[key]&&parts[key+'-dye'],key);
}
for(const item of catalog)assert(parts[plate(item)],item.id);
console.log(pairs+' compatible combinations, '+cuts.length*slot('hat').length+' dye masks, 6 looks, prior unlocks and wallet safety PASS');
