import {guardDialog} from './dialog-back.mjs';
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
let version=0,locked=false,requestExit;
const confirmExit=make('dialog');
confirmExit.id='fair-exit';
confirmExit.setAttribute('aria-labelledby','fair-exit-title');
confirmExit.setAttribute('aria-describedby','fair-exit-note');
document.body.append(confirmExit);
function release(){
 version++;
 requestExit=null;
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
function confirmRoundExit(mode,remaining,exit){
 const title=make('h2',mode==='boss'?t('이번 공격을 그만할까요?','Stop this attack?'):t('이번 판을 그만할까요?','Leave this round?'));
 title.id='fair-exit-title';
 const copy=make('p',mode==='boss'?
  t('지금 나가면 이번 공격의 피해가 누적되지 않아요.','If you leave now, this attack’s damage will not count.'):
  t('지금 나가면 이번 판의 진행 기록이 사라져요.','If you leave now, this round will be lost.'));
 copy.id='fair-exit-note';
 const resume=button(t('남은 '+remaining+'수 계속하기','Continue · '+remaining+' moves left'),()=>confirmExit.close(),'fair-resume');
 const quit=button(t('기록 없이 나가기','Leave without saving'),()=>{confirmExit.close();exit();});
 confirmExit.replaceChildren(make('strong',names[mode]),title,copy,resume,quit);
 confirmExit.showModal();
 resume.focus({preventScroll:true});
}
function page(title,back){
 release();body.classList.remove('fair-finished');body.replaceChildren();status.textContent='';$('star-title').textContent=title;
 if(back)body.append(button('‹ '+t('이벤트','Events'),()=>leave(()=>show('play')),'star-back'));
 dialog.scrollTop=0;
}
async function commit(action,after){
 if(locked)return;
 locked=true;
 const id=version;
 try{
  const result=await saveFair(action);
  if(id!==version||!dialog.open)return;
  if(result.reason==='pending'&&action.type==='round'){
   status.textContent=t('연결이 복구되면 자동으로 저장해요.','Automatically retrying when connected.');
   const settled=event=>{
    if(event.detail.key!=='reward:fair:'+action.serial)return;
    window.removeEventListener('runway-reward',settled);
    if(id!==version||!dialog.open)return;
    const saved=event.detail.result;
    if(!saved.ok){status.textContent=t('이벤트 기록을 다시 확인해 주세요.','Check your event record.');return;}
    after(saved);
    status.textContent=saved.pay?'✦ +'+saved.pay+' P':t('저장 완료','Saved');
   };
   window.addEventListener('runway-reward',settled);
   return;
  }
  if(!result.ok){status.textContent=t('기록이 바뀌었거나 저장할 수 없어요. 다시 열어 주세요.','Save failed or progress changed. Reopen Events.');return;}
  after(result);
  if(result.pay)status.textContent='✦ +'+result.pay+' P';
  else if(window.runway&&action.type==='round')status.textContent=t('저장 완료','Saved');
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
function play(mode){
 const f=currentFair(readAvatar().value),key=roundKey(mode,f),serial=f.serial;
 if(mode==='boss'&&f.damage>=bossHP){show('play');return;}
 page(names[mode],true);
 const token=version;
 let r=startRound(mode,key),active=-1,busy=false,queuedExit;
 // A running animation has already accepted the move. Resolve it before
 // reporting remaining moves or allowing an exit on the last turn.
 requestExit=exit=>{
  if(busy){queuedExit=exit;return;}
  if(r.status!=='playing'||!r.path.length){exit();return;}
  confirmRoundExit(mode,r.moves-r.path.length,exit);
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
  daily:t('같은 시작판에서 10수로 최고 점수를 올리세요.','Score as much as you can in 10 moves.'),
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
   const note=make('small','');
   note.dataset.rankNote='';note.setAttribute('role','status');
   body.append(note);
  }
  await commit({type:'round',mode,key,path:r.path,serial},()=>{
   body.append(button(t('이벤트로 돌아가기','Back to events'),
    ()=>show('play'),'gold-btn'));
   window.dispatchEvent(new CustomEvent('star-finished',{detail:{mode,key,path:r.path,score:r.progress}}));
  });
 }
 draw();
}
