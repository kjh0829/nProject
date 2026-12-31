import {pieceArt} from './soft-graphics.mjs';
import {terrainTips} from './puzzle-terrain.mjs';
import {language,msg} from './locale.mjs';
import {pieces,applyMove,configFor} from './puzzle-core.mjs';
import {grid} from './puzzle-grid.mjs';

// A delivery column has no gaps or portals. Pick the parcel closest to an
// exit, breaking ties left to right. This is a destination, not a move hint.
export function deliveryLane(state,config){
 if(!config.delivery||state.cleared<config.ice.length||state.missionCount>=config.mission.target)return;
 const {cols,size}=grid(state.board.length);
 let gift;
 for(const [i,tile] of state.board.entries()){
  if(tile.terrain==='gift'&&(gift===undefined||Math.floor(i/cols)>Math.floor(gift/cols)))gift=i;
 }
 if(gift===undefined)return;
 const exit=size-cols+gift%cols;
 return {gift,exit,cols,column:gift%cols+1,distance:(exit-gift)/cols};
}

export function deliveryNote(state,config){
 if(!config.delivery||state.cleared<config.ice.length)return '';
 const lane=deliveryLane(state,config);
 const en=language==='en';
 if(lane){
  const {column,distance}=lane;
  return en?'Clear below gift in col '+column+' · '+distance+' to exit ↓':
   column+'열 선물 아래를 지워요 · 출구까지 '+distance+'칸 ↓';
 }
 const left=config.target-state.collected;
 return left>0&&state.missionCount>=config.mission.target?
  (en?'Delivered! Collect '+left+' more '+pieces[config.color].name:
   '배달 완료! '+pieces[config.color].name+' '+left+'개 더'):'';
}

function markDelivery(board,lane,fresh){
 const {gift,exit,cols,distance}=lane;
 const en=language==='en';
 const tiles=board.children;
 tiles[gift].classList.add('delivery-focus');
 if(fresh)tiles[gift].classList.add('delivery-released');
 for(let i=gift+cols;i<=exit;i+=cols){
  const tile=tiles[i];
  const line=document.createElement('span');
  line.className='delivery-rail';
  line.setAttribute('aria-hidden','true');
  if(i===gift+cols)line.classList.add('delivery-below');
  if(i===exit)line.classList.add('delivery-end');
  tile.append(line);
  const description=tile.getAttribute('aria-description');
  const note=en?'Clear below the gift. '+distance+' to exit.':'선물 아래를 지워요. 출구까지 '+distance+'칸.';
  tile.setAttribute('aria-description',description?description+'. '+note:note);
 }
}

const missionTips={...terrainTips,
 lightning:msg('같은 색 4개를 일렬로 이으면 번개가 생겨요.'),
 bomb:msg('같은 색을 T자나 L자로 이어 폭탄을 만들어보세요.'),
 rainbow:msg('같은 색 5개를 한 줄로 이어 무지개를 만들어보세요.'),
 activate:msg('번개·폭탄·무지개를 옆 조각과 바꿔 발동해보세요.'),
 combine:msg('특수 조각 두 개를 서로 이웃하게 만든 뒤 바꿔보세요.')
};

// Keep the first lesson short enough to fit the phone feedback strip.
export function openingTip(state,config){
 const kind=config.mission?.kind;
 if(config.layout?.belt)return terrainTips.belt;
 if(config.delivery&&state.cleared<config.ice.length)return language==='en'?'Break all ice, then clear below the gifts':'얼음을 모두 깨고 선물 아래를 맞춰요';
 if(config.delivery)return deliveryNote(state,config);
 if(state.mode==='journey'&&state.level===7)return language==='en'?'Match hearts on ice for both goals':'얼음 위 하트를 맞춰 두 목표를 함께 채워요';
 if(kind==='lock')return language==='en'?'Match 3 including the locked piece':'잠긴 조각을 포함해 같은 색 3개를 이어요';
 if(kind==='boss'&&config.pattern!==undefined)return language==='en'?'Match next to the guardian · ★ deals 2':'수호자 옆에서 매치 · ★ 약점은 피해 2';
 return missionTips[kind]||(config.layout?.thick?terrainTips.thick:'');
}

// Presentation only: read the same goals as the engine, without changing a run.
export function puzzleObjectives(state,config=configFor(state)) {
 if(state.mode==='score')return [];
 const goals=[{id:'collection',label:pieces[config.color].name+msg(' 수집'),count:state.collected,total:config.target,unit:msg('개')}];
 if(config.ice.length)goals.push({id:'ice',label:msg('얼음 깨기'),count:state.cleared,total:config.ice.length,unit:msg('개')});
 if(config.mission?.kind==='vine'){
  const count=state.board.filter(t=>t.terrain==='vine').length;
  const total=Math.max(count,config.mission.target);
  goals.push({id:'mission',label:config.mission.label,count:total-count,total,unit:msg('개')});
 }else if(config.mission)goals.push({id:'mission',label:config.mission.label,count:state.missionCount??0,total:config.mission.target,unit:msg('회')});
 return goals.map(goal=>({...goal,count:Math.min(goal.count,goal.total),remaining:Math.max(0,goal.total-goal.count),complete:goal.count>=goal.total}));
}

