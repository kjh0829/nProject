import assert from 'node:assert/strict';
import {emptyAvatar,buyAvatarItem,validAvatar,saveAvatarLook} from '../docs/avatar-core.mjs';
import {changeModel} from '../docs/runway-core.mjs';
import {studioAppearance,saveStudioLook,fittingModel,loadStudioLook,previewDyes} from '../docs/studio-look.mjs';
import {AVATAR_KEY,saveFair} from '../docs/avatar-store.mjs';

const beforeColor={hair:0,top:8,bottom:3};
const trialColor={hair:6,tips:3,fade:1,top:10,bottom:4,eyes:8};
const selected={hair:'a',top:'b',bottom:'c'};
assert.deepEqual(previewDyes(beforeColor,trialColor,selected,{...selected,top:'new'}),{...trialColor,top:8});
assert.deepEqual(previewDyes(beforeColor,trialColor,selected,{...selected,hair:'new'}),{hair:0,top:10,bottom:4,eyes:8});
assert.deepEqual(previewDyes(beforeColor,trialColor,selected,selected),trialColor);
const bought=buyAvatarItem(emptyAvatar(),'top-mint').value;
const legacy=saveAvatarLook({...bought,dyes:{top:5,hair:0,tips:9,fade:1}},0,'기존 코디').value;
legacy.collection.looks.length=3;
const before=structuredClone(legacy);
const style=studioAppearance(legacy);
const patch={top:'top-mint'};
const original={...style,dyes:{hair:0,tips:9,fade:1}};
const first=saveStudioLook(legacy,4,'원래 색',patch,original);
assert(first.ok&&validAvatar(first.value));
assert.deepEqual(legacy,before);
assert.deepEqual(first.value.collection.looks[4].dyes,original.dyes);
assert.equal(first.value.collection.looks[4].equipped.top,'top-mint');
assert.equal(first.value.collection.looks.length,6);
assert.deepEqual(first.value.collection.looks[0],legacy.collection.looks[0]);
assert.deepEqual(first.value.equipped,legacy.equipped);
assert.deepEqual(first.value.dyes,legacy.dyes);
for(const wrong of [{skin:'none'},{face:'missing'},{eyeShape:'missing'},{body:'other'},
 {dyes:{top:12}},{dyes:{hair:12}},{dyes:{fade:1}},{fabric:1},{fabric:4}]){
 assert.equal(fittingModel(legacy,{...style,...wrong}),null);
 assert.equal(saveStudioLook(legacy,0,'오류',patch,{...style,...wrong}).ok,false);
}
for(const top of ['top-cafe','m-top-stripe','evergreen-couture','missing']){
 const invalid=saveStudioLook(legacy,1,'권한',{top},{...style,owned:[top],earned:123});
 assert(!invalid.ok);assert.deepEqual(invalid.value,legacy);
}
const other=changeModel(first.value,'male').value;
const male={...studioAppearance(other),dyes:{top:0},face:'smile'};
const saved=saveStudioLook(first.value,3,'다른 모델',{},male);
assert(saved.ok&&validAvatar(saved.value));
assert.deepEqual(saved.value.collection,first.value.collection);
assert.deepEqual(saved.value.equipped,legacy.equipped);
assert.deepEqual(saved.value.dyes,legacy.dyes);
assert.equal(saved.value.body,legacy.body);
assert.deepEqual(saved.value.partner.looks[3].dyes,{top:0});
assert.deepEqual(saved.value.partner.dyes,{});
const worn=loadStudioLook(saved.value,3,'male');
assert(worn.ok&&validAvatar(worn.value));
assert.equal(worn.value.body,'male');
assert.deepEqual(worn.value.dyes,{top:0});
assert.deepEqual(worn.value.partner.dyes,legacy.dyes);
assert.deepEqual(worn.value.partner.looks,first.value.collection.looks);
for(const k of ['purchases','claims','earned','spent','boxes'])assert.deepEqual(worn.value[k],before[k]);
assert(!loadStudioLook(saved.value,2,'male').ok);
assert(!loadStudioLook(saved.value,3,'other').ok);
assert.deepEqual(legacy,before);
let raw=JSON.stringify(legacy);
const store={getItem:k=>k===AVATAR_KEY?raw:null,setItem:(k,v)=>{assert.equal(k,AVATAR_KEY);raw=v}};
const same=await saveFair({type:'style',id:0},store);
assert(same.ok);assert.deepEqual(JSON.parse(raw),legacy);
const bad=await saveFair({type:'style',id:0,restoreDyes:{top:12}},store);
assert(!bad.ok);assert.deepEqual(JSON.parse(raw),legacy);
console.log('PASS temporary appearance, other-model slots, legacy data, ownership, colors and fabric');
