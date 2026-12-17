// The board and its event handlers stay mounted when switching between layouts.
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
const settings=byId('puzzle-settings'), summary=settings.querySelector('summary');
const actions=settings.querySelector('.puzzle-setting-actions');
const context=challenge.querySelector('.puzzle-context');
const newRound=byId('puzzle-new-round');
const buttonLabels=['puzzle-hint','puzzle-undo','puzzle-new-round'].map(id=>{
 const button=byId(id);
 return [button,button.textContent];
});
const menu=document.createElement('dialog');
menu.id='play-menu';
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
const help=byId('profile-help').cloneNode(true);
help.id='play-help';
const profile=document.createElement('a');
profile.href='#read?profile=1';
profile.textContent=msg('내 프로필');
const full=document.createElement('button');
full.type='button';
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
menu.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
menu.addEventListener('click',event=>{
 if(event.target.closest('#puzzle-restart,#puzzle-new-round,a'))dismiss();
});
settings.addEventListener('toggle',()=>{
 if(!mobile.matches||!settings.open||challenge.hidden||menu.open)return;
 menu.showModal();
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
  const map=new URLSearchParams(location.hash.split('?')[1]).has('journey');
  back.href=map?'#journey':'#home';
  back.textContent='‹ '+msg(map?'스테이지':'홈');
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
 for(const [button,text] of buttonLabels)button.textContent=mobile.matches?text.replace(/ [↗↶]$/u,''):text;
 if(mobile.matches){
  top.prepend(back);
  stage.before(frame);
  frame.append(stage);
  place(settings,top);
  summary.setAttribute('aria-haspopup','dialog');
  place(actions,menu,help);
  place(newRound,actions);
  place(context,menu);
  place(byId('puzzle-subtitle'),menu,actions);
  const shop=byId('avatar').querySelector('.avatar-shopping');
  for(const node of [byId('style-open'),shop.querySelector('.edition-row'),byId('set-progress')]){
   place(node,shop,byId('avatar-status'));
  }
  for(const node of document.querySelectorAll('#avatar .avatar-art-credit,#avatar>.avatar-earning,#avatar>.small'))place(node,shop);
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

// WebKit also exposes native gestures. Only listen on playing surfaces, never
// on the document, so the lobby, wardrobe and other festival pages can zoom.
function guardPlayGestures(surface,active=()=>true){
 const options={capture:true,passive:false};
 function block(event){
  if(event.cancelable&&active())event.preventDefault();
 }
 for(const name of ['gesturestart','gesturechange','dblclick']){
  surface.addEventListener(name,block,options);
 }
 function blockPinch(event){
  if(event.touches.length>1)block(event);
 }
 surface.addEventListener('touchstart',blockPinch,options);
 surface.addEventListener('touchmove',blockPinch,options);
}
for(const id of ['challenge','lab','play'])guardPlayGestures(byId(id));
const festival=byId('star-fair');
guardPlayGestures(festival,()=>festival.querySelector('.festival-board'));
