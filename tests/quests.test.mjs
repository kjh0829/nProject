import assert from 'node:assert/strict';
import {applyMove,bestHint,validSnapshot,createQuestPuzzle,createJourneyPuzzle} from '../docs/puzzle-core.mjs';
import {questIds,questHour,questPoints,HOUR,nextHour} from '../docs/quest-data.mjs';
import {questKey,readQuest,saveQuest,newQuestBoard} from '../docs/quest-saves.mjs';
import {claimAvatarGame,readAvatar,AVATAR_KEY,purchaseAvatar} from '../docs/avatar-store.mjs';
import {avatarBalance,validAvatar} from '../docs/avatar-core.mjs';
import {validSlot} from '../docs/puzzle-saves.mjs';

const memory=new Map();
const store={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
const boundary=Date.parse('2026-12-31T23:00:00.000Z');
const issued=questHour(boundary)-1;
const move=s=>applyMove(s,...bestHint(s).pair).state;
function solve(s){
  while(s.status==='playing') s=move(s);
  assert.equal(s.status,'won');
  assert(validSnapshot(s));
  return s;
}
for(const id of questIds){
  for(let pattern=0;pattern<12;pattern++) {
    solve(createQuestPuzzle(id,12+pattern,32));
    const initial=newQuestBoard(id,issued+pattern);
    assert(validSnapshot(initial));
    assert.deepEqual(initial,createQuestPuzzle(id,initial.hour,initial.variant));
    solve(initial);
  }
  assert.equal(readQuest(id,boundary-1,store).hour,issued);
}
const start=newQuestBoard(1,issued);
const mid=move(start);
assert.equal(mid.status,'playing');
assert(saveQuest({state:mid,undo:start},null,store));
assert(saveQuest({state:start,restart:{state:mid,undo:start}},null,store));
assert(!saveQuest({state:mid,undo:newQuestBoard(2,issued)},null,store));
assert(!saveQuest({state:mid},boundary,store));
assert(!validSlot({key:'stage-1',state:mid}));
assert(!validSnapshot({...mid,quest:2}));
assert(!validSnapshot({...mid,hour:issued+1}));
assert.deepEqual(readQuest(1,boundary,store).run.restart.state,mid);
assert.equal(readQuest(3,boundary+30*HOUR,store).hour,issued);
const before={kind:'quest',completedAt:boundary-1,state:solve(newQuestBoard(2,issued))};
const at={kind:'quest',completedAt:boundary,state:solve(mid)};
assert.equal(nextHour(before.completedAt),boundary);
assert.equal(nextHour(at.completedAt),boundary+HOUR);
for(const game of [before,at]){
  const {state,completedAt}=game;
  assert(saveQuest({state},completedAt,store));
  assert(!saveQuest({state},completedAt+HOUR,store));
  assert(!(await claimAvatarGame({...game,kind:'journey'},store)).ok);
  assert(!(await claimAvatarGame({...game,completedAt:boundary-HOUR-1},store)).ok);
  assert(!(await claimAvatarGame({...game,state:solve(createJourneyPuzzle(1))},store)).ok);
  const quota={...store,setItem(){throw Error('quota');}};
  assert(!(await claimAvatarGame(game,quota)).ok);
  assert(!readQuest(state.quest,boundary+HOUR,store).paid);
  assert.equal(readQuest(state.quest,boundary+HOUR,store).completedAt,completedAt);
  const paid=await claimAvatarGame(game,store);
  assert.equal(paid.receipt.amount,questPoints(state.quest));
  assert((await claimAvatarGame({...game,completedAt:boundary+HOUR},store)).duplicate);
}
assert.equal(readQuest(2,boundary-1,store).paid,true);
assert.equal(readQuest(2,boundary,store).hour,issued+1);
assert.equal(readQuest(1,boundary+HOUR-1,store).paid,true);
assert.equal(readQuest(1,boundary+HOUR,store).hour,issued+2);
assert.equal(readQuest(1,boundary+9*HOUR,store).hour,issued+2);
assert.equal(readQuest(3,boundary+HOUR,store).hour,issued);
assert(!saveQuest({state:mid},null,store));
assert.equal(avatarBalance(readAvatar(store).value),150);
const next={kind:'quest',completedAt:boundary+HOUR+12000,state:solve(newQuestBoard(1,issued+2))};
assert(saveQuest({state:next.state},next.completedAt,store));
await Promise.all([claimAvatarGame(next,store),claimAvatarGame(next,store)]);
assert((await claimAvatarGame(at,store)).duplicate);
assert((await purchaseAvatar('hat-beret',store)).ok);
const wallet=readAvatar(store).value;
assert.equal(avatarBalance(wallet),110);
assert.equal(wallet.claims['quest:1'].count,2);
assert.equal(wallet.claims['quest:1'].completedAt,next.completedAt);
assert(validAvatar(wallet));
wallet.claims['quest:1'].count++;
assert(!validAvatar(wallet));
assert.equal(readQuest(1,boundary+100*HOUR,store).hour,issued+3);
assert.equal(readQuest(2,boundary+100*HOUR,store).hour,issued+1);
const raw=memory.get(AVATAR_KEY);
memory.set(questKey(1),'{bad');
assert(!readQuest(1,boundary,store).writable);
assert(!saveQuest({state:mid},null,store));
assert.equal(memory.get(questKey(1)),'{bad');
assert.equal(memory.get(AVATAR_KEY),raw);
const blocked={getItem(){throw Error('blocked');}};
assert(!readQuest(1,boundary,blocked).writable);
assert(!saveQuest({state:mid},null,blocked));
console.log('Quest boards, slot isolation, UTC boundary, offline carry-over, single rewards, wallet and storage failures PASS');
