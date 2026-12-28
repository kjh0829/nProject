import {allowSave} from './backup-guard.mjs';
import {readJourney} from './journey-saves.mjs';
import {readAvatar} from './avatar-store.mjs';
import {readScore} from './score-saves.mjs';
import {achievements,summarize} from './profile-core.mjs';

export const PROFILE_KEY='teum-profile-v1';
const initial=()=>({version:1,nickname:'',title:null,chain:0,turnBest:0});
export function validNickname(name){
 return typeof name==='string'&&!!name&&name===name.trim()&&Array.from(name).length<=12&&
  !/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(name)&&/[^\p{Cf}\p{Z}\p{M}]/u.test(name);
}
const peak=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function valid(p){
 return p?.version===1&&(p.nickname===''||validNickname(p.nickname))&&
  (p.title===null||achievements.some(a=>a.title&&a.id===p.title))&&peak(p.chain,40)&&peak(p.turnBest,1e7);
}
function read(storage){
 try{
  const raw=(storage??globalThis.localStorage).getItem(PROFILE_KEY);
  const value=raw===null?initial():JSON.parse(raw);
  if(valid(value))return {value,writable:true};
 }catch{}
 return {value:initial(),writable:false};
}
export function snapshot(storage){
 const p=read(storage),j=readJourney(storage),s=readScore(storage),w=readAvatar(storage);
 const m=!storage&&globalThis.runway;
 const profile=m?{...p.value,nickname:m.nick||p.value.nickname||'모델 '+m.owner.slice(0,6),title:m.title}:p.value;
 const summary=m?.summary||summarize(profile,j.value,s.value,w.value);
 return {profile,wallet:w.value,writable:p.writable,complete:j.writable&&s.writable&&w.writable,
  ...summary,stats:{...summary.stats,turnBest:p.value.turnBest}};
}

// Re-read under the lock so a peak saved by another tab survives a name edit.
export async function updateProfile(action,storage){
 if(globalThis.runway&&['nickname','title'].includes(action.type)&&!storage){
  const key=action.type==='nickname'?'nick':'title';
  if(key==='nick'&&!validNickname(action.value))return false;
  if(key==='title'&&action.value!==null&&!snapshot().earned.some(a=>a.title&&a.id===action.value))return false;
  try{
   const r=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:key,[key]:action.value,owner:runway.owner})});
   if(!r.ok)return false;
   runway[key]=action.value;
  }catch{return false;}
 }
 function apply(){
  const old=read(storage);
  if(!old.writable||!allowSave(storage??globalThis.localStorage))return false;
  const next={...old.value};
  switch(action.type){
   case 'nickname':
    if(!validNickname(action.value))return false;
    next.nickname=action.value;
    break;
   case 'title':
    if(action.value!==null&&!snapshot(storage).earned.some(a=>a.title&&a.id===action.value))return false;
    next.title=action.value;
    break;
   case 'turn':
    if(!peak(action.chain,40)||!action.chain||!peak(action.points,1e7))return false;
    next.chain=Math.max(next.chain,action.chain);
    next.turnBest=Math.max(next.turnBest,action.points);
    break;
   default:return false;
  }
  if(!valid(next))return false;
  if(JSON.stringify(next)!==JSON.stringify(old.value)){
   try{(storage??globalThis.localStorage).setItem(PROFILE_KEY,JSON.stringify(next));}
   catch{return false;}
   globalThis.window?.dispatchEvent(new Event('teum-profile-changed'));
  }
  return true;
 }
 try{return globalThis.navigator?.locks?.request?await navigator.locks.request(PROFILE_KEY,apply):apply();}
 catch{return false;}
}
