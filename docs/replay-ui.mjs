import {language} from './locale.mjs';
import {stageNumber} from './campaign.mjs';
import {guardDialog} from './dialog-back.mjs';
import {focusRetry,replayOptions,replayStatus,weekLabel,selectedRetry,replayHeadline,resultGap,receiptLabel} from './replay-goals.mjs';

const en=language==='en',t=(ko,english)=>en?english:ko;
const number=n=>n.toLocaleString(language);
const moves=n=>n+t('수',n===1?' move':' moves');
const byId=id=>document.getElementById(id);
function el(tag,text,parent){
 const n=document.createElement(tag);
 n.textContent=text;
 parent?.append(n);
 return n;
}
function targetText({metric,goal}){
 if(metric==='score')return number(goal)+t('점 이상','+ pts');
 if(metric==='moves')return t(goal+'수 이내','≤ '+moves(goal));
 if(metric==='stars')return '★ '+goal;
 return t('개인 연습','Practice');
}
function choose(trigger,id,best,onPick){
 const dialog=el('dialog','',document.body);
 dialog.id='replay-chooser';
 dialog.setAttribute('aria-labelledby','replay-heading');
 const heading=el('h2',t('스테이지 ','Stage ')+stageNumber(id)+t(' · 재도전 목표',' · Retry goal'),dialog);
 heading.id='replay-heading';
 const close=el('button','×',heading);
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const note=el('p',weekLabel(replayStatus(id))+t(' · 80 P는 첫 승만',' · 80 P on first clear only'),dialog);
 note.className='replay-week';
 const controls=el('div','',dialog);
 const current=selectedRetry(id,best)?.metric;
 for(const option of replayOptions(id,best)){
  const {metric}=option;
  const button=el('button','',controls);
  button.dataset.metric=metric;
  button.setAttribute('aria-pressed',String(metric===current));
  const caption=metric==='score'?t('최고점','Best score')+' · '+number(best.score):
   metric==='moves'?t('최소 이동 · ','Best · ')+moves(best.moves):t('목표 없이','No target');
  el('small',caption,button);
  el('b',targetText(option)+' ›',button);
  button.onclick=()=>{
   focusRetry(metric==='practice'?{id,practice:true}:{id,[metric]:best[metric]});
   dialog.close();
   onPick(option);
  };
 }
 el('p',t('연습해도 새 기록은 저장돼요. 별·점수·최소 이동 중 하나라도 경신하면 이 판은 주 1회 완주 미션에 반영돼요.',
 'Practice also saves records. Improving stars, score or moves counts once per stage each week.'),dialog);
 const leave=()=>dialog.close();
 window.addEventListener('hashchange',leave);
 dialog.addEventListener('close',()=>{
  window.removeEventListener('hashchange',leave);
  dialog.remove();
 },{once:true});
 dialog.showModal();
 guardDialog(dialog,trigger);
}

// Keep the grid, move count and touch areas at their existing positions.
// The player can start immediately or change the target from the title.
export function replayTitle(id,best){
 const title=byId('puzzle-title');
 if(!best||!title)return;
 const opener=el('button','');
 opener.id='replay-target';
 opener.setAttribute('aria-haspopup','dialog');
 title.replaceChildren(opener);
 const update=goal=>{
  opener.textContent=stageNumber(id)+' · '+(goal?targetText(goal):t('목표 선택','Set goal'))+' ▾';
  el('small',weekLabel(replayStatus(id)),opener);
 };
 update(selectedRetry(id,best));
 opener.onclick=()=>choose(opener,id,best,update);
}

let bestPosition;
export function clearReplay(){
 byId('replay-again')?.remove();
 const pocket=byId('replay-pocket');
 if(pocket)pocket.replaceWith(byId('round-payment'));
 if(bestPosition){
  const best=byId('puzzle-best');
  bestPosition.replaceWith(best);
  best.classList.remove('replay-comparison');
  bestPosition=null;
 }
}
export function replayResult(state,progress,prior,stars){
 const id=state.level,record=progress.records[id],won=state.status==='won';
 if(!record)return;
 const round={score:state.score,moves:state.turns.length,stars};
 const objective=resultGap(progress,id,prior,round);
 const score=byId('round-score');
 const headline=won?replayHeadline(prior,round,objective):'';
 if(headline)el('small',headline,score);
 if(prior){
  const best=byId('puzzle-best');
  bestPosition=document.createComment('original personal best');
  best.before(bestPosition);
  best.closest('.round-more').prepend(best);
  best.classList.add('replay-comparison');
  best.replaceChildren();
  const summary=(label,r)=>{
   const line=el('span','',best);
   el('b',label,line);
   el('span',number(r.score)+t('점',' pts'),line);
   el('span',moves(r.moves),line);
   el('span','★ '+r.stars,line);
  };
  summary(t('직전 최고','Previous'),prior);
  summary(t('이번 판','This run'),round);
  summary(t('현재 최고','Best'),record);
  const chosen=selectedRetry(id,prior);
  if(chosen){
   const gap=won&&objective?replayHeadline(null,round,objective):'';
   el('small',targetText(chosen)+(gap?' · '+gap:''),best);
  }
  if(!won){
   el('small',t('미완주 · 개인 기록은 그대로예요.','Not cleared · personal records unchanged.'),best);
   return;
  }
  const payment=byId('round-payment');
  const pocket=el('span','');
  pocket.id='replay-pocket';
  payment.before(pocket);pocket.append(payment);
  const notice=el('small',receiptLabel(state),pocket);
  notice.className='replay-status';
  notice.setAttribute('role','status');
  notice.round=state;
 }
 if(!won||!prior)return;
 byId('puzzle-title').textContent=t('스테이지 ','Stage ')+stageNumber(id);
 const retry=byId('puzzle-retry');
 const again=el('button',t('목표 선택','Set goal'));
 again.id='replay-again';again.type='button';
 again.setAttribute('aria-haspopup','dialog');
 again.onclick=()=>choose(again,id,record,()=>retry.click());
 retry.after(again);
}
