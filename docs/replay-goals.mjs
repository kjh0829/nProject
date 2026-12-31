import {regionalGoals} from './solo-goals.mjs';
import {calendar} from './fair-core.mjs';
import {memberNow} from './week-core.mjs';
import {language} from './locale.mjs';

const t=(ko,en)=>language==='en'?en:ko;
const focusKey=()=>'teum-personal-retry-v2:'+(globalThis.runway?.owner??'guest');
let fallback;
const today=()=>Math.floor(memberNow()/86400000);

// Results carry a revision-scoped copy of the member's actual receipts.
// Never infer credit from a local win or from a previous game week.
export function replayStatus(id,member=globalThis.runway,now=memberNow()){
 const week=member?.replayWeek;
 if(week?.week!==calendar(now).week||!Array.isArray(week.ids))return 'unknown';
 return week.ids.includes(id)?'credited':'ready';
}
export function weekLabel(status){
 if(status==='credited')return t('이번 주 반영 완료','Counted this week');
 if(status==='ready')return t('이번 주 첫 경신 시 완주 +1','First best this week · +1');
 return t('주간 반영 여부 확인 필요','Check weekly credit');
}

// The smallest ten-point threshold above the record, including legacy
// non-multiple scores. No assumption about the maximum for this board.
export const nextScore=score=>Math.floor(score/10)*10+10;
export function replayOptions(id,best){
 const list=[{id,metric:'score',goal:nextScore(best.score)}];
 if(best.moves>1)list.push({id,metric:'moves',goal:best.moves-1});
 list.push({id,metric:'practice'});
 return list;
}
export function focusRetry(goal){
 const {id,from,to,score,moves,practice,contract}=goal;
 const selected=from?{metric:'stars',goal:to}:practice?{metric:'practice'}:
  moves!==undefined?(moves>1?{metric:'moves',goal:moves-1}:{metric:'practice'}):
  score!==undefined?{metric:'score',goal:nextScore(score)}:null;
 const key=focusKey(),value=!contract&&selected?{...selected,id,day:today()}:null;
 try{
  if(!value)sessionStorage.removeItem(key);
  else sessionStorage.setItem(key,JSON.stringify(value));
  fallback=null;
 }catch{fallback={key,value};}
}
export function selectedRetry(id,best){
 if(!best)return;
 try{
  const key=focusKey();
  const selected=fallback?.key===key?fallback.value:JSON.parse(sessionStorage.getItem(key));
  if(selected?.id!==id||selected.day!==today())return;
  // A retry launched from the result keeps the chosen skill. Only the
  // corresponding saved record, never an unsuccessful try, moves its goal.
  if(selected.metric==='stars'&&selected.goal>best.stars&&selected.goal<=3)return selected;
  return replayOptions(id,best).find(g=>g.metric===selected.metric);
 }catch{}
}
function difference(metric,goal,current){
 return {metric,goal,gap:Math.max(0,metric==='moves'?current-goal:goal-current)};
}
export function regionalGap(progress,id,prior,round){
 const g=regionalGoals(progress).find(row=>row.id===id);
 if(!g||g.current===null)return;
 const {metric,goal,current}=g;
 if(prior&&(metric==='moves'?prior.moves<=goal:prior[metric]>=goal))return;
 return difference(metric,goal,round?.[metric]??current);
}
export function resultGap(progress,id,prior,round){
 const selected=selectedRetry(id,prior);
 if(selected?.metric==='practice')return;
 if(selected){
  const {metric,goal}=selected;
  return difference(metric,goal,(round??progress.records[id])[metric]);
 }
 return regionalGap(progress,id,prior,round);
}

// A score goal must never hide a move or star improvement. Each record is
// independently merged, so no prior "single run" is reconstructed here.
export function replayHeadline(prior,round,objective){
 if(prior){
  const stars=round.stars-prior.stars,cut=prior.moves-round.moves,gain=round.score-prior.score;
  if(stars>0)return t('지역 별 +','Region stars +')+stars;
  if(cut>0)return t(cut+'수 단축 · '+prior.moves+' → '+round.moves+'수',
   '−'+cut+(cut===1?' move':' moves')+' · '+prior.moves+' → '+round.moves);
  if(gain>0)return t('최고점 +','Best +')+gain.toLocaleString(language);
 }
 if(objective){
  const {metric,gap}=objective;
  if(!gap)return t('목표 달성!','Goal reached!');
  if(metric==='score')return t('목표까지 '+gap.toLocaleString('ko')+'점',gap.toLocaleString('en')+' pts to go');
  if(metric==='moves')return t(gap+'수 더 단축','Cut '+gap+(gap===1?' move':' moves'));
  return t('목표까지 ★','Need ★')+gap;
 }
 return prior?t('내 최고 기록 유지','Personal bests kept'):'';
}

// Network and animation can finish in either order. Never overwrite the
// next result with a notice for an older round.
const receipts=new WeakMap();
export function replayReceipt(display,state,result){
 if(!state||!result)return;
 receipts.set(state,result);
 const status=display.closest('#puzzle-result')?.querySelector('.replay-status');
 if(status?.round===state)status.textContent=receiptLabel(state);
}
export function receiptLabel(state){
 const result=receipts.get(state);
 if(!result||result.reason==='pending')return t('기록 확인 중','Checking records');
 if(!result.ok)return weekLabel('unknown');
 if(result.replayCredit)return t('이번 주 반영 완료','Counted this week');
 return weekLabel(replayStatus(state.level,result,result.serverTime));
}
