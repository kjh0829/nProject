import {tourLead} from './solo-goals.mjs';
import {dailyRoute} from './encore.mjs';
import {journeyIncome} from './earn.mjs';
import {stageNumber} from './campaign.mjs';
import {stageEntry} from './stage-entry.mjs';
import {stageEstimate} from './playtime.mjs';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;

// Use the wallet AFTER the daily reward. The link never spends points or
// claims an outfit. Local-only wins may advance the map, not unlock a gift.
export function afterDaily(wallet,progress,confirmed){
 const route=dailyRoute(progress,wallet,confirmed),options=route.options();
 const goal=tourLead(options,route.wish)||options.goals[0];
 const wish=goal?.resume?null:route.wish;
 const income=journeyIncome(wallet,progress,wish?.need||0);
 if(wish?.kind==='box'||wish?.need===0){
  return {href:wish.href,title:wish.kind==='box'?t('상자 목표 보기','View box goal'):t('목표 의상 보기','View outfit'),note:wish.label};
 }
 if(!wish&&goal?.claim)return {title:t('받을 의상 고르기','Choose a reward'),note:goal.claim.name,
  href:'#avatar?item='+goal.claim.id+'&choose=1'};
 const id=(!wish&&goal?.item)||goal?.resume?goal.id:income?.id;
 if(!id)return {title:t('내 목표 보기','My goals'),note:t('여행과 의상','Tour and outfits'),href:'#play?style=regions'};
 const {href,remaining}=stageEntry(progress,id);
 const title=(remaining!==null?t('이어하기 ','Resume '):t('스테이지 ','Stage '))+stageNumber(id)+' · '+stageEstimate(id,remaining);
 let note=goal?.item&&goal.id===id?goal.item.name:wallet.claims['journey:'+id]?
  t('하던 여행 이어가기','Continue tour'):t('첫 클리어 +80 P','First clear +80 P');
 if(wish?.need>0&&income?.id===id)
  note=income.covered?t('목표 의상까지 첫 승 '+income.wins+'회',income.wins+' first wins for outfit'):
   t('목표까지 '+wish.need+' P 더',wish.need+' P to goal');
 return {title,note,href,retry:goal?.from&&goal.id===id?goal:undefined};
}
