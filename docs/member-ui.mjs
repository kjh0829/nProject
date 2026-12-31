import {firstGiftAvailable} from './debut.mjs';
import {guardDialog} from './dialog-back.mjs';
import {language} from './locale.mjs';
import {scenery} from './landscape.mjs';
import {currentFair,bossHP,targets} from './fair-core.mjs';
import {savedRound} from './fair-session.mjs';
import {stageEntry} from './stage-entry.mjs';
import {encoreLink} from './encore.mjs';
import {stageNumber,currentLevel,chapters,journeyLevels,order,nextJourneyLevel} from './campaign.mjs';
import {readJourney} from './journey-saves.mjs';
import {guardianPortrait} from './guardian.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {load,refresh,notice,retryReads} from './club.mjs';

const $=s=>document.querySelector(s),m=window.runway;
const en=language==='en';
const paths={
 medal:'M8 14 6 22l6-3 6 3-2-8M19 9a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 title:'M4 17 2 6l6 4 4-7 4 7 6-4-2 11H4Zm1 4h14',
 stats:'M4 20V10h4v10H4Zm6 0V4h4v16h-4Zm6 0v-7h4v7h-4Z',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3',
 backup:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 14 2 4 4 0 0 1-1 8m-6 3V11m-4 4 4-4 4 4',
 settings:'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Z',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0ZM9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1',
 home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
 play:'M8 6h8q4 0 5 6l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-6 5-6ZM6 12h4m-2-2v4m7-3h.1m2.9 2h.1',
 hanger:'M9 6a3 3 0 1 1 3 3v2l9 6q2 2-1 2H4q-3 0-1-2l9-6',
 cup:'M6 3h12v4q0 7-6 8-6-1-6-8ZM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-5 1h10',
 me:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM3 21q0-6 9-6t9 6Z',
 gift:'M3 9h18v4H3ZM5 13v8h14v-8m-7-4v12m0-12Q3 9 6 4q3-3 6 5 3-8 6-5 3 5-6 5Z',
 flag:'M5 21V3m0 1q4-3 8 0t7 0v10q-3 3-7 0t-8 0',
 dice:'M3 6q0-3 3-3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3ZM7 7h.3m9.5 0h.3m-5 5h.3M7 17h.3m9.5 0h.3',
 quest:'M7 5H4v16h16V5h-3M8 3h8v4H8Zm0 10 3 3 5-6',
 season:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z'
};
// Illustrate the two play cards that have no puzzle piece or guardian art.
const playArt={
 dice:'<g transform="rotate(-13 24 24)" stroke="#592445" stroke-width="2.5" stroke-linejoin="round"><path d="M5 12 29 6 43 16 41 37 18 44 5 33Z" fill="#f69b67"/><path d="M5 12 29 6 43 16 18 23Z" fill="#fff7d6"/><path d="M5 12 18 23V44L5 33Z" fill="#ffccc0"/><path d="M18 23 43 16 41 37 18 44Z" fill="#ffda7a"/><g fill="#702443" stroke="none"><ellipse cx="24" cy="14" rx="4" ry="2.7"/><circle cx="25" cy="28" r="3"/><circle cx="34" cy="34" r="3"/><circle cx="11" cy="28" r="2.8"/></g></g>',
 quest:'<g transform="rotate(9 24 24)" stroke="#483050" stroke-width="2.5" stroke-linejoin="round"><rect x="7" y="8" width="33" height="36" rx="6" fill="#4dd4c5"/><rect x="12" y="13" width="23" height="25" rx="3" fill="#fff9df"/><path d="M16 14V8h4a4 4 0 0 1 8 0h4v6Z" fill="#ffcf67"/><path d="m18 25 5 5 7-9" fill="none" stroke-width="4" stroke-linecap="round" stroke="#137977"/></g>'
};
const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
$('#home .home-target').inert=false;
$('#home .play-mode-grid').inert=false;
const quest=$('#quest-dialog');
quest.append($('.lobby-tasks'));
quest.querySelector('button').onclick=()=>quest.close();
// Preserve the real route behind the sheet. A direct link has no guaranteed parent.
const questPages=new Map([['#home?quests=1','#home'],['#play?quests=1','#play']]);
let questOrigin;
function showQuests(event){
 const parent=questPages.get(location.hash);
 if(parent){
  const from=event?.oldURL&&new URL(event.oldURL).hash;
  questOrigin={parent,linked:from===parent||(parent==='#home'&&from==='')};
  if(!quest.open)quest.showModal();
  return;
 }
 if(quest.open)quest.close();
 if(questOrigin&&questOrigin.parent===(location.hash||'#home')){
  $(questOrigin.parent==='#home'?'#rp-dock [href="#play"]':'#play [data-art=quest]').focus({preventScroll:true});
 }
 questOrigin=null;
}
// The rewards list has its own paging and scroll position. Keep it mounted behind the sheet.
$('#hub').addEventListener('click',event=>{
 const link=event.target.closest('a[href="#play?quests=1"]');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 quest.showModal();
 guardDialog(quest,link);
});
quest.onclose=()=>{
 if(quest.open||!questPages.has(location.hash))return;
 if(questOrigin?.linked)history.back();
 else location.replace(questPages.get(location.hash));
};
const tools=$('header .player-tools');
tools.insertAdjacentHTML('afterbegin','<a href="#read?profile=1" id="rp-level"></a>');
tools.insertAdjacentHTML('beforeend','<a href="#hub?tab=history&view=stars" id="rp-stars" aria-label="별 거래 내역"></a><a id="rp-gift" href="#hub?tab=rewards" aria-label="보상함">'+icon('gift')+'<em data-ready></em></a>');
$('#rp-gift').addEventListener('click',event=>{
 if(location.hash!=='#hub?tab=rewards'||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(!retryReads())refresh().catch(e=>notice(e.message));
});
const mine=document.createElement('div');
mine.id='rp-profile';
mine.innerHTML=`<div class="rp-tools">
 <button data-panel="0" aria-haspopup="dialog"><span>${en?'My records':'내 기록'}<small>${en?'Badges · Titles · Stats':'업적 · 칭호 · 통계'}</small></span></button>
 <a href="#hub?tab=history">거래 내역</a>
 <a href="#hub?tab=account">계정·보안</a><button data-backup>데이터 관리</button>
 <a href="#read">설정</a><a href="#read?help=1">도움말</a>
</div>${m.admin?'<a href="#hub?tab=manage">운영실</a>':''}`;
[...mine.querySelector('.rp-tools').children].forEach((tile,i)=>{
 tile.insertAdjacentHTML('afterbegin',icon(['medal','quest','lock','backup','settings','help'][i]));
});
m.rewardIcon=key=>icon(({day:'quest',week:'flag',season:'cup',set:'hanger',growth:'stats',mail:'gift'})[key]);
$('#player-profile').after(mine);
mine.querySelector('[data-backup]').onclick=()=>$('#backup-open').click();
const records=mine.querySelector('[data-panel]');
records.onclick=()=>{
 records.focus({preventScroll:true});
 $('.pass-tabs')?.firstElementChild?.click();
};
const options=$('.profile-options');
for(const [label,selectors] of [
 [en?'Sound, display & playtime':'소리·화면·플레이 시간','#profile-sound,#profile-music,#star-options,[data-tool-labels]'],
 [en?'Language & news':'언어와 소식','.locale-choice,[data-week="news"]']
]){
 const group=document.createElement('details');
 group.className='rp-preferences';
 const summary=document.createElement('summary');
 summary.textContent=label;group.append(summary);
 for(const control of options.querySelectorAll(selectors))group.append(control);
 $('#backup-open').before(group);
}
const timeOpen=document.createElement('button');
timeOpen.type='button';
timeOpen.id='rp-time-open';
timeOpen.textContent=en?'My playtime':'내 플레이 시간';
timeOpen.setAttribute('aria-haspopup','dialog');
timeOpen.onclick=async()=>{
 timeOpen.disabled=true;
 try{
  const {openSession}=await import('./play-session.mjs');
  if(timeOpen.isConnected&&timeOpen.offsetWidth)openSession(timeOpen);
 }catch{
  timeOpen.textContent=en?'Could not load · Retry':'열지 못했어요 · 다시 시도';
 }finally{timeOpen.disabled=false;}
};
options.querySelector('.rp-preferences').append(timeOpen);
// Only translate fixed shell labels, before any member data is rendered.
if(en){
 const labels=new Map(Object.entries({
  '지도':'Map','이벤트':'Events','8수씩 체력을 깎아요':'Deal damage in 8 moves','10수 안에 목표 달성':'Meet the goal in 10 moves',
  '홈':'Home','플레이':'Play','꾸미기':'Dress up','광장':'Plaza','마이':'Me','퀘스트':'Quests',
  '보상함':'Rewards','미션 · 선물':'Missions · Gifts','주간 보스':'Weekly boss','패션 대회':'Runway',
  '출품 · 투표':'Enter · Vote','스테이지':'Stages','자유 플레이':'Free play','20수 · 40~80 P':'20 moves · 40–80 P',
  '오늘의 퍼즐':'Daily puzzle','계절 스테이지':'Season stages','오늘의 코디':'Daily look','컬러 챌린지':'Color challenge',
  '시즌 보상':'Season rewards','기간 미션 · 패스':'Missions · Pass','업적':'Badges','칭호':'Titles','통계':'Stats',
  '거래 내역':'History','계정·보안':'Account','데이터 관리':'Data','설정':'Settings','도움말':'Help','운영실':'Admin',
  '시간별 도전':'Hourly challenges','닫기':'Close','메인 메뉴':'Main menu','별 거래 내역':'Token history'
 }));
 for(const el of document.querySelectorAll('#play,#play *,#rp-dock,#rp-dock *,#rp-profile *,#quest-dialog,#quest-dialog .sheet-head *,#rp-stars,#rp-gift')){
  for(const child of el.childNodes)if(child.nodeType===3){
   const key=child.nodeValue.trim();
   if(labels.has(key))child.nodeValue=child.nodeValue.replace(key,labels.get(key));
  }
  const label=el.getAttribute('aria-label');
  if(labels.has(label))el.setAttribute('aria-label',labels.get(label));
 }
}
for(const el of document.querySelectorAll('[data-art]')){
 const key=el.dataset.art;
 const art=key==='boss'||key==='events'?guardianPortrait(currentFair(m.value).week%4):key==='day'?pieceArt(0):
  playArt[key]?'<svg class="game-charm" viewBox="0 0 48 48">'+playArt[key]+'</svg>':icon(key);
 el.insertAdjacentHTML('afterbegin','<span aria-hidden="true">'+art+'</span>');
}
for(const b of document.querySelectorAll('[data-fair]')){
 b.onclick=()=>m.openEvent(b.dataset.fair);
 const mark=document.createElement('i');
 mark.className='season-mark';
 b.append(mark);
}
function count(){
 const n=quest.querySelectorAll('[data-status=paid]').length;
 for(const el of document.querySelectorAll('[data-quest-count]'))el.textContent=n+(en?' / 3 done':' / 3 완료');
}
new MutationObserver(count).observe($('[data-quests]'),{childList:true});
function paintEvents(){
 const f=currentFair(m.value);
 const complete=f.pass>=targets.length;
 if(complete!==seasonHint.matches('a')){
  const next=document.createElement(complete?'a':'div');
  next.className='xp-hint';next.hidden=seasonHint.hidden;
  seasonHint.replaceWith(next);seasonHint=next;
 }
 if(complete){
  seasonHint.href='#play?style=1';
  seasonHint.textContent=en?'Season claimed · My goals ›':'시즌 보상 완료 · 내 목표 ›';
 }else{
  seasonHint.textContent=en?'Season XP · Win +3 XP · Loss +1 XP':'시즌 XP · 성공 +3 XP · 실패 +1 XP';
 }
 if($('#play').classList.contains('xp-only'))playHeading.textContent=complete?(en?'Season':'시즌'):(en?'Earn XP':'XP 얻기');
 const waiting=m.pendingFair?.(),draft=!waiting&&savedRound(f);
 $('#daily-note').textContent=f.daily?(en?'Best '+f.daily:'최고 '+f.daily+'점'):(en?'20 P · 1 token':'20 P · 토큰 1개');
 const active=waiting||draft;
 $('#event-note').textContent=active&&active.mode!=='daily'?
  (waiting?(en?'Save pending':'저장 대기'):(en?'Resume':'이어하기'))+' · '+(active.mode==='boss'?(en?'Boss':'보스'):(en?'Season':'계절')):
  (en?'Boss · Season':'보스 · 계절 도전');
 $('#season-note').textContent=f.stages+(en?' / 4 done':' / 4 완료');
 for(const el of document.querySelectorAll('[data-boss-note]'))el.textContent=f.damage===bossHP?(en?'Won · Reset info':'격파 · 다음 일정'):(en?'HP ':'체력 ')+(bossHP-f.damage)+' / '+bossHP;
 for(const b of document.querySelectorAll('[data-fair]')){
  const note=b.querySelector('small'),mode=b.dataset.fair;
  b.querySelector('.season-mark').textContent=complete?(en?'✓ Season':'✓ 시즌 완료'):(en?'Season XP':'시즌 XP');
  if(waiting)note.textContent=waiting.mode===mode?(en?'Saving · Check':'저장 대기 · 확인'):(en?'Pending save':'이전 판 저장 대기');
  else if(draft?.mode===mode){
   const left=draft.moves-draft.path.length;
   note.textContent=en?'Resume · '+left+' left':'이어하기 · '+left+'수';
  }
 }
}
window.addEventListener('runway-pending',paintEvents);
window.addEventListener('runway-fair-draft',paintEvents);
window.addEventListener('teum-local-day',paintEvents);
function paint(){
 paintEvents();
 const gift=$('#deferred-look');
 gift.hidden=m.value.welcomeLook!==false||!firstGiftAvailable(m.value);
 gift.textContent=gift.hidden?'':en?'First look ›':'첫 코디 받기 ›';
 $('#rp-level').textContent='Lv. '+(m.summary?.level||1);
 if(document.body.dataset.view==='play'){
  const progress=readJourney().value,encore=encoreLink(progress,m.value,m.records);
  const id=encore?.id||currentLevel(progress),entry=stageEntry(progress,id);
  const chapter=chapters[journeyLevels[id-1].chapter],scene=$('#play-landscape');
  $('#play-region').textContent=chapter.name+' · '+stageNumber(id)+' / '+order.length;
  $('#play-stage').textContent=encore&&entry.remaining===null?encore.note:
   entry.remaining!==null?(en?'Resume · '+entry.remaining+' left ›':'이어하기 · '+entry.remaining+'수 ›'):
   (en?'Stage '+stageNumber(id)+' ›':'스테이지 '+stageNumber(id)+' 시작 ›');
  $('#play-continue').href=encore?.href||entry.href;
  if(scene.dataset.chapter!==chapter.id){
   scene.dataset.chapter=chapter.id;
   scene.innerHTML=scenery(chapter.id,'play-scene');
  }
 }
 count();
}
// Reuse the live event buttons so pending saves and interrupted rounds
// retain the same protection as they do in the full Play menu.
const playHeading=$('#play h1');
const playAction=$('#play .rp-heading a');
let seasonHint=document.createElement('div');
seasonHint.className='xp-hint';
$('#play .rp-heading').after(seasonHint);
const styleLink=document.createElement('a'),stylePanel=document.createElement('div');
stylePanel.id='style-goals';stylePanel.hidden=true;
styleLink.className='style-link';styleLink.href='#play?style=1';
styleLink.textContent=en?'My goals':'내 목표';
playAction.after(styleLink);
$('#play').append(stylePanel);
let styleRequest;
function soloRoute(){
 const mode=new URLSearchParams(location.hash.split('?')[1]).get('style');
 const active=location.hash.startsWith('#play?')&&['1','regions'].includes(mode);
 styleRequest?.abort();
 $('#play').classList.toggle('style-open',active);
 stylePanel.hidden=!active;
 if(!active)return;
 playHeading.textContent=en?'My goals':'내 목표';
 playAction.hidden=false;
 stylePanel.textContent=en?'Loading…':'불러오는 중…';
 styleRequest=new AbortController();
 const {signal}=styleRequest;
 import('./solo-week.mjs').then(({showStyle})=>{
  if(!signal.aborted)return showStyle(stylePanel,mode,signal);
 }).catch(()=>{
  if(!signal.aborted)stylePanel.textContent=en?'Reopen My goals to retry.':'내 목표를 다시 열어 주세요.';
 });
}
function refreshSolo(){
 if(!stylePanel.hidden)soloRoute();
}
window.addEventListener('runway-reward',refreshSolo);
window.addEventListener('teum-local-day',refreshSolo);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSolo();});
function route(event){
 const view=document.body.dataset.view,tab=new URLSearchParams(location.hash.split('?')[1]).get('tab');
 const xp=location.hash==='#play?xp=1',events=location.hash==='#play?events=1';
 $('#play').classList.toggle('xp-only',xp);
 $('#play').classList.toggle('events-only',events);
 playHeading.textContent=events?(en?'Events':'이벤트'):xp?(en?'Earn XP':'XP 얻기'):(en?'Play':'플레이');
 playAction.hidden=!xp&&!events;
 playAction.textContent=en?'All games':'전체 게임';
 seasonHint.hidden=!xp&&!events;
 soloRoute();
 // Keep the next stage one tap away while trying a result reward.
 const play=$('#rp-dock').children[1],progress=readJourney().value;
 const source=Number(new URLSearchParams(location.hash.split('?')[1]).get('fromStage'));
 const next=view==='avatar'&&progress.records[source]&&nextJourneyLevel(source);
 play.href=next?stageEntry(progress,next).href:'#play';
 play.lastChild.textContent=next?(en?'Next ':'다음 ')+stageNumber(next):(en?'Play':'플레이');
 const active={home:0,play:1,journey:1,challenge:1,avatar:2,hub:tab==='social'?3:tab==='rewards'?0:4,read:4}[view];
 [...$('#rp-dock').children].forEach((link,i)=>{
  if(i===active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 });
 mine.hidden=location.hash!=='#read?profile=1';
 $('#read').classList.toggle('rp-my',!mine.hidden);
 const help=location.hash==='#read?help=1';
 $('#read').classList.toggle('rp-help',help);
 if(view==='read')$('#profile-help').open=help;
 showQuests(event);
 if(location.hash==='#read?transfer=1'){
  const transfer=$('.profile-options .online');
  if(transfer){transfer.open=true;transfer.querySelector('summary').focus();}
 }
 paint();
 load().catch(e=>notice(e.message));
}
let timer;
function later(event){
 if(event?.detail?.club)return;
 paint();
 clearTimeout(timer);timer=setTimeout(()=>refresh().catch(()=>{}),200);
}
window.addEventListener('runway-debut-deferred',paint);
window.addEventListener('runway-debut-claimed',({detail})=>{
 const show=()=>notice(en?detail.name+' · Added to your closet':detail.name+' 코디와 헤어를 받았어요.',{gift:detail.name});
 if(location.hash.startsWith('#hub?tab=rewards'))load(true).then(show).catch(show);
 else show();
});
window.addEventListener('hashchange',route);
window.addEventListener('teum-avatar-changed',later);
window.addEventListener('teum-profile-changed',later);
window.addEventListener('teum-local-day',later);
window.addEventListener('runway-profile',paint);
window.addEventListener('online',()=>{if(!retryReads())later();});
window.addEventListener('rank-confirmed',()=>{if(location.hash.includes('view=ranks'))load(true);else later();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)later();});
route();
