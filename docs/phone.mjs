// The board and its event handlers stay mounted when switching between layouts.
import {guardDialog} from './dialog-back.mjs';
import {illustrateHelp} from './match-guide.mjs';
import {stageMapLink} from './stage-entry.mjs';
import {language,msg} from './locale.mjs';
const byId=id=>document.getElementById(id);
// A tap, trackpad or keyboard can change the primary pointer during a round.
// Choose the input layout on load, then listen only for viewport changes.
const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
const mobile=matchMedia(touch?'(max-width: 1024px)':'(display-mode: standalone) and (max-width: 1024px)');
const challenge=byId('challenge'), top=challenge.querySelector('.puzzle-top');
const stage=challenge.querySelector('.puzzle-stage');
const frame=document.createElement('div');
frame.className='board-frame';
const back=document.createElement('a');
back.className='play-back';
// Finishing a stage can change the destination without a route change.
back.addEventListener('click',()=>{
 const link=byId('puzzle-stages').querySelector('a[href^="#journey"]');
 if(link)back.href=link.getAttribute('href');
});
const settings=byId('puzzle-settings'), summary=settings.querySelector('summary');
const actions=settings.querySelector('.puzzle-setting-actions');
const context=challenge.querySelector('.puzzle-context');
const newRound=byId('puzzle-new-round');
// Keep replay distinct from starting a new random board.
newRound.textContent=language==='en'?'New board':'새 판';
byId('puzzle-restart').textContent=language==='en'?'Replay':'같은 판 다시';
byId('puzzle-restart').classList.add('panel-icon');
newRound.classList.add('panel-icon');
const menu=document.createElement('dialog');
menu.id='play-menu';
if(window.runway)menu.className='touch-menu';
menu.setAttribute('aria-labelledby','play-menu-title');
const heading=document.createElement('div');
heading.className='sheet-head';
const title=document.createElement('h2');
title.id='play-menu-title';
title.textContent=summary.textContent;
const close=document.createElement('button');
close.type='button';
close.textContent=msg('닫기');
heading.append(title,close);
illustrateHelp(byId('profile-help'));
const help=byId('profile-help').cloneNode(true);
help.id='play-help';
const profile=document.createElement('a');
profile.href='#read?profile=1';
profile.textContent=msg('내 프로필');
const full=document.createElement('button');
full.type='button';
full.className='panel-icon extra-art full-toggle';
profile.className='panel-icon profile-shortcut';
help.querySelector('summary').className='panel-icon extra-art help-shortcut';
full.hidden=!document.fullscreenEnabled||!challenge.requestFullscreen;
function exit(){
 if(document.fullscreenElement===challenge)document.exitFullscreen().catch(()=>{});
}
function fullLabel(){
 full.textContent=document.fullscreenElement===challenge
  ? (language==='en'?'Exit fullscreen':'전체화면 해제') : (language==='en'?'Fullscreen':'전체화면');
}
fullLabel();
document.addEventListener('fullscreenchange',fullLabel);
const notice=document.createElement('p');
notice.setAttribute('role','status');
full.onclick=async()=>{
 try{
  if(document.fullscreenElement===challenge)exit();
  else await challenge.requestFullscreen();
 }catch{
  notice.textContent=msg('이 브라우저에서는 전체화면을 열 수 없어 집중 모드를 유지해요.');
  return;
 }
 dismiss();
};
menu.append(heading,help,full,profile,notice);
challenge.append(menu);
function dismiss(){
 if(menu.open)menu.close();
 settings.open=false;
 help.open=false;
 notice.textContent='';
}
close.onclick=dismiss;
// A new free board can require confirmation. A cancelled choice keeps
// the settings sheet and its focus, including when Back closes the prompt.
newRound.addEventListener('teum-score-start',dismiss);
menu.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
menu.addEventListener('click',event=>{
 if(event.target.closest('#puzzle-restart,a'))dismiss();
});
// With a mouse the menu is a popover above the controls. Dismiss it on
// replay so the undo notice and the lower rows of the board stay reachable.
settings.addEventListener('click',event=>{
 if(!mobile.matches&&event.target.closest('#puzzle-restart,a'))dismiss();
});
document.addEventListener('pointerdown',event=>{
 if(!mobile.matches&&settings.open&&!settings.contains(event.target))dismiss();
});
settings.addEventListener('keydown',event=>{
 if(!mobile.matches&&settings.open&&event.key==='Escape'){
  dismiss();
  summary.focus({preventScroll:true});
 }
});
settings.addEventListener('toggle',()=>{
 if(!mobile.matches||!settings.open||challenge.hidden||menu.open)return;
 menu.showModal();
 if(window.runway)guardDialog(menu,summary);
 menu.scrollTop=0;
 close.focus({preventScroll:true});
});

// Move existing controls instead of duplicating their storage or gameplay logic.
const anchors=new Map();
function place(node,parent,before=null){
 if(!anchors.has(node)){
  const anchor=document.createComment('wide layout');
  node.before(anchor);
  anchors.set(node,anchor);
 }
 parent.insertBefore(node,before);
}
function route(){
 if(mobile.matches){
  dismiss();
  if(challenge.hidden)exit();
  const map=Number(new URLSearchParams(location.hash.split('?')[1]).get('journey'));
  back.href=map?stageMapLink(map):'#home';
  back.title=msg(map?'스테이지':'홈');
  back.textContent='‹ '+back.title;
  if(!byId('journey').hidden){
   byId('journey').querySelector('.map-info').scrollTop=0;
   centerNode();
  }
 }
}
function centerNode(){
 const map=byId('journey-map'), node=map.querySelector('.is-selected');
 if(!node||!map.clientHeight)return;
 const y=node.getBoundingClientRect().top-map.getBoundingClientRect().top;
 if(y<4||y+node.offsetHeight>map.clientHeight-4)map.scrollTop+=y+(node.offsetHeight-map.clientHeight)/2;
}
function layout(){
 if(challenge.classList.contains('is-game-focused'))challenge.querySelector('.focus-exit').click();
 dismiss();
 document.body.classList.toggle('phone',mobile.matches);
 if(mobile.matches){
  top.prepend(back);
  stage.before(frame);
  frame.append(stage);
  if(window.runway)place(byId('puzzle-score'),top);
  else place(settings,top);
  summary.setAttribute('aria-haspopup','dialog');
  place(actions,menu,help);
  place(newRound,actions);
  place(context,menu);
  if(window.runway)place(byId('puzzle-subtitle'),heading,close);
  else place(byId('puzzle-subtitle'),menu,actions);
  const shop=byId('avatar').querySelector('.avatar-shopping');
  // Keep part tabs next to the cards when the purchase drawer needs space.
  place(byId('avatar-slots'),shop,byId('avatar-items'));
  for(const node of [shop.querySelector('.edition-row'),byId('set-progress')]){
   place(node,shop,byId('avatar-status'));
  }
  if(!globalThis.runway)for(const node of document.querySelectorAll('#avatar .avatar-art-credit,#avatar>.avatar-earning,#avatar>.small'))place(node,shop);
 }else{
  exit();
  summary.removeAttribute('aria-haspopup');
  if(frame.isConnected)frame.replaceWith(stage);
  back.remove();
  for(const [node,anchor] of anchors)anchor.replaceWith(node);
  anchors.clear();
 }
 route();
}
mobile.addEventListener('change',layout);
window.addEventListener('hashchange',route);
window.addEventListener('resize',()=>{if(mobile.matches&&!byId('journey').hidden)centerNode();});
layout();
