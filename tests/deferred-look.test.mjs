import assert from 'node:assert/strict';
import {ensureAvatar,skipFirstLook,readAvatar,saveFirstLook,purchaseAvatar} from '../docs/avatar-store.mjs';
import {emptyAvatar,validAvatar,avatarBalance} from '../docs/avatar-core.mjs';
import {firstGiftAvailable} from '../docs/debut.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {readSlots} from '../docs/backup-guard.mjs';

const gift={body:'female',hair:'hair-peach',set:'dusk',skin:'peach',face:'smile'};
assert.equal(firstGiftAvailable(emptyAvatar()),false);
for(const purchased of ['hair-peach','top-starlit']){
 const items=new Map(),storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
 await ensureAvatar(storage);
 assert((await skipFirstLook(storage)).ok);
 const skipped=readAvatar(storage).value;
 assert.equal(skipped.welcomeLook,false);
 assert(firstGiftAvailable(skipped));
 const {ok,value:before}=await purchaseAvatar(purchased,storage);
 assert(ok&&firstGiftAvailable(before));
 const {ok:received,value:after}=await saveFirstLook({...gift,keepOutfit:true},storage);
 assert(received&&validAvatar(after));
 assert.deepEqual(after.equipped,before.equipped);
 assert.equal(avatarBalance(after),avatarBalance(before));
 assert.deepEqual(after.purchases,before.purchases);
 assert.equal(after.owned.length,before.owned.length+3);
 assert(!firstGiftAvailable(after));
 assert(!(await saveFirstLook(gift,storage)).ok);
 assert(!firstGiftAvailable((await skipFirstLook(storage)).value));
 await verify(await pack(readSlots(storage)));
}
console.log('PASS deferred welcome, overlap with paid clothes and hair, wallet ledger and backup');
