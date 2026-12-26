import assert from 'node:assert/strict';
import {emptyAvatar,validAvatar,firstCuts} from '../docs/avatar-core.mjs';
import {ensureAvatar,saveFirstLook,setOutfitTarget,setAvatarWish,readAvatar} from '../docs/avatar-store.mjs';
import {targetFor,starterSets,starterPatch} from '../docs/debut.mjs';
import {signature,hasSky} from '../docs/showcase-core.mjs';
import {chapters} from '../docs/campaign.mjs';
import {changeModel,dressCode,stampOutfit} from '../docs/runway-core.mjs';
import {decodeStyle,styleCode} from '../docs/style-code.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {readSlots} from '../docs/backup-guard.mjs';

function memory(){
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
}
for(const body of ['female','male'])for(const set of Object.keys(starterSets)){
 const storage=memory();
 await ensureAvatar(storage);
 const gift={body,set,hair:firstCuts(body)[1],face:'smile',skin:'ivory'};
 const {ok,value:v}=await saveFirstLook(gift,storage);
 assert(ok);
 assert.equal(v.spent,0);
 for(const [slot,id] of Object.entries(starterPatch(body,set))){
  assert.equal(v.equipped[slot],id);assert(v.owned.includes(id));assert(!itemById(id).reward);
 }
 assert(validAvatar(changeModel(v,body==='male'?'female':'male').value));
 assert(!(await saveFirstLook(gift,storage)).ok);
 assert(!validAvatar({...v,debut:{body,set:'unknown'}}));
 const outfit={...v.equipped,hat:'hat-beret',hair:body==='male'?'hair-comma':'hair-moon'};
 assert((await setOutfitTarget(outfit,storage)).ok);
 const saved=readAvatar(storage).value;
 const target=targetFor(saved);
 assert.deepEqual(target.outfit,outfit);
 assert.equal(target.cost,itemById(outfit.hat).price+itemById(outfit.hair).price);
 assert.equal(target.rounds,Math.ceil(Math.max(0,target.cost-100)/40));
 assert.equal(saved.spent,0);
 assert(!(await setOutfitTarget({...outfit,top:(body==='male'?'m-':'')+'citrus-lane-top'},storage)).ok);
 assert(!(await setOutfitTarget({...outfit,hair:body==='male'?'hair-peach':'hair-part'},storage)).ok);
 await verify(await pack(readSlots(storage)));
 assert.equal(targetFor((await setAvatarWish(null,storage)).value),null);
 const config={...saved,dyes:{hair:0,eyes:3,tips:7,fade:1,top:5,bottom:10,shoes:11},fair:{style:3}};
 const code=styleCode(config),decoded=decodeStyle(code);
 assert.deepEqual(decoded.dyes,config.dyes);
 assert.equal(decoded.fair.style,3);assert.equal(styleCode(decoded),code);
 assert(!decodeStyle(code.replace('.07135ab3.','.07135ab5.')));
 assert(!decodeStyle(code.replace('.07135ab3.','.0-135ab3.')));
 assert(!decodeStyle(code.replace(body,body==='male'?'female':'male')));
 assert.equal(styleCode(decodeStyle(styleCode(v))),styleCode(v));
}
const base=emptyAvatar();
assert.equal(signature(base).level,0);
assert(!validAvatar({...base,dyes:{top:12}}));
for(const chapter of chapters){
 const owned=[...base.owned];
 for(const [i,part] of ['top','shoe','skirt','gold'].entries()){
  const id=chapter.id+'-'+part;
  assert.equal(itemById(id).reward,part);
  owned.push(i%2?'m-'+id:id);
  assert.equal(signature({owned}).level,i+1);
  owned.push(i%2?id:'m-'+id);
  assert.equal(signature({owned}).level,i+1);
  if(i===1)assert(validAvatar({...base,owned,dyes:{top:12}}));
 }
}
let v={...base,stamps:{last:100,total:1}};
assert(validAvatar(v));
for(let day=101;day<=107;day++){
 const now=day*86400000;
 const code=dressCode(v,now);
 v={...v,dyes:Object.fromEntries(code.rules.map(r=>[r.slot,r.index]))};
 assert(!stampOutfit(v,day-1,now).ok);
 const result=stampOutfit(v,day,now);
 assert(result.ok&&validAvatar(result.value));
 v=result.value;
 assert.equal(v.earned,(day-100)*10);
 assert.equal(hasSky(v),day>=102);
 assert(!stampOutfit(v,day,now).ok);
}
assert(!validAvatar({...v,stamps:{...v.stamps,credit:90},earned:90}));
console.log('6 debut outfits, goals, old and new sharing, 20 chapters and 7 UTC themes PASS');
