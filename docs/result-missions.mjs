import {freePlayRange,recalledBox,recalledPreview} from './earn.mjs';
import {collectionGoal} from './member-wish.mjs';
import {language,msg} from './locale.mjs';

const t=(ko,en)=>language==='en'?en:ko;
export const boxReturnLabel=({shortage})=>shortage?
 t('상자 · '+shortage+' P 부족 ›','Box · '+shortage+' P short ›'):t('상자로 ›','Box ›');
export const previewReturnLabel=({shortage})=>shortage>0?
 msg('코디로 돌아가기 · {0} P 부족',shortage):msg('입어 본 코디로 돌아가기 →');

// The original return path takes priority over a different pinned wish.
// Never price a random draw as if it guaranteed the target outfit.
function target(member,round){
 const box=round&&recalledBox();
 const preview=round&&!box&&recalledPreview(member.value);
 if(box||preview){
  const back=round.querySelector(box?'.round-box-return':'.return-look[href="#avatar?resume=1"]');
  if(back)back.textContent=box?boxReturnLabel(box):previewReturnLabel(preview);
  if(box&&!box.cost)return;
  return {need:(box||preview).shortage,caption:box?t('상자 1회','One draw'):t('입어 본 코디','Try-on'),draw:!!box};
 }
 const goal=collectionGoal(member.value,{records:member.records});
 if(goal?.kind==='shop'&&goal.need!==null)return {need:goal.need,caption:t('목표 의상','Outfit')};
}

// Use the existing header space. Each button belongs to one saved round.
// A late read may refresh the wallet but cannot update a different round.
export function resultMissions(before,refreshGoal){
 if(!before||!window.runway)return;
 const round=before.closest('#puzzle-result');
 const control=document.createElement('button');
 control.className='result-mission';
 control.type='button';
 control.hidden=true;
 control.setAttribute('aria-live','polite');
 before.before(control);
 let receipt;
 async function check(){
  control.disabled=true;
  control.textContent=t('잔액 확인 중…','Checking…');
  let quote;
  try{quote=await (await import('./club.mjs')).readyMissions();}catch{}
  if(!control.isConnected)return;
  control.hidden=false;
  if(!quote){
   control.textContent=t('보상 다시 확인','Check rewards');
   control.disabled=false;
   control.onclick=check;
   return;
  }
  refreshGoal?.();
  const goal=target(window.runway,round);
  const {points,count}=quote;
  if(!points&&!receipt&&!(goal?.need>0)){control.remove();return;}
  const amount=points+' P';
  control.textContent=points?t('미션 '+count+'개 · '+amount+' 받기','Claim '+amount+' · '+count+(count===1?' goal':' goals')):
   receipt?.points?t('미션 +'+receipt.points+' P 수령','Claimed +'+receipt.points+' P'):
   receipt?t('잔액 확인 완료','Balance refreshed'):goal.caption;
  if(goal&&(goal.need>0||!points)){
   const need=goal.need-points;
   const line=document.createElement('small');
   line.textContent=(points?t('수령 후 ','After · '):'')+(need>0?
    need+t('P 부족 · 자유 ','P short · free ')+freePlayRange(need):
    goal.draw?t('상자 1회 가능','One draw ready'):t('구매 가능','Ready to buy'));
   control.append(line);
  }
  control.disabled=!points;
  control.onclick=points?async()=>{
   control.disabled=true;
   control.textContent=t('수령 확인 중…','Checking claim…');
   // POST only on an explicit tap. After errors, read again before offering
   // any new claim. Never add a predicted award to the wallet locally.
   try{receipt=await quote.claim()||{};}catch{receipt={};}
   await check();
  }:null;
 }
 void check();
}
