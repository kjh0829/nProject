import {applyMove,legalMoves} from './puzzle-core.mjs';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;
let assist,losses={},button;
try{losses=JSON.parse(sessionStorage.getItem('star-practice')||'{}')||{};}catch{}
function keyOf(s){return s.mode==='journey'?'j'+s.level:s.mode==='quest'?s.seed:null;}
export function trackResult(s){
 const key=keyOf(s);
 if(!key||s.status==='playing')return;
 if(s.status==='lost')losses[key]=(Number(losses[key])||0)+1;
 else{delete losses[key];if(key===assist)assist=null;}
 try{sessionStorage.setItem('star-practice',JSON.stringify(losses));}catch{}
}
export function helping(s){return assist&&keyOf(s)===assist;}
export function firstRetry(s){
 return s.mode==='journey'&&losses[keyOf(s)]===1&&!helping(s);
}
export function stopHelping(s){if(helping(s))assist=null;}
export function offerHelp(s,config,retry){
 if(!button){
  button=document.createElement('button');button.className='star-help';
  document.getElementById('puzzle-result-objectives').after(button);
 }
 button.hidden=true;
 const again=document.getElementById('puzzle-retry');
 const actions=again.parentElement;
 if(actions.classList.contains('guided-retry')){
  again.textContent=again.dataset.usualLabel;
  actions.classList.remove('guided-retry');
  button.classList.remove('primary');
  document.getElementById('puzzle-result-objectives').after(button);
 }
 if(s.status!=='lost')actions.classList.remove('retry-actions');
 if(s.status!=='lost'||!keyOf(s))return;
 if(losses[keyOf(s)]<2||!losses[keyOf(s)])return;
 button.hidden=false;
 if(window.runway&&s.mode==='journey'){
  actions.classList.add('guided-retry');
  actions.prepend(button);
  again.dataset.usualLabel=again.textContent;
  again.textContent=t('혼자 도전','Solo retry');
  button.classList.add('primary');
  button.textContent=config.chapter>0?t('힌트로 재도전 · 최대 ★2','Retry with hints · max ★2'):t('힌트로 다시 도전','Retry with hints');
  button.onclick=()=>{assist=keyOf(s);retry();};
  return;
 }
 button.textContent=helping(s)?t('힌트 없이 재도전','Retry without hints'):(s.mode==='journey'&&config.chapter>0?t('매 수 힌트로 재도전 · 최대 ★2','Retry with hints · up to ★2'):t('매 수 힌트로 재도전','Retry with hints each turn'));
 button.onclick=()=>{assist=helping(s)?null:keyOf(s);retry();};
}

// Simulate only the final decision, without changing the board or its RNG.
const lastMoves=new WeakMap();
export function canRescue(previous){
 if(!previous||previous.status!=='playing'||previous.moves!==1)return false;
 if(!lastMoves.has(previous)){
  const possible=legalMoves(previous.board).some(pair=>applyMove(previous,...pair).state.status==='won');
  lastMoves.set(previous,possible);
 }
 return lastMoves.get(previous);
}
export function arrangeRetry(s,previous,config){
 const undo=document.getElementById('puzzle-result-undo');
 const retry=document.getElementById('puzzle-retry');
 const next=document.getElementById('puzzle-next');
 const possible=canRescue(previous);
 const actions=undo.parentElement;
 const guided=actions.classList.contains('guided-retry');
 for(const control of [undo,retry]){
  const primary=!guided&&(control===undo?possible:!possible);
  control.classList.toggle('primary',primary);
  control.classList.toggle('secondary',!primary);
 }
 undo.textContent=possible?(guided?t('마지막 수','Redo move'):t('마지막 수 다시 두기','Undo last move')):t('한 수 연습','Practice');
 actions.classList.add('retry-actions');
 if(s.mode==='journey'){
  next.textContent=t('지도','Map');
  const lesson=firstRetry(s)&&s.level===18&&s.missionCount<config.mission?.target?
    t('같은 색 5개를 한 줄로 이으면 무지개가 생겨요','Match 5 in a straight line to make a rainbow'):
   firstRetry(s)&&s.level===7?t('하트를 모으며 얼음도 함께 깨 보세요','Try clearing ice with a heart match'):'';
  const collected=s.collected>=config.target;
  const clearedBoss=config.phaseAt&&s.missionCount>=config.mission.target;
  document.getElementById('round-missing').textContent=lesson||
   (clearedBoss&&!collected?t('수호자 격파! 이제 목표 색을 모아 보세요','Guardian down! Collect the target color'):
   config.delivery?
   (s.cleared<config.ice.length?t('얼음을 모두 깨면 선물이 나타나요','Break all ice to reveal gifts'):
    s.missionCount<config.mission.target?t('선물 아래를 지워 ↓ 출구로 보내요','Clear below the gifts toward ↓'):t('목표 조각을 더 모아 보세요','Collect the remaining pieces')):
   config.phaseAt&&s.missionCount<config.mission.target?
    (s.missionCount<config.phaseAt?t('약점에서 매치하면 피해가 두 배예요','Match at weak spots for double damage'):t('상자를 깨고 새 약점을 노려요','Break boxes and hit the new weak spots')):
    !collected&&s.cleared>=config.ice.length&&(!config.mission||s.missionCount>=config.mission.target)?
     t('목표 색을 무지개와 바꾸면 한꺼번에 모아요','Swap a rainbow with the target color'):
    possible?t('마지막 한 수로 뒤집을 수 있어요','One move can still win!'):t('새 판에서 다시 도전해 보세요','Try again on a fresh board'));
 }
 if(guided){
  const advice=document.getElementById('round-missing');
  advice.textContent=config.chapter>0?t('매 수 바꿀 곳을 알려드려요. 이번 판은 최대 별 2개예요.','See a move each turn. This run is capped at 2 stars.'):
    t('매 수 바꿀 곳을 알려드려요. 첫 지역은 별 제한이 없어요.','See a move each turn. No star limit in this region.');
 }else if(!button.hidden){
  const summary=document.querySelector('.round-details summary');
  summary.textContent=helping(s)?t('일반 도전과 공략','Normal play & tips'):t('힌트로 재도전 · 공략','Retry with hints & tips');
 }
}
