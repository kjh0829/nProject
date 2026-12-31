import {itemById,regularId} from './avatar-data.mjs';
import {editionItems} from './editions.mjs';
import {choiceKey,chosenPiece} from './outfit-choices.mjs';
import {themePieces} from './theme-pieces.mjs';
import {milestones} from './stage-prizes.mjs';

export const boxPrice=120, ribbonPrice=5;
export const ribbonTokenPrice=5;
export const boxThemes=[...new Set(themePieces.map(i=>i.box))];
const exclusiveIds=new Set(themePieces.map(i=>i.id));
const specials=new Map(boxThemes.map(id=>[id,themePieces.filter(i=>i.box===id)]));
const pairs=new Map(boxThemes.map(id=>[id,editionItems.filter(i=>i.edition===id&&i.reward)]));

// One receipt per item, including subsequent duplicates. Balances are
// derived, never restored from a second, independently writable balance.
export function boxLedger(v){
 // Weekly token trades are server receipts. A member restore never imports
 // the wallet from a device backup. Older wallets have no such receipts.
 const weeks=v.ribbonWeeks===undefined?[]:v.ribbonWeeks;
 if(!Array.isArray(weeks)||!weeks.every((week,i)=>Number.isSafeInteger(week)&&week>0&&
   week<15000000&&(!i||weeks[i-1]<week)))return null;
 const log=v.boxes;
 if(log!==undefined&&(!log||typeof log!=='object'||Array.isArray(log)))return null;
 const opened=new Set();
 if(log===undefined)return v.owned.some(id=>exclusiveIds.has(id))?null:{spend:0,ribbons:weeks.length,turns:0,opened};
 const owned=new Set(v.owned);
 let spend=0,ribbons=weeks.length,turns=0;
 for(const [id,entry] of Object.entries(log)){
  const item=itemById(id);
  if(!item||!owned.has(id)||!entry)return null;
  const region=item.box||item.edition;
  if(!specials.has(region))return null;
  if(!item.box){
   const original=v.choices?.[choiceKey(item)];
   if(!item.reward||!original||id===original||!owned.has(original))return null;
  }
  const {via,repeats}=entry;
  if(Array.isArray(entry)||Object.keys(entry).length!==2)return null;
  if(!Number.isSafeInteger(repeats)||repeats<0||repeats>1e7)return null;
  const grandfathered=v.tailored?.includes(id);
  if(via==='legacy'){
   if(!grandfathered||!repeats)return null;
  }else{
   if(grandfathered)return null;
   if(via==='free'){
    if(!item.box||opened.has(region))return null;
    opened.add(region);
   }else if(via==='points')spend+=boxPrice;
   else if(via!=='pick')return null;
   ribbons+=via==='pick'?-ribbonPrice:1;
   turns++;
  }
  turns+=repeats;
  spend+=repeats*boxPrice;
  ribbons+=repeats*3;
 }
 if(ribbons<0||v.owned.some(id=>exclusiveIds.has(id)&&!Object.hasOwn(log,id)))return null;
 if(Object.keys(log).some(id=>!opened.has(itemById(id).box||itemById(id).edition)))return null;
 return {spend,ribbons,turns,opened};
}
export function boxState(v,progress,region,ledger=boxLedger(v)){
 const exclusive=specials.get(region);
 if(!exclusive||!ledger)return null;
 const m=milestones(region,progress);
 // A saved theme can outlive a published map. Keep its receipts but never offer a draw.
 if(!m)return null;
 const pool=[...exclusive],pending=[];
 for(const item of pairs.get(region)){
  const picked=chosenPiece(v,item);
  if(!m[item.reward]||!picked){pending.push({item,ready:m[item.reward]});continue;}
  pool.push(itemById(picked===item.id?'m-'+item.id:item.id));
 }
 const missing=pool.filter(i=>!v.owned.includes(i.id));
 const free=!ledger.opened.has(region);
 const available=m.complete&&!!missing.length;
 const draw=!available?[]:free?exclusive.filter(i=>!v.owned.includes(i.id)):missing.length===1?missing:pool;
 const key=JSON.stringify([region,ledger.turns,free,draw.map(i=>i.id),missing.map(i=>i.id)]);
 return {region,pool,missing,pending,draw,free,key,unlocked:m.complete,ribbons:ledger.ribbons,
  total:pool.length+pending.length,have:pool.length-missing.length,
  canPick:available&&!free&&ledger.ribbons>=ribbonPrice};
}
// Return the live draw denominator, never a probability for a future pool.
// Ribbons from unopened regions are potential, not spendable, credit.
export function boxGoal(v,progress,itemId=v.collection?.wish){
 const item=itemById(regularId(itemId));
 if(!item||!progress?.records||(!item.box&&!item.reward)||v.owned.includes(item.id))return null;
 const region=item.box||item.edition,ledger=boxLedger(v);
 const state=boxState(v,progress,region,ledger);
 if(!state?.missing.some(i=>i.id===item.id))return null;
 const {free,unlocked,ribbons,canPick,draw}=state;
 const available=boxThemes.filter(id=>id!==region&&!ledger.opened.has(id));
 const ready=available.filter(id=>milestones(id,progress)?.complete);
 return {item,region,free,unlocked,ribbons,canPick,need:Math.max(0,ribbonPrice-ribbons),
  freeReady:ready.length,freeLeft:available.length,freeRegion:ready[0],nextRegion:available[0],
  chance:draw.some(i=>i.id===item.id)?draw.length:0};
}
export function openBox(v,progress,action,random=Math.random){
 const fail=reason=>({ok:false,reason,value:v});
 const state=boxState(v,progress,action?.region);
 if(!state?.draw.length)return fail('locked');
 // The caller must confirm the exact pool, price and wallet revision shown.
 if(state.key!==action.key)return fail('stale');
 const {free,draw,missing,canPick}=state;
 const picking=action.kind==='pick';
 if(!picking&&action.kind!==(free?'free':'points'))return fail('invalid');
 if(picking&&(!canPick||!missing.some(i=>i.id===action.id)))return fail('invalid');
 const cost=free||picking?0:boxPrice;
 if(v.welcome+v.earned-v.spent<cost)return fail('funds');
 const item=picking?itemById(action.id):draw[Math.floor(random()*draw.length)];
 if(!item)return fail('invalid');
 const id=item.id,duplicate=v.owned.includes(id);
 const entry=v.boxes?.[id]||{via:duplicate?'legacy':action.kind,repeats:0};
 const boxes={...v.boxes,[id]:{...entry,repeats:entry.repeats+Number(duplicate)}};
 const value={...v,spent:v.spent+cost,boxes,owned:duplicate?v.owned:[...v.owned,id]};
 // Freeze a legacy choice before adding the other side to the same wallet.
 if(item.reward)value.choices={...v.choices,[choiceKey(item)]:chosenPiece(v,item)};
 return {ok:true,value,item,duplicate,cost,delta:picking?-ribbonPrice:duplicate?3:1};
}
