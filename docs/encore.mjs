import {order,stageNumber,journeyLevels,chapters} from './campaign.mjs';
import {collectionGoal} from './member-wish.mjs';
import {routeOptions,tourLead,goalKey} from './solo-goals.mjs';
import {stageEntry} from './stage-entry.mjs';
import {memberNow} from './week-core.mjs';
import {language} from './locale.mjs';

const t=(ko,en)=>language==='en'?en:ko;
const historyKey='teum-solo-goal-days-v1';

export function dailyRoute(progress,wallet,confirmed){
 const day=Math.floor(memberNow()/86400000);
 let recent=[];
 try{
  const list=JSON.parse(localStorage.getItem(historyKey)||'[]');
  if(Array.isArray(list))recent=list.filter(g=>Number.isInteger(g?.day)&&g.day<=day&&day-g.day<=3).slice(-4);
 }catch{}
 const options=missing=>routeOptions(progress,wallet,day,missing,confirmed,recent);
 function remember(g){
  const next=recent.filter(old=>old.day!==day);
  next.push({day,id:g.id,key:goalKey(g)});
  try{localStorage.setItem(historyKey,JSON.stringify(next));}catch{}
 }
 return {day,options,remember,wish:collectionGoal(wallet,{records:confirmed,slots:progress.slots})};
}

export function encoreLink(progress,wallet,confirmed){
 if(!order.every(id=>progress.records[id]))return;
 const route=dailyRoute(progress,wallet,confirmed);
 const lead=tourLead(route.options(),route.wish);
 const home={href:'#play?style=regions',label:t('여행 완주','Tour cleared'),note:t('내 기록 도전 ›','My goals ›')};
 if(lead?.resume){
  const {id}=lead;
  return {...stageEntry(progress,id),id,label:t(stageNumber(id)+'번 계속','Resume '+stageNumber(id)),
   note:t('남은 '+progress.slots[id].state.moves+'수',progress.slots[id].state.moves+' left')};
 }
 if(lead?.wish)return {...home,note:t('찜한 의상 ›','My wish ›')};
 if(lead?.claim)return {...home,note:t('의상 고르기 ›','Choose look ›'),offer:{item:lead.claim,pending:true}};
 if(lead?.from){
  const stage=stageNumber(lead.id);
  return {...home,id:lead.id,note:t(stage+'번 · 의상 도전 ›','Stage '+stage+' · Look ›'),look:lead,
   offer:{item:lead.item,chapter:chapters[journeyLevels[lead.id-1].chapter],unit:'★',done:lead.stars,target:lead.target}};
 }
 return home;
}