// Derive the headline from the live objectives, including legacy and hourly boards.
export function failureTitle(state,config=configFor(state)){
 const missing=puzzleObjectives(state,config).filter(goal=>!goal.complete);
 if(!missing.length)return msg('이동을 모두 썼어요');
 if(missing.length>1)return msg('목표 {0}개 미완료',missing.length);
 const [{id,remaining,label}]=missing;
 if(id==='collection')return msg('{0} {1}개 부족',pieces[config.color].name,remaining);
 if(id==='ice')return msg('얼음 {0}개 남음',remaining);
 const kind=config.mission.kind;
 if(kind==='boss')return msg('수호자 체력 {0} 남음',remaining);
 const piece={lightning:msg('번개'),bomb:msg('폭탄'),rainbow:msg('무지개')}[kind];
 if(piece)return msg('{0} {1}개 부족',piece,remaining);
 if(kind==='vine')return msg('덩굴 {0}개 남음',remaining);
 return msg('{0} · {1}회 더',label,remaining);
}

export function retryAdvice(state,config=configFor(state)) {
 if(config.delivery&&state.cleared<config.ice.length)return config.subtitle;
 if(config.delivery&&config.mission.target-state.missionCount===1)return language==='en'?
  'Clear the pieces under the gift. A vertical blast in its column can clear the way.':
  '선물 아래 조각을 맞춰요. 같은 열에서 세로 번개를 터뜨리면 길을 한 번에 열 수 있어요.';
 if(config.delivery&&state.missionCount<config.mission.target)return language==='en'?
  'Match pieces below a gift. A horizontal blast can help several gifts drop at once.':
  '선물 아래에서 조각을 맞춰요. 여러 선물 아래로 가로 번개가 지나면 함께 내려갈 수 있어요.';
 const remaining=puzzleObjectives(state,config).filter(goal=>!goal.complete);
 if(!remaining.length)return msg('모든 목표를 달성했어요.');
 if(config.layout?.belt)return language==='en'?
  'After a swap, the arrow row shifts one space right. Line up the piece on its left.':
  '한 수 뒤 화살표 줄이 오른쪽으로 한 칸 움직여요. 맞출 자리의 왼쪽 조각을 살펴보세요.';
 if(remaining.some(goal=>goal.id==='mission'))return missionTips[config.mission.kind];
 if(remaining.some(goal=>goal.id==='ice'))return msg('얼음이 남은 자리에서 매치하거나, 그 자리를 지나는 번개를 터뜨려보세요.');
 return pieces[config.color].name+msg(' 조각을 직접 맞추거나 무지개와 바꿔 같은 색을 모아보세요.');
}

export function objectiveHint(state,suggestion) {
 if(!suggestion)return msg('새 판으로 다시 시작해 주세요.');
 if(state.mode==='score')return msg('힌트: 화살표 양쪽 조각을 바꾸면 점수를 얻을 수 있어요.');
 const config=configFor(state);
 if(config.mission&&state.missionCount<config.mission.target){
  const turn=applyMove(state,...suggestion.pair);
  if(turn.state.missionCount>state.missionCount)return msg('힌트: 화살표 양쪽 조각을 바꾸면 이 수의 연쇄에서 “')+config.mission.label+msg('” 목표를 늘릴 수 있어요.');
 }
 if(suggestion.ice)return msg('힌트: 화살표 양쪽 조각을 바꾸면 얼음을 깰 수 있어요.');
 if(suggestion.collected)return msg('힌트: 화살표 양쪽 조각을 바꾸면 목표 조각을 모을 수 있어요.');
 if(suggestion.specials)return msg('힌트: 이 수로 특수 조각을 만들어보세요.');
 return msg('힌트: 화살표 양쪽 조각을 바꿔 다음 배치를 열어봐요.');
}

