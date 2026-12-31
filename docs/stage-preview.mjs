import {arenaTip} from './arena.mjs';
import {msg,formatLocale,language} from './locale.mjs';
import {stageNumber,previousLevel,nextJourneyLevel,chapters} from './campaign.mjs';
import {boardPreview} from './journey-routes.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {pieces,configFor,createCampaignPuzzle} from './puzzle-core.mjs';
import {puzzleObjectives} from './puzzle-objectives.mjs';
import {decorateTile} from './tile-art.mjs';
import {grid} from './puzzle-grid.mjs';
import {weakPoints} from './puzzle-terrain.mjs';
import {readAvatar} from './avatar-store.mjs';
import {stageEntry} from './stage-entry.mjs';

function node(tag,className,text){
 const el=document.createElement(tag);
 el.className=className;
 if(text!==undefined)el.textContent=text;
 return el;
}
function button(className,label,text){
 const el=node('button',className,text);
 el.type='button';
 el.setAttribute('aria-label',label);
 return el;
}

// The preview is read-only. Never initialize a run, write a slot, or claim a prize.
function boardView(level,state){
 const {board,ice,missionCount:damage}=state;
 const {cols,rows}=grid(board.length);
 const weak=damage<level.mission?.target?weakPoints(level,state.turns.length,damage,state.arena):[];
 const view=node('div','stage-board');
 view.style.setProperty('--cols',cols);
 view.style.setProperty('--rows',rows);
 view.setAttribute('role','img');
 view.setAttribute('aria-label',msg('판 모양')+' '+cols+' × '+rows);
 board.forEach((tile,i)=>{
  const cell=node('span','stage-cell');
  if(ice[i])cell.classList.add('icy');
  decorateTile(cell,tile,i,level,ice,weak,damage);
  view.append(cell);
 });
 return view;
}

function targets(level,state,resume){
 const goals=node('div','stage-targets');
 const objectives=puzzleObjectives(state,level);
 const color=objectives.find(goal=>goal.id==='collection');
 const frost=objectives.find(goal=>goal.id==='ice');
 const mission=objectives.find(goal=>goal.id==='mission');
 const count=goal=>resume?goal.count+'/'+goal.total:goal.total;
 const piece=node('span','');
 piece.innerHTML=pieceArt(level.color);
 piece.append(msg('{0} {1}개',pieces[level.color].name,count(color)));
 goals.append(piece);
 if(frost)goals.append(node('span','',msg('얼음 {0}칸',count(frost))));
 goals.append(node('span','move-count',resume?msg('{0}수 남음',state.moves):msg('{0}수',state.moves)));
 if(mission){
  const label=level.mission.kind==='boss'?msg('수호자 체력 {0}',mission.remaining):
   level.mission.kind==='vine'?msg('남은 덩굴 {0}개',mission.remaining):msg('{0} {1}회',mission.label,count(mission));
  goals.append(node('span','mission-goal',label));
 }
 return goals;
}

