import {guardDialog} from './dialog-back.mjs';
import {savedRound,rememberRound,clearRound,pauseRound} from './fair-session.mjs';
import {language} from './locale.mjs';
import {mountGoals} from './week.mjs';
import {readAvatar,saveFair} from './avatar-store.mjs';
import {currentFair,targets,passRewards,bossHP,roundKey,startRound,starAt,advance,bestMove} from './fair-core.mjs';
import {guardianPortrait} from './guardian.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {specialMarks} from './puzzle-specials.mjs';
import {pieces} from './puzzle-core.mjs';
import {createPuzzleDrag} from './puzzle-drag.mjs?v=4';

const t=(ko,en)=>language==='en'?en:ko;
const $=id=>document.getElementById(id);
const dialog=$('star-fair'),body=$('star-body'),status=$('star-status');
const seasons=[t('눈꽃 정원','Snow garden'),t('꽃비 산책','Petal walk'),t('산호 해변','Coral beach'),t('단풍 언덕','Maple hill')];
const bosses=[t('귤빛 파도','Citrus wave'),t('새싹 기둥','Sprout pillars'),t('별의 그물','Star net'),t('수정 고리','Crystal ring')];
const names={daily:t('오늘의 퍼즐','Daily puzzle'),boss:t('주간 보스','Weekly boss'),season:t('계절 스테이지','Season stages')};
const make=(tag,txt='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el;};
const button=(txt,fn,cls='')=>{const b=make('button',txt,cls);b.type='button';b.onclick=fn;return b;};
function art(svg){const el=make('span','','fair-art');el.innerHTML=svg;el.setAttribute('aria-hidden','true');return el;}
let version=0,locked=false,requestExit,stopWaiting;
const confirmExit=make('dialog');
confirmExit.id='fair-exit';
confirmExit.setAttribute('aria-labelledby','fair-exit-title');
confirmExit.setAttribute('aria-describedby','fair-exit-note');
document.body.append(confirmExit);
function release(){
 version++;
 requestExit=null;
 stopWaiting?.();
 if(confirmExit.open)confirmExit.close();
}
dialog.addEventListener('close',()=>{if(!dialog.open)release();});
function leave(exit){
 if(confirmExit.open){confirmExit.close();return;}
 if(requestExit)requestExit(exit);
 else exit();
}
$('star-close').onclick=()=>leave(()=>dialog.close());
dialog.addEventListener('cancel',event=>{
 if(!requestExit)return;
 event.preventDefault();
 leave(()=>dialog.close());
});
function confirmRoundExit(round,serial,exit){
 const {mode}=round,remaining=round.moves-round.path.length;
 const title=make('h2',mode==='boss'?t('이번 공격을 그만할까요?','Stop this attack?'):t('이번 판을 그만할까요?','Leave this round?'));
 title.id='fair-exit-title';
 const copy=make('p',mode==='boss'?
  t('지금 나가면 이번 공격의 피해가 누적되지 않아요.','If you leave now, this attack’s damage will not count.'):
  t('지금 나가면 이번 판의 진행 기록이 사라져요.','If you leave now, this round will be lost.'));
 copy.id='fair-exit-note';
 copy.setAttribute('role','status');
 if(window.runway)copy.textContent=mode==='boss'?
  t('이번 주에 이 기기에서 이어할 수 있어요. 피해는 완주하면 반영돼요.','Resume here this week. Finish the attack to count its damage.'):
  t('이벤트가 끝나기 전까지 이 기기에서 이어할 수 있어요.','Resume on this device before the event ends.');
 const resume=button(t('남은 '+remaining+'수 계속하기','Continue · '+remaining+' moves left'),()=>confirmExit.close(),'fair-resume');
 const quit=button(t('기록 없이 나가기','Leave without saving'),()=>{
  if(clearRound()===false){
   copy.textContent=t('기기 기록을 지울 수 없어요. 다시 시도해 주세요.','Could not discard the saved round. Try again.');
   return;
  }
  confirmExit.close();exit();
 },'fair-quit');
 confirmExit.replaceChildren(make('strong',names[mode]),title,copy,resume);
 if(window.runway){
  const pause=button(t('저장하고 나가기','Save & leave'),()=>{
   if(!pauseRound(round,serial,currentFair(readAvatar().value))){
    copy.textContent=t('기기 저장을 확인할 수 없어요. 이 판을 계속하거나 다시 시도하세요.','Could not verify the save. Continue playing or try again.');
    return;
   }
   confirmExit.close();exit();
  },'fair-pause');
  confirmExit.append(pause);
 }
 confirmExit.append(quit);
 confirmExit.showModal();
 resume.focus({preventScroll:true});
}
function page(title,back){
 release();body.classList.remove('fair-finished','fair-notice');body.replaceChildren();status.textContent='';$('star-title').textContent=title;
 if(back)body.append(button('‹ '+(window.runway?t('플레이','Play'):t('이벤트','Events')),()=>leave(()=>show('play')),'star-back'));
 dialog.scrollTop=0;
}
function saved(result){
 const credit=result.pay?'✦ +'+result.pay+' P':t('저장 완료','Saved');
 return credit+(result.dailyToken?t(' · 별 토큰 +1',' · +1 token'):'');
}
function historyButton(){
 return button(t('거래 내역 보기','View history'),()=>location.replace('#hub?tab=history'),'gold-btn');
}
function checkRecord(){
 page(t('이벤트 기록 확인','Event records'));
 body.classList.add('fair-notice');
 body.append(make('h3',t('서버 기록을 다시 불러왔어요','Server progress refreshed')),
  make('p',t('저장 상태가 바뀌었어요. 거래 내역에서 결과를 확인하세요.','Progress changed. Check the result in your history.')),historyButton());
}
function waitForRound(ticket,after){
 const retry=button(t('저장 다시 시도','Retry save'),()=>{
  window.runway.retryFair();
  update();
 },'gold-btn');
 retry.dataset.fairRetry='';
 body.append(retry);
 function update(){
  const next=window.runway.pendingFair();
  if(next?.key!==ticket.key)return;
  retry.disabled=next.busy;
  status.textContent=next.busy?t('결과 저장 중…','Saving…'):
   next.volatile?t('저장 전까지 이 창을 유지하세요.','Keep this window open until saved.'):
   t('연결되면 자동으로 저장해요.','Saving automatically when connected.');
 }
 function settled(event){
  if(event.detail.key!==ticket.key)return;
  stopWaiting();
  if(!dialog.open)return;
  retry.remove();
  const result=event.detail.result;
  if(!result.ok){checkRecord();return;}
  after(result);
  status.textContent=saved(result);
 }
 stopWaiting=()=>{
  window.removeEventListener('runway-reward',settled);
  window.removeEventListener('runway-pending',update);
  stopWaiting=null;
 };
 window.addEventListener('runway-reward',settled);
 window.addEventListener('runway-pending',update);
 update();
}
function pendingPage(ticket,mode){
 const prior=names[ticket.mode]||t('이벤트','Event');
 page(prior);
 body.classList.add('fair-notice');
 const title=make('h3',t('이전 판을 먼저 저장할게요','Saving your previous round'));
 const message=make('p',t('기록이 저장되면 다음 판을 시작할 수 있어요.','Wait until your result is saved before starting a new round.'));
 body.append(title,message);
 waitForRound(ticket,()=>{
  title.textContent=t('결과를 저장했어요','Result saved');
  message.remove();
  body.append(button(names[mode]+t(' 열기',' · Open'),()=>play(mode),'gold-btn'));
 });
}
async function commit(action,after,started){
 if(locked&&!started)return;
 locked=true;
 const id=version;
 try{
  const result=await (started||saveFair(action));
  if(id!==version||!dialog.open)return;
  if(result.reason==='waiting'){play(action.mode);return;}
  if(result.reason==='pending'&&action.type==='round'){
   const ticket=window.runway?.pendingFair();
   if(ticket?.mode===action.mode&&ticket.key==='reward:fair:'+action.serial)waitForRound(ticket,after);
   else checkRecord();
   return;
  }
  if(window.runway&&result.reason==='stale'&&action.type==='round'){checkRecord();return;}
  if(!result.ok){status.textContent=t('기록이 바뀌었거나 저장할 수 없어요. 다시 열어 주세요.','Save failed or progress changed. Reopen Events.');return;}
  after(result);
  if(result.pay||window.runway&&action.type==='round')status.textContent=saved(result);
 }finally{locked=false;}
}
export function show(tab){
 if(window.runway){
  if(['daily','boss','season'].includes(tab)){
   if(!dialog.open){
    const opener=document.activeElement;
    dialog.showModal();
    guardDialog(dialog,opener);
   }
   play(tab);
  }else{
   dialog.close();
   const route=tab==='pass'?'#hub?tab=rewards':'#play';
   if(location.hash!==route){
    if(history.state?.runwayDialog)location.replace(route);
    else location.hash=route;
   }
  }
  return;
 }
 if(!dialog.open)dialog.showModal();
 page(t('이벤트 및 보상','Events & rewards'));
 const tabs=make('div','','star-tabs');
 for(const [key,txt]of [['play',t('이벤트','Events')],['pass',t('주간 · 시즌 보상','Weekly & season')]]){
  const b=button(txt,()=>show(key));b.setAttribute('aria-pressed',tab===key);tabs.append(b);
 }
 body.append(tabs);
 const f=currentFair(readAvatar().value);
 if(tab==='pass')pass(f);else hub(f);
}
function hub(f){
 const entries=[
 ['daily',f.daily?t('오늘 최고 ','Best today ')+f.daily:t('전 세계 같은 판 · 첫 완주 +20 P','Same worldwide · First finish +20 P')],
 ['boss',bosses[f.week%4]+' · '+t('남은 체력 ','HP ')+(bossHP-f.damage)+' / '+bossHP],
 ['season',seasons[f.season%4]+' · '+f.stages+'/4 · '+t('첫 클리어 +25 P','+25 P per first clear')],
 ];
 for(const [i,[mode,copy]]of entries.entries()){
  const el=button('',()=>play(mode),'star-entry');
  el.dataset.mode=mode;el.disabled=mode==='boss'&&f.damage===bossHP;
  const group=make('span');group.append(make('b',names[mode]),make('small',copy));
  el.append(art([pieceArt(f.day%4),guardianPortrait(f.week%4),pieceArt((f.season+1)%4)][i]),group,make('b',el.disabled?'✓':'›'));
  body.append(el);
 }
 body.append( make('p',t('UTC 0시 갱신 · 주간 보스는 월요일에 바뀌어요. 이벤트는 완료한 판만 저장해요.','Resets at 00:00 UTC. Boss rotates on Monday. Only finished rounds are saved.')));
}
function pass(f){
 const weekly=make('div','','weekly');
 body.append(weekly);mountGoals(weekly);
 const seasonEnd=new Date(Date.UTC(Math.floor((f.season+1)/4),((f.season+1)%4)*3-1,1));
 body.append(make('h3',t('시즌 보상','Season rewards')+' · '+seasons[f.season%4]+' · ✦ '+f.xp),make('p',t('이벤트 성공 +3, 실패 +1 · 다음 시즌 ','Finish +3, loss +1 · Next season ')+seasonEnd.toISOString().slice(0,10)+' UTC'));
 for(const [i,n]of targets.entries()){
  const row=button('',()=>commit({type:'pass',step:i},()=>show('pass')),'star-step');
  row.append(make('b','✦ '+n),make('span','+'+passRewards[i]+' P'),
   make('b',i<f.pass?'✓':i===f.pass&&f.xp>=n?t('받기','Claim'):'—'));
  row.disabled=i!==f.pass||f.xp<n;
  body.append(row);
 }
}
function resetTime(f){
 // calendar() measures full weeks from Monday at UTC midnight.
 const date=new Date(((f.week+1)*7-3)*86400000);
 return date.toLocaleString(language==='en'?'en':'ko-KR',{month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'});
}
function victory(f){
 page(names.boss);
 body.classList.add('fair-notice');
 body.append(art(guardianPortrait(f.week%4)),make('h3',bosses[f.week%4]+t(' 격파 완료!',' defeated!')),
  make('p',t('누적 피해 ','Total damage ')+bossHP+' / '+bossHP+' · +80 P'),
  make('p',t('다음 보스 · ','Next boss · ')+resetTime(f)),
  historyButton());
}
function play(mode){
 const ticket=window.runway?.pendingFair();
 if(ticket){pendingPage(ticket,mode);return;}
 const f=currentFair(readAvatar().value),key=roundKey(mode,f),serial=f.serial;
 if(mode==='boss'&&f.damage>=bossHP){
  if(window.runway)victory(f);
  else show('play');
  return;
 }
 const draft=savedRound(f);
 if(draft&&draft.mode!==mode){
  // The server has a single serial across all event modes. Don't silently
  // invalidate a player's unfinished attack by starting a different mode.
  page(t('이어할 판이 있어요','Unfinished round'));
  body.classList.add('fair-notice');
  body.append(make('h3',names[draft.mode]+' · '+(draft.moves-draft.path.length)+t('수 남음',' moves left')),
   button(t('이어하기','Resume'),()=>play(draft.mode),'gold-btn'),
   button(t('기록을 포기하고 ','Discard and start ')+names[mode],()=>{clearRound();play(mode);},'fair-discard'));
  return;
 }
 page(names[mode],true);
 const token=version;
 let r=draft||startRound(mode,key),active=-1,busy=false,queuedExit;
 // A running animation has already accepted the move. Resolve it before
 // reporting remaining moves or allowing an exit on the last turn.
 requestExit=exit=>{
  if(busy){queuedExit=exit;return;}
  if(r.status!=='playing'||!r.path.length){exit();return;}
  confirmRoundExit(r,serial,exit);
 };
 const board=make('div','','festival-board'),bar=make('div','','fair-count'),text=make('p','','fair-rule'),alert=make('div','','fair-alert');
 const hint=button(t('다음 수 힌트','Hint'),()=>{
  const pair=bestMove(r);
  if(!pair)return;
  active=-1;draw();for(const i of pair)board.children[i].classList.add('suggest');
 },'gold-btn');
 board.dataset.cols=6;
 const hero=make('div','','fair-lead');
 hero.append(art(mode==='boss'?guardianPortrait(r.theme):pieceArt(mode==='daily'?f.day%4:(f.season+1)%4)),bar);
 const attacks=[t('가로 봉인','Row seal'),t('세로 봉인','Column seal'),t('대각선 봉인','Diagonal seal'),t('십자 봉인','Cross seal')];
 text.textContent={
  daily:window.runway?t('10수 도전 · 매일 한국 오전 9시 갱신','10 moves · Resets at 9 AM KST'):t('같은 시작판에서 10수로 최고 점수를 올리세요.','Score as much as you can in 10 moves.'),
  boss:bosses[r.theme]+' · '+t('한 수마다 피해 1, ★ 제거 +4, 연쇄 +1~4. 완주하면 피해가 누적돼요.','1 damage per move, +4 for ★, +1–4 for chains. Finish to save damage.'),
  season:seasons[r.theme]+' · '+t('이동하는 ★ 제거 +2, 특수 조각 발동 +1.','Hit moving ★ for +2. Trigger a special for +1.'),
 }[mode];
 body.append(hero,text,board,alert,hint);
 const drag=createPuzzleDrag(board,{canPlay:()=>!busy&&r.status==='playing',onTap:select,onSwap:move});
 function select(i){
  if(busy||token!==version)return;
  if(active>=0&&active!==i){move(active,i);return;}
  active=active===i?-1:i;
  draw();
  board.children[i].focus({preventScroll:true});
 }
 function draw(){
  drag.cancel();
  const score=mode==='boss'?t('체력 ','HP ')+Math.max(0,r.goal-r.progress):
   r.progress+(r.goal?' / '+r.goal:'');
  bar.replaceChildren(make('b',score),make('b',(r.moves-r.path.length)+t('수',' left')));
  board.replaceChildren();
  for(const [i,tile]of r.state.board.entries()){
   const lock=r.shield.includes(i),star=mode!=='daily'&&i===starAt(r);
   const el=button('',()=>select(i));
   el.dataset.puzzleIndex=i;el.dataset.color=tile.color;
   el.disabled=lock||r.status!=='playing';
   el.innerHTML=pieceArt(tile.color);
   if(tile.special)el.append(make('strong',specialMarks[tile.special]));
   if(star)el.append(make('i','★'));
   el.setAttribute('aria-label',pieces[tile.color].name+(star?' ★':'')+(lock?t(' 봉인',' Sealed'):'')+(tile.special?' '+specialMarks[tile.special]:''));
   el.classList.toggle('selected',active===i);el.classList.toggle('marked',r.marks.includes(i));el.classList.toggle('sealed',lock);
   board.append(el);
  }
  alert.textContent=r.marks.length?attacks[r.theme]+t(' 예고 · ★를 지우면 막아요!',' incoming · clear ★ to block!'):
   r.shield.length?t('잠긴 칸은 한 수 동안 바꿀 수 없어요.','Sealed tiles cannot swap for one move.'):
   mode==='daily'?'':t('★로 다음 봉인을 막아 보세요.','Clear ★ on a warning turn to block the seal.');
 }
 async function move(a,b){
  if(busy||token!==version)return;
  const step=advance(r,a,b);
  active=-1;
  if(!step){draw();alert.textContent=t('다른 조합을 찾아보세요.','Try another match.');return;}
  busy=true;
  hint.disabled=true;
  // Persist an accepted move before any animation. On the last move the
  // existing durable reward queue takes over from the local replay draft.
  const action={type:'round',mode,key,path:step.next.path,serial};
  let started,temporary=false;
  if(window.runway){
   if(step.next.status==='playing')temporary=rememberRound(step.next,serial)===false;
   else{
    started=saveFair(action);
    clearRound();
   }
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.classList.contains('gentle')){
   for(const frame of step.frames.slice(0,5)){
    if(token!==version)return;
    for(const i of frame.clear)board.children[i].animate?.([{scale:1},{scale:1.15,filter:'brightness(2)'},{scale:.45,opacity:.3}],{duration:165});
    alert.textContent=frame.combo+t('연쇄 · +',' chain · +')+frame.clear.length;
    await new Promise(done=>setTimeout(done,120));
   }
  }
  if(token!==version)return;
  r=step.next;draw();busy=false;hint.disabled=false;
  if(r.status==='playing'){
   if(temporary)alert.textContent=t('기기 저장 공간이 부족해요. 이 창을 유지하세요.','Cannot save progress. Keep this window open.');
   if(queuedExit){requestExit(queuedExit);queuedExit=null;}
   return;
  }
  requestExit=null;
  hint.remove();
  if(window.runway){
   board.remove();text.remove();
   body.classList.add('fair-finished');
   dialog.scrollTop=0;
   status.textContent=t('결과 저장 중…','Saving…');
  }
  const win=r.status==='won';
  alert.textContent=win?(mode==='boss'?t('이번 공격 · 피해 ','Damage dealt · ')+Math.min(r.progress,r.goal)+(r.progress>=r.goal?t(' · 격파!',' · Defeated!'):''):t('도전 완료!','Finished!')):t('아쉬워요 · ','So close · ')+(r.goal-r.progress)+t(' 부족',' short');
  if(mode==='daily'&&window.runway){
   const note=make('small',window.runway.rankNote||'');
   note.dataset.rankNote='';note.setAttribute('role','status');
   body.append(note);
  }
  await commit(action,()=>{
   if(window.runway){
    body.querySelector('.star-back')?.remove();
    const actions=make('div','','fair-actions');
    const list=button(t('플레이 목록','Play menu'),()=>show('play'),'gold-btn');
    if(mode==='boss'){
     const latest=currentFair(readAvatar().value),hp=bossHP-latest.damage;
     if(hp>0){
      list.className='fair-list';
      actions.append(button(t('다시 공격 · 체력 '+hp,'Attack again · '+hp+' HP'),()=>play('boss'),'gold-btn'));
     }else body.append(make('small',t('다음 보스 · ','Next boss · ')+resetTime(latest)));
    }
    actions.append(list);
    body.append(actions);
   }else body.append(button(t('이벤트로 돌아가기','Back to events'),()=>show('play'),'gold-btn'));
   window.dispatchEvent(new CustomEvent('star-finished',{detail:{mode,key,path:r.path,score:r.progress}}));
  },started);
 }
 draw();
}
