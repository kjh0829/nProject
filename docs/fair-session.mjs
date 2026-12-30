// member-init scopes localStorage by owner and test epoch. Keep only replay
// inputs on this device. Scores, damage, boosts and rewards are never restored.
import {advance,bossHP,roundKey,startRound} from './fair-core.mjs';

const slot='fair-round-v1';
export function clearRound(){
 if(!window.runway)return;
 try{localStorage.removeItem(slot);}catch{}
 window.dispatchEvent(new Event('runway-fair-draft'));
}
export function rememberRound({mode,key,path},serial){
 if(!window.runway)return;
 try{
  localStorage.setItem(slot,JSON.stringify({owner:window.runway.owner,mode,key,serial,path}));
 }catch{return false;}
 return true;
}
export function savedRound(f){
 if(!window.runway)return;
 try{
  const raw=localStorage.getItem(slot);
  if(!raw)return;
  const {owner,mode,key,serial,path}=JSON.parse(raw);
  if(owner===window.runway.owner&&serial===f.serial&&['daily','boss','season'].includes(mode)&&
     !(mode==='boss'&&f.damage>=bossHP)&&key===roundKey(mode,f)&&Array.isArray(path)&&path.length&&path.length<10){
   let r=startRound(mode,key);
   for(const pair of path){
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(i=>Number.isInteger(i)&&i>=0&&i<36)){r=null;break;}
    r=advance(r,...pair)?.next;
    if(!r||r.status!=='playing')break;
   }
   if(r?.status==='playing')return r;
  }
 }catch{}
 // Malformed, completed, superseded or from another event period.
 try{localStorage.removeItem(slot);}catch{}
}