function remainingLabel(goal,config){
 if(goal.id==='mission'&&config.mission.kind==='boss')return msg('체력 {0} 남음',goal.remaining);
 return goal.id==='mission'&&!['vine','boss'].includes(config.mission.kind)?msg('{0}회 더',goal.remaining):msg('{0}개 더',goal.remaining);
}
export function createObjectiveFeedback(section) {
 const board=section.querySelector('#puzzle-board');
 let inDelivery=false;
 const roots={collection:section.querySelector('#puzzle-collection-goal'),ice:section.querySelector('#puzzle-ice-wrap'),mission:section.querySelector('#puzzle-mission')};
 const moves=section.querySelector('#puzzle-moves').parentElement;
 const note=section.querySelector('#puzzle-turn-note');
 const summary=section.querySelector('#puzzle-result-objectives');
 const list=summary.querySelector('ul'),advice=summary.querySelector('p');
 let previous=new Map();
 for(const root of [...Object.values(roots),moves])root.addEventListener('animationend',()=>root.classList.remove('objective-arrived'));
 function reset(){previous.clear();for(const root of [...Object.values(roots),moves]){root.removeAttribute('data-complete');root.removeAttribute('data-low-moves');root.classList.remove('objective-arrived','goal-alert');}note.hidden=true;}
 function update(snapshot,config,{animate=false,mode,status,moves:remainingMoves}={}) {
  // paintBoard recreates the buttons before each update. Never paint a
  // transient cascade, and never replay the introduction on each tap.
  if(!animate){
   const lane=status==='playing'&&deliveryLane(snapshot,config);
   if(lane)markDelivery(board,lane,!inDelivery);
   inDelivery=!!lane;
  }
  const goals=puzzleObjectives({...snapshot,mode},config);
  for(const [id,root]of Object.entries(roots)){
   const goal=goals.find(goal=>goal.id===id);
   root.toggleAttribute('data-complete',!!goal?.complete);
   root.classList.toggle('goal-alert',!!goal&&!goal.complete&&status==='playing'&&remainingMoves<=3);
   if(!goal?.complete)root.classList.remove('objective-arrived');
   else if(animate&&previous.get(id)===false)root.classList.add('objective-arrived');
  }
  previous=new Map(goals.map(goal=>[goal.id,goal.complete]));
  const low=status==='playing'&&remainingMoves>=1&&remainingMoves<=3;
  moves.toggleAttribute('data-low-moves',low);
  note.hidden=!low;
  if(low){
   const missing=goals.filter(g=>!g.complete);
   const goal=missing.at(-1);
   note.textContent=(remainingMoves===1?msg('남은 1수'):msg('남은 {0}수',remainingMoves))+' · '+(goal?goal.label+' '+remainingLabel(goal,config):msg('시간 제한 없음'));
  }
 }
 function result(state,config) {
  const goals=puzzleObjectives(state,config);
  summary.hidden=state.status==='playing'||!goals.length;
  if(summary.hidden){list.replaceChildren();return;}
  const lost=state.status==='lost';
  summary.classList.toggle('is-short',lost);
  list.replaceChildren(...goals.sort((a,b)=>Number(a.complete)-Number(b.complete)).map(goal=>{
   const item=document.createElement('li');item.dataset.complete=String(goal.complete);
   item.style.setProperty('--met',Math.min(100,100*goal.count/goal.total)+'%');
   const label=document.createElement('span');const boss=goal.id==='mission'&&config.mission.kind==='boss';
   const icon=goal.id==='ice'?'❄ ':goal.id==='mission'?(boss?'♛ ':'✦ '):'';
   label.textContent=icon+goal.label+(boss?'':' '+goal.count+' / '+goal.total);
   if(goal.id==='collection'){
    const art=document.createElement('i');
    art.setAttribute('aria-hidden','true');
    art.innerHTML=pieceArt(config.color);
    label.prepend(art);
   }
   const detail=document.createElement('strong');detail.textContent=goal.complete?msg('✓ 완료'):remainingLabel(goal,config);
   item.append(label,detail);
   if(!goal.complete){
    item.classList.add('unmet-goal');
    const meter=document.createElement('progress');
    meter.max=goal.total;meter.value=boss?goal.remaining:goal.count;
    meter.setAttribute('aria-label',label.textContent);
    item.append(meter);
   }
   return item;
  }));
  advice.textContent=retryAdvice(state,config)||config.subtitle||'';
 }
 window.addEventListener('hashchange',reset);
 function spotlight(state,config){
  const missing=puzzleObjectives(state,config).filter(goal=>!goal.complete).map(g=>g.id);
  const kind=config.mission?.kind;
  const tiles=section.querySelector('#puzzle-board').children;
  state.board.forEach((tile,i)=>{
   if((missing.includes('ice')&&state.ice[i])||
    (missing.includes('collection')&&tile.color===config.color)||
    (missing.includes('mission')&&(tile.terrain===kind||(['activate','combine'].includes(kind)&&tile.special)))){
     tiles[i]?.classList.add('unmet-cell');
   }
  });
  for(const id of missing)roots[id].classList.add('goal-alert');
 }
 return {update,result,reset,spotlight};
}
