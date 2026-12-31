import {dressSample} from './atelier.mjs';
import {outfitLink} from './runway-progress.mjs';
import {freePlayLink} from './earn.mjs';
import {stageEntry} from './stage-entry.mjs';
import {encoreLink} from './encore.mjs';
import {rememberReplay} from './solo-goals.mjs';
import {dailyStatus,stageEstimate} from './playtime.mjs';
import {msg,language} from './locale.mjs';
import {readScore,SCORE_KEY} from './score-saves.mjs';
import {journeyCatalog,stageNumber} from './campaign.mjs';
import {journeyMapState} from './journey-catalog.mjs';
import {readJourney,JOURNEY_KEY} from './journey-saves.mjs';
import {readAvatar,AVATAR_KEY} from './avatar-store.mjs';

// Navigation summaries only read validated saves. No initialization or migration.
function refresh(event){
 const journey=readJourney(),avatar=readAvatar(),progress=journey.value;
 if(window.runway&&event?.type==='teum-journey-saved'&&location.hash.startsWith('#challenge?')){
  const active=Number(new URLSearchParams(location.hash.split('?')[1]).get('journey'));
  if(active)rememberReplay(progress,active);
  // Recompute the hidden lobby on navigation, not on every move.
  if(document.body.dataset.view==='challenge')return;
 }
 const map=journeyMapState(journeyCatalog,progress),id=map.current;
 const prize=document.getElementById('home-prize');
 const encore=window.runway&&journey.writable&&avatar.writable&&encoreLink(progress,avatar.value,runway.records);
 if(journey.writable)outfitLink(prize,progress,id,avatar.value,encore?.offer);else prize.hidden=true;
 prize.onclick=encore?.look?async e=>{
  e.preventDefault();
  const href=prize.href,at=location.href;
  try{
   const {showOutfitGoal}=await import('./outfit-goal.mjs');
   if(at===location.href&&!prize.hidden)showOutfitGoal(encore.look,prize);
  }catch(error){console.error(error);if(at===location.href)location.assign(href);}
 }:null;
 if(encore?.look)prize.setAttribute('aria-haspopup','dialog');
 else prize.removeAttribute('aria-haspopup');
 if(!prize.hidden&&!prize.closest('[hidden]'))dressSample(prize,avatar.value);
 const stars=Object.values(progress.records).reduce((sum,r)=>sum+r.stars,0);
 const entry=stageEntry(progress,id);
 if(window.runway){
  let badge=document.getElementById('rp-today');
  if(!badge){
   badge=document.createElement('span');
   badge.id='rp-today';
   document.querySelector('#home .catwalk').append(badge);
  }
  badge.textContent=dailyStatus(avatar.value);badge.hidden=!badge.textContent;
 }
 const stage=document.querySelector('[data-menu-journey-action]');
 stage.href=entry.href;
 stage.querySelector('[data-menu-journey-label]').textContent=msg('스테이지 {0}',stageNumber(id));
 const action=stage.querySelector('[data-menu-journey-summary]');
 action.textContent=entry.label;
 action.classList.toggle('visually-muted',entry.label===msg('시작하기'));
 const score=readScore(),run=score.value.run?.state;
 const playing=run?.status==='playing'&&run.turns.length>0,finished=run?.status==='won';
 const summary=playing&&window.runway?
  (language==='en'?'Resume · '+run.moves+' left':'이어하기 · '+run.moves+'수'):
  (playing?msg('{0}수 남음',run.moves):msg('{0}수',20))+' · +40~80 P';
 for(const a of document.querySelectorAll('[data-menu-score-action]')){
  a.href=freePlayLink(run);
  a.querySelector('[data-menu-score-summary]').textContent=summary;
 }
 const scoreAction=document.querySelector('[data-menu-score-label]');
 scoreAction.textContent=playing?msg('이어하기'):finished?msg('새 판 시작'):msg('실패 없이 20수');
 scoreAction.classList.toggle('visually-muted',!playing&&!finished);
 const rewarded=Object.hasOwn(avatar.value.claims,'journey:'+id);
 const reward = document.querySelector('[data-menu-reward]');
 if (!avatar.writable || !journey.writable) {
  reward.textContent = msg('꾸미기 포인트');
 } else if (rewarded) {
  reward.textContent=msg('별 {0}개',stars);
 } else {
  reward.textContent=msg('첫 클리어 +80 P');
  if(window.runway)reward.textContent=stageEstimate(id)+(language==='en'?' · +80 P':' · 첫 승 +80 P');
 }
 if(entry.remaining!==null)reward.textContent=window.runway?
  (language==='en'?entry.remaining+' left':'남은 '+entry.remaining+'수')+' · '+stageEstimate(id,entry.remaining):msg('{0}수 남음',entry.remaining);
 if(window.runway){
  if(entry.remaining!==null)stage.setAttribute('aria-description',language==='en'?'Resume on this device':'이 기기에서 계속');
  else stage.removeAttribute('aria-description');
 }
 if(encore){
  stage.href=encore.href;
  stage.querySelector('[data-menu-journey-label]').textContent=encore.label;
  action.textContent=language==='en'?'Explore':'둘러보기';
  if(encore.remaining!=null){
   stage.setAttribute('aria-description',language==='en'?'Resume on this device':'이 기기에서 계속');
   action.textContent=msg('이어하기');
  }
  reward.textContent=encore.note;
 }
 if(location.hash==='#read?help=1')document.getElementById('profile-help').open=true;
 const sound=document.getElementById('puzzle-sound'),toggle=document.getElementById('profile-sound');
 if(sound){
  toggle.disabled=sound.disabled;
  toggle.textContent=sound.textContent;
  toggle.setAttribute('aria-pressed',sound.getAttribute('aria-pressed'));
 }
}
document.getElementById('profile-sound').addEventListener('click',()=>{document.getElementById('puzzle-sound').click();refresh();});
window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target)refresh();});
window.addEventListener('teum-sound-setting',()=>queueMicrotask(refresh));
window.addEventListener('teum-journey-saved',refresh);
window.addEventListener('teum-local-day',refresh);
window.addEventListener('hashchange',refresh);
window.addEventListener('teum-avatar-changed',refresh);
window.addEventListener('runway-profile',()=>{if(document.body.dataset.view==='home')refresh();});
window.addEventListener('teum-run-saved',refresh);
window.addEventListener('storage',e=>{if(e.key===null||e.key===JOURNEY_KEY||e.key===AVATAR_KEY||e.key===SCORE_KEY||e.key==="teum-puzzle-sound")refresh();});
refresh();