export function createStagePreview(step){
 const panel=document.getElementById('journey-level-preview');
 const overview=node('div','journey-overview');
 const dialog=node('dialog','stage-zoom');
 dialog.setAttribute('aria-labelledby','stage-zoom-title');
 const close=button('zoom-close',msg('닫기'),'×');
 const title=node('h2','');
 title.id='stage-zoom-title';
 title.setAttribute('aria-live','polite');
 const head=node('div','zoom-heading');
 head.append(title,close);
 const content=node('div','zoom-content');
 const detail=node('div','zoom-detail');
 const visual=node('div','zoom-visual');
 content.append(visual,detail);
 let selected;
 function controls(){
  const row=node('div','stage-controls');
  const prev=button('stage-prev',msg('이전 스테이지'),'‹');
  const next=button('stage-next',msg('다음 스테이지'),'›');
  const action=node('div','stage-action');
  prev.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  row.append(prev,action,next);
  return {row,prev,next,action};
 }
 const dock=controls(),large=controls();
 panel.replaceChildren(overview,dock.row);
 dialog.append(head,content,large.row);
 document.getElementById('journey').append(dialog);
 close.onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
 });
 dialog.addEventListener('close',()=>{
  visual.replaceChildren();
  if(document.body.dataset.view==='journey')overview.querySelector('button')?.focus({preventScroll:true});
 });
 function arrows(e){
  if(e.metaKey||e.altKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  step(e.key==='ArrowLeft'?-1:1);
 }
 dialog.addEventListener('keydown',arrows);
 panel.addEventListener('keydown',arrows);
 let start=null;
 visual.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
 // Prevent a horizontal fling from consuming the next tap on the controls.
 visual.addEventListener('touchmove',e=>{
  if(!start||!e.cancelable)return;
  const point=e.touches[0];
  if(Math.abs(point.clientX-start.clientX)>Math.abs(point.clientY-start.clientY))e.preventDefault();
 },{passive:false});
 visual.addEventListener('touchcancel',()=>{start=null;});
 visual.addEventListener('touchend',e=>{
  if(!start)return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  start=null;
  if(Math.abs(dx)<=Math.max(44,Math.abs(dy)*1.5))return;
  if(e.cancelable)e.preventDefault();
  step(dx<0?1:-1);
 },{passive:false});

 function showBoard(){
  const {level,state,resume}=selected;
  const {cols,rows}=grid(state.board.length);
  title.textContent=msg('스테이지 {0}',stageNumber(level.id))+' · '+cols+' × '+rows;
  const caption=chapters[level.chapter].name+' · '+(resume?msg('이어할 판'):level.delivery?level.name:msg('시작 배치'));
  const tip=level.delivery&&state.cleared===level.ice.length?msg('선물 아래 조각을 없애 맨 아래로 배달하세요.'):
    level.phaseAt&&state.missionCount>=level.phaseAt?msg('2단계! 상자를 깨고 새 약점을 노리세요.'):level.subtitle;
  visual.replaceChildren(boardView(level,state));
  detail.replaceChildren(node('strong','zoom-caption',caption),targets(level,state,resume));
  if(level.delivery&&state.cleared<level.ice.length){
   detail.append(node('p','zoom-tip delivery-steps',language==='en'?'1. Break all ice → 2. Clear below the gifts':'① 얼음 모두 깨기 → ② 선물 아래 맞추기'));
  }else if(tip)detail.append(node('p','zoom-tip',tip));
  if(state.arena)detail.append(node('p','zoom-tip',arenaTip(level,state.turns.length)));
  if(level.chapter>0){
   const limit=Math.floor(level.moves/2);
   detail.append(node('p','zoom-tip',language==='en'?'★3 · Within '+limit+' moves, hint on one turn only':'★3 · '+limit+'수 이내, 힌트 한 수까지'));
  }
  content.scrollTop=0;
 }
 function open(){
  showBoard();
  dialog.showModal();
 }
 function update(id,progress,current){
  const run=progress.slots[id]?.state;
  const state=run?.status==='playing'?run:createCampaignPuzzle(id);
  const level=configFor(state),entry=stageEntry(progress,id);
  const resume=entry.remaining!==null,locked=stageNumber(id)>stageNumber(current);
  selected={level,state,resume};
  const info=node('div','journey-preview-info'),header=node('div','preview-heading');
  const name=node('h2','',msg('스테이지 {0}',stageNumber(id)));
  if(level.layout?.boss)name.append(node('span','boss-label',msg('보스전')));
  header.append(name);
  const record=progress.records[id],wallet=readAvatar();
  if(record)header.append(node('small','',msg('★ {0} / 3 · 내 최고 {1}점',record.stars,record.score.toLocaleString(formatLocale))));
  else if(!locked&&wallet.writable&&!wallet.value.claims['journey:'+id])header.append(node('small','',msg('첫 클리어 +80 P')));
  info.append(header,targets(level,state,resume));
  const miniature=boardPreview(level,state);
  miniature.onclick=open;
  miniature.append(node('span','zoom-label',msg('크게 보기')));
  const focused=overview.contains(document.activeElement);
  overview.replaceChildren(miniature,info);
  if(focused)miniature.focus({preventScroll:true});
  for(const bar of [dock,large]){
   bar.prev.disabled=!previousLevel(id);
   for(const [control,target,arrow] of [[bar.prev,previousLevel(id),'‹'],[bar.next,nextJourneyLevel(id),'›']]){
    control.textContent=arrow;
    if(target){
     const number=node('small','',String(stageNumber(target)));
     number.setAttribute('aria-hidden','true');
     if(control===bar.prev)control.append(number);
     else control.prepend(number);
    }
   }
   bar.next.disabled=!nextJourneyLevel(id);
   if(locked){
    bar.action.replaceChildren(node('p','journey-locked-note',msg('{0}번 스테이지를 통과하면 열려요.',stageNumber(previousLevel(id)))));
   }else{
    const play=node('a',bar===dock?'journey-play':'zoom-play',entry.label);
    play.href=entry.href;
    if(bar===dock)play.id='journey-continue';
    bar.action.replaceChildren(play);
   }
  }
  if(dialog.open)showBoard();
 }
 return {update,close:()=>{if(dialog.open)dialog.close();}};
}
