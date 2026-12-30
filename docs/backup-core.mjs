import {avatarBalance} from './avatar-core.mjs';
import {AVATAR_KEY} from './avatar-store.mjs';
import {JOURNEY_KEY,readJourney} from './journey-saves.mjs';
import {snapshot,PROFILE_KEY} from './profile-store.mjs';
import {parseQuest,questKey} from './quest-saves.mjs';
import {questIds} from './quest-data.mjs';
import {gameKeys,validSlots,equalSlots,epoch,replaceSlots,readSlots} from './backup-guard.mjs';

export const maxBytes=8*1024*1024;
const format='alchankki.game';
const encoder=new TextEncoder();
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
function check(value){if(!value)throw Error('invalid');}

// Use the same validators as gameplay, without initializing a missing wallet
// or advancing an expired quest while inspecting someone else's file.
export function inspect(slots){
 check(validSlots(slots)&&slots[AVATAR_KEY]!==null);
 const storage={getItem:key=>slots[key]};
 const data=snapshot(storage);
 check(data.complete&&data.writable);
 if(slots[JOURNEY_KEY]!==null){
  const journey=JSON.parse(slots[JOURNEY_KEY]);
  check(record(journey.records)&&record(journey.slots));
  for(const k of [...Object.keys(journey.records),...Object.keys(journey.slots)])check(/^[1-9]\d*$/.test(k));
 }
 for(const id of questIds){
  const raw=slots[questKey(id)];
  if(raw!==null)parseQuest(raw,id);
 }
 return {nickname:data.profile.nickname,level:data.level,points:avatarBalance(data.wallet),
  ...data.stats,achievements:data.earned.length};
}

const account=globalThis.runway?.owner;
async function digest(at,slots,owner=account){
 const payload=JSON.stringify([format,1,at,...(owner?[owner]:[]),...gameKeys.map(k=>slots[k])]);
 const bytes=encoder.encode(payload);
 check(bytes.length<=maxBytes);
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
}

export async function pack(slots,at=Date.now()){
 inspect(slots);
 const checksum=await digest(at,slots);
 return {format,version:1,at,slots,checksum,...(account?{owner:account}:{})};
}

export async function verify(copy,owner=account){
 if(owner&&copy?.owner!==owner)throw Error("account");
 check(record(copy)&&copy.format===format&&copy.version===1&&Object.keys(copy).length===(owner?6:5));
 check(Number.isSafeInteger(copy.at)&&copy.at>0&&copy.at<=8640000000000000&&validSlots(copy.slots));
 check(copy.checksum===await digest(copy.at,copy.slots,owner));
 return inspect(copy.slots);
}
export async function importFile(file){
 check(file.size>0&&file.size<=maxBytes);
 const copy=JSON.parse(await file.text());
 await verify(copy);
 return copy;
}

// Keep the verified file unchanged. Project only device data onto the current
// member's wallet, stage records and identity, for both preview and commit.
export function deviceRestoreSlots(before,slots){
 if(!account)return slots;
 const member=globalThis.runway;
 if(member.owner!==account)throw Error('account');
 const local={getItem:k=>before[k]},source={getItem:k=>slots[k]};
 const now=readJourney(local),next=readJourney(source);
 // member-init includes server records and local wins awaiting verification.
 const records=before[JOURNEY_KEY]&&now.writable?now.value.records:member.records;
 const journey={version:1,records,slots:next.value.slots};
 const current=snapshot(local).profile,{chain,turnBest}=snapshot(source).profile;
 const profile={...current,nickname:member.nick||current.nickname,title:member.title??null,chain,turnBest};
 return {...slots,
  [AVATAR_KEY]:JSON.stringify(member.value),
  [JOURNEY_KEY]:JSON.stringify(journey),
  [PROFILE_KEY]:before[PROFILE_KEY]||chain||turnBest||profile.nickname||profile.title?JSON.stringify(profile):null};
}

// The browser score and in-progress boards can be restored independently.
export function deviceSummary(slots){
 const getItem=k=>slots[k];
 const stages=Object.keys(readJourney({getItem}).value.slots).length;
 const quests=questIds.filter(id=>JSON.parse(getItem(questKey(id)))?.run).length;
 const score=JSON.parse(getItem(gameKeys[2]));
 const profile=JSON.parse(getItem(PROFILE_KEY));
 return {stages,quests,run:score?.run?.state?.score??null,best:score?.best||0,
  chain:profile?.chain||0,turnBest:profile?.turnBest||0};
}

export async function restore(storage,preview){
 await verify(preview.copy);
 const at=Date.now();
 let checksum=null;
 try{inspect(preview.before);checksum=await digest(at,preview.before);}catch{
  // Corrupt source records are kept for crash rollback, never offered as valid saves.
 }
 const id=crypto.getRandomValues(new Uint32Array(4)).join('-');
 const next=deviceRestoreSlots(preview.before,preview.copy.slots);
 if(account)inspect(next);
 replaceSlots(storage,preview.before,next,preview.epoch,id,at,checksum);
}

// Limit history to the latest change, its predecessor and the last snapshot
// before the current UTC day. Duplicate refreshes never move the timestamp.
export function rotate(history,copy,revision){
 const same=history?.revision===revision;
 const latest=history?.latest;
 if(same&&latest&&equalSlots(latest.slots,copy.slots))return history;
 if(same&&latest){
  if(gameKeys.some(k=>latest.slots[k]!==null&&copy.slots[k]===null))throw Error('missing');
  // A missing wallet can be initialized again by the normal first-visit flow.
  // Neither lifetime earnings nor cumulative spending can go down during play.
  const old=JSON.parse(latest.slots[AVATAR_KEY]),current=JSON.parse(copy.slots[AVATAR_KEY]);
  if(current.earned<old.earned||current.spent<old.spent)throw Error('missing');
 }
 const day=at=>Math.floor(at/86400000);
 const daily=latest&&day(copy.at)!==day(latest.at)?latest:history?.daily;
 return {revision,latest:copy,previous:latest,daily};
}

export function capture(storage){
 return {before:readSlots(storage),epoch:epoch(storage)};
}

export async function undoCopy(entry){
 if(!entry?.checksum)return null;
 const copy={format,version:1,at:entry.at,slots:entry.before,checksum:entry.checksum,...(account?{owner:account}:{})};
 await verify(copy);
 return copy;
}
