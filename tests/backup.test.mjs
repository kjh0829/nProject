import assert from 'node:assert/strict';
import {gameKeys,readSlots,journalKey,epochKey,journal,epoch,recoverInterrupted} from '../docs/backup-guard.mjs';
import {capture,inspect,pack,verify,importFile,restore,undoCopy,rotate,maxBytes} from '../docs/backup-core.mjs';
import {AVATAR_KEY,ensureAvatar,claimWeek,saveLook,toggleFavorite} from '../docs/avatar-store.mjs';
import {period} from '../docs/week-core.mjs';
import {saveJourney,JOURNEY_KEY} from '../docs/journey-saves.mjs';
import {createJourneyPuzzle,createScorePuzzle,bestHint,applyMove} from '../docs/puzzle-core.mjs';
import {saveScore,SCORE_KEY} from '../docs/score-saves.mjs';
import {questKey,readQuest,saveQuest,newQuestBoard} from '../docs/quest-saves.mjs';
import {PROFILE_KEY,updateProfile} from '../docs/profile-store.mjs';

const map=new Map();
const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const slots=()=>readSlots(store);
const apply=copy=>restore(store,{...capture(store),copy});
const move=state=>applyMove(state,...bestHint(state).pair).state;
const file=copy=>new Blob([JSON.stringify(copy)]);
map.set('unrelated','private');
await ensureAvatar(store);
const blank=await pack(slots());
assert.equal(inspect(blank.slots).points,100);
assert.equal((await claimWeek({key:'checkin',...period()},store)).ok,true);
assert((await toggleFavorite('hair-cocoa',store)).ok);
assert((await saveLook(0,'Spring',{},store)).ok);
assert(await updateProfile({type:'nickname',value:'Nova'},store));
const stage=createJourneyPuzzle(1);
assert(saveJourney({state:move(stage),undo:stage,restart:null},store));
const score=createScorePuzzle('test');
assert(saveScore({state:move(score),undo:score,baseline:0,restart:null},store));
for(const id of [1,2,3]){
 const quest=readQuest(id,Date.now(),store);
 const board=newQuestBoard(id,quest.hour);
 assert(saveQuest({state:move(board),undo:board,restart:null},null,store));
}
const now=Date.now(),full=await pack(slots(),now);
assert.equal((await verify(full)).points,110);
assert.deepEqual(Object.keys(full.slots),gameKeys);
assert(!JSON.stringify(full).includes('private'));
assert.deepEqual(await importFile(file(full)),full);
assert.equal(JSON.parse(full.slots[AVATAR_KEY]).collection.looks[0].name,'Spring');
for(const key of gameKeys)await assert.rejects(pack({...full.slots,[key]:'{broken'}));
for(const [key,record] of [[AVATAR_KEY,{...JSON.parse(full.slots[AVATAR_KEY]),earned:999}],
 [JOURNEY_KEY,{version:1,records:1,slots:{}}],[SCORE_KEY,{version:1,best:-1}],
 [questKey(1),JSON.parse(full.slots[questKey(2)])],[PROFILE_KEY,{version:2}]]){
 await assert.rejects(pack({...full.slots,[key]:JSON.stringify(record)}));
}
for(const bad of [null,{...full,at:now+1},{...full,version:2},{...full,checksum:'0'},
 {...full,slots:{...full.slots,unrelated:'x'}},{...full,slots:blank.slots}]){
 await assert.rejects(importFile(file(bad)));
 await assert.rejects(apply(bad));
 assert.deepEqual(slots(),full.slots);
}
await assert.rejects(importFile({size:maxBytes+1}));
const history=rotate(null,full,'');
assert.equal(rotate(history,await pack(full.slots,now+5),''),history);
assert.throws(()=>rotate(history,blank,''),/missing/);
const tomorrow=rotate(history,await pack(blank.slots,now+86400000),'new');
assert.equal(tomorrow.daily,full);
assert.equal(tomorrow.previous,full);

const stale={...capture(store),copy:blank};
await updateProfile({type:'nickname',value:'Stella'},store);
await assert.rejects(restore(store,stale),/stale/);
assert.equal(inspect(slots()).nickname,'Stella');
await updateProfile({type:'nickname',value:'Nova'},store);
const original=[...map].sort();
for(const failure of [journalKey,AVATAR_KEY,epochKey]){
 let fail=true;
 const quota={...store,setItem(k,v){if(k===failure&&fail){fail=false;throw Error('quota');}store.setItem(k,v);}};
 await assert.rejects(restore(quota,{...capture(store),copy:blank}),/quota/);
 assert.deepEqual([...map].sort(),original);
}
await apply(blank);
assert.deepEqual(slots(),blank.slots);
const undo=await undoCopy(journal(store));
assert.deepEqual(undo.slots,full.slots);
await apply(undo);
assert.deepEqual(slots(),full.slots);
assert(!recoverInterrupted(store));
const previous=epoch(store);
map.set(journalKey,JSON.stringify({version:1,id:'interrupted',previous,at:now,before:slots()}));
map.delete(SCORE_KEY);
assert(recoverInterrupted(store));
assert.deepEqual(slots(),full.slots);
map.set(PROFILE_KEY,'{bad');
await apply(blank);
assert.equal(await undoCopy(journal(store)),null);
assert.equal(map.get('unrelated'),'private');
console.log('Backup files and all seven slots, checksum, corrupted input, quota rollback, interrupted restore, undo, stale preview and private key isolation PASS');
