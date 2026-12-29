import {currentFair,bossHP} from './fair-core.mjs';
import {stageNumber,currentLevel,order} from './campaign.mjs';
import {readJourney} from './journey-saves.mjs';
import {guardianPortrait} from './guardian.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {load,refresh,notice} from './club.mjs';

const $=s=>document.querySelector(s),m=window.runway;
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
const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
const shortcuts=document.createElement('div');
shortcuts.className='rp-shortcuts';
shortcuts.innerHTML=`
 <a href="#play?quests=1" data-art="quest"><b>퀘스트</b><small data-quest-count></small></a>
 <a href="#hub?tab=rewards" data-art="gift"><b>보상함 <em data-ready></em></b><small>미션 · 선물</small></a>
 <button data-art="boss" data-fair="boss"><b>주간 보스</b><small data-boss-note></small></button>
 <a href="#hub?tab=social" data-art="cup"><b>패션 대회</b><small>출품 · 투표</small></a>
 <a id="sale-link" href="#avatar?view=shop&sale=1"></a>`;
$('#home').append(shortcuts);
const quest=$('#quest-dialog');
quest.append($('.lobby-tasks'));
quest.querySelector('button').onclick=()=>quest.close();
quest.onclose=()=>{if(location.hash==='#play?quests=1')location.replace('#play');};
const tools=$('header .player-tools');
tools.insertAdjacentHTML('afterbegin','<a href="#read?profile=1" id="rp-level"></a>');
tools.insertAdjacentHTML('beforeend','<a href="#hub?tab=history&view=stars" id="rp-stars" aria-label="별 거래 내역"></a><a id="rp-gift" href="#hub?tab=rewards" aria-label="보상함">'+icon('gift')+'<em data-ready></em></a>');
const mine=document.createElement('div');
mine.id='rp-profile';
mine.innerHTML=`<div class="rp-tools">
 <button data-panel="0">업적</button><button data-panel="1">칭호</button>
 <button data-panel="2">통계</button><a href="#hub?tab=history">거래 내역</a>
 <a href="#hub?tab=account">계정·보안</a><button data-backup>데이터 관리</button>
 <a href="#read">설정</a><a href="#read?help=1">도움말</a>
</div>${m.admin?'<a href="#hub?tab=manage">운영실</a>':''}`;
[...mine.querySelector('.rp-tools').children].forEach((tile,i)=>{
 tile.insertAdjacentHTML('afterbegin',icon(['medal','title','stats','quest','lock','backup','settings','help'][i]));
});
m.rewardIcon=key=>icon(({day:'quest',week:'flag',season:'cup',set:'hanger',growth:'stats',mail:'gift'})[key]);
$('#player-profile').after(mine);
mine.querySelector('[data-backup]').onclick=()=>$('#backup-open').click();
for(const b of mine.querySelectorAll('[data-panel]'))b.onclick=()=>$('.pass-tabs')?.children[b.dataset.panel].click();
const options=$('.profile-options');
for(const [label,selectors] of [
 ['소리와 화면','#profile-sound,#profile-music,#star-options,[data-tool-labels]'],
 ['언어와 소식','.locale-choice,[data-week="news"]']
]){
 const group=document.createElement('details');
 group.className='rp-preferences';
 const summary=document.createElement('summary');
 summary.textContent=label;group.append(summary);
 for(const control of options.querySelectorAll(selectors))group.append(control);
 $('#backup-open').before(group);
}
for(const el of document.querySelectorAll('[data-art]')){
 const key=el.dataset.art;
 const art=key==='boss'?guardianPortrait(currentFair(m.value).week%4):key==='day'?pieceArt(0):icon(key);
 el.insertAdjacentHTML('afterbegin','<span aria-hidden="true">'+art+'</span>');
}
for(const b of document.querySelectorAll('[data-fair]'))b.onclick=()=>m.openEvent(b.dataset.fair);
function count(){
 const n=quest.querySelectorAll('[data-status=paid]').length;
 for(const el of document.querySelectorAll('[data-quest-count]'))el.textContent=n+' / 3 완료';
}
new MutationObserver(count).observe($('[data-quests]'),{childList:true});
function paint(){
 const f=currentFair(m.value);
 $('#daily-note').textContent=f.daily?'최고 '+f.daily+'점':'첫 완주 +20 P';
 $('#season-note').textContent=f.stages+' / 4 완료';
 for(const el of document.querySelectorAll('[data-boss-note]'))el.textContent=f.damage===bossHP?'격파 완료':'체력 '+(bossHP-f.damage)+' / '+bossHP;
 $('#play-stage').textContent=stageNumber(currentLevel(readJourney().value))+' / '+order.length+' · 지도';
 $('#rp-level').textContent='Lv. '+(m.summary?.level||1);
 $('#sale-link').textContent='이번 주 특가  ·  '+m.pricing.theme+'  20% 할인  ›';
 count();
}
function route(){
 const view=document.body.dataset.view,tab=new URLSearchParams(location.hash.split('?')[1]).get('tab');
 const active={home:0,play:1,journey:1,challenge:1,avatar:2,hub:tab==='social'?3:tab==='rewards'?0:4,read:4}[view];
 [...$('#rp-dock').children].forEach((link,i)=>{
  if(i===active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 });
 mine.hidden=location.hash!=='#read?profile=1';
 $('#read').classList.toggle('rp-my',!mine.hidden);
 const help=location.hash==='#read?help=1';
 $('#read').classList.toggle('rp-help',help);
 if(view==='read')$('#profile-help').open=help;
 if(location.hash==='#play?quests=1')quest.showModal();else quest.close();
 if(location.hash==='#avatar?daily=1'){
  const until=performance.now()+5000;
  const start=()=>{
   if(location.hash!=='#avatar?daily=1')return;
   const button=$('#runway-day');
   if(button&&!button.disabled)return button.click();
   if(performance.now()<until)requestAnimationFrame(start);
   else notice('오늘의 코디를 다시 열어 주세요.');
  };
  requestAnimationFrame(start);
 }
 paint();
 load().catch(e=>notice(e.message));
}
let timer;
function later(){
 paint();
 clearTimeout(timer);timer=setTimeout(()=>refresh().catch(()=>{}),200);
}
window.addEventListener('hashchange',route);
window.addEventListener('teum-avatar-changed',later);
window.addEventListener('teum-profile-changed',later);
window.addEventListener('runway-profile',paint);
window.addEventListener('online',later);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)later();});
route();
