import {dressSample} from './atelier.mjs';
import {outfitLink,freeTrack} from './runway-progress.mjs';
import {freePlayLink} from './earn.mjs';
import {stageEntry} from './stage-entry.mjs';
import {msg, formatLocale} from './locale.mjs';
import {readScore,SCORE_KEY} from './score-saves.mjs';
import {journeyCatalog,stageNumber} from './campaign.mjs';
import {journeyMapState} from './journey-catalog.mjs';
import {readJourney,JOURNEY_KEY} from './journey-saves.mjs';
import {readAvatar,AVATAR_KEY} from './avatar-store.mjs';
import {avatarBalance} from './avatar-core.mjs';

// Navigation summaries only read validated saves. No initialization or migration.
function refresh(){
 const journey=readJourney(),avatar=readAvatar(),progress=journey.value;
 const map=journeyMapState(journeyCatalog,progress),id=map.current;
 const prize=document.getElementById('home-prize');
 if(journey.writable)outfitLink(prize,progress,id);else prize.hidden=true;
 if(!prize.hidden&&!prize.closest('[hidden]'))dressSample(prize,avatar.value);
 const completed=Object.keys(progress.records).length;
 const stars=Object.values(progress.records).reduce((sum,r)=>sum+r.stars,0);
 const entry=stageEntry(progress,id);
 const stage=document.querySelector('[data-menu-journey-action]');
 stage.href=entry.href;
 stage.querySelector('[data-menu-journey-label]').textContent=msg('스테이지 {0}',stageNumber(id));
 stage.querySelector('[data-menu-journey-summary]').textContent=entry.label+' →';
 for(const el of document.querySelectorAll('[data-menu-progress]'))el.textContent=journey.writable?msg("{0}개 클리어 · 별 {1}개 · 현재 스테이지 {2}", completed, stars, stageNumber(id)):msg('저장 기록을 확인해 주세요.');
 for(const el of document.querySelectorAll('[data-menu-outfit-summary]'))el.textContent=avatar.writable?msg("보유 의상 {0}개 · {1} P", avatar.value.owned.length, avatarBalance(avatar.value).toLocaleString(formatLocale)):msg('저장 기록을 확인해 주세요.');
 const score=readScore(),run=score.value.run?.state;
 const playing=run?.status==='playing'&&run.turns.length>0,finished=run?.status==='won';
 for(const a of document.querySelectorAll('[data-menu-score-action]'))a.href=freePlayLink(run);
 document.querySelector('[data-menu-score-label]').textContent=(playing?msg('이어하기'):finished?msg('새 판 시작'):msg('실패 없이 20수'))+' →';
 const rank=freeTrack(avatar.value);
 const summary=document.querySelector('[data-menu-score-summary]');
 summary.textContent=(playing?msg('{0}수 남음',run.moves)+' · ':rank.finishes?rank.name+' · ':'')+msg('매판 +40~80 P');
 document.querySelector('[data-menu-score-action]').dataset.tier=rank.tier;
 document.getElementById('profile-score').textContent=score.writable?msg('내 최고 {0}점',score.value.best.toLocaleString(formatLocale)):msg('저장 기록을 확인해 주세요.');
 const rewarded=Object.hasOwn(avatar.value.claims,'journey:'+id);
 const reward = document.querySelector('[data-menu-reward]');
 if (!avatar.writable || !journey.writable) {
  reward.textContent = msg('꾸미기 포인트');
 } else if (rewarded) {
  reward.textContent=msg('별 {0}개',stars);
 } else {
  reward.textContent=msg('첫 클리어 +80 P');
 }
 if(entry.remaining!==null)reward.textContent=msg('{0}수 남음',entry.remaining);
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
window.addEventListener('hashchange',refresh);
window.addEventListener('teum-avatar-changed',refresh);
window.addEventListener('teum-run-saved',refresh);
window.addEventListener('storage',e=>{if(e.key===null||e.key===JOURNEY_KEY||e.key===AVATAR_KEY||e.key===SCORE_KEY||e.key==="teum-puzzle-sound")refresh();});
refresh();
