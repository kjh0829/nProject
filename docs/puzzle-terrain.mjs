// A cell can hold a fixed obstruction, a bound piece or a falling parcel.
// Negative colors are never matchable and cannot join a color blast.
import {msg} from './locale.mjs';
export const terrainLabels={
 gap:msg('빈칸'),box:msg('나무 상자'),gift:msg('선물'),lock:msg('잠금'),vine:msg('덩굴')
};
export const terrainTips={
 gap:msg('빈칸을 건너뛰어 아래로 떨어져요.'),
 box:msg('상자 옆에서 매치하거나 특수 조각으로 맞히세요.'),
 gift:msg('선물 아래 조각을 없애 맨 아래로 배달하세요.'),
 thick:msg('두 겹 얼음은 같은 칸에서 두 번 깨세요.'),
 lock:msg('잠긴 조각은 움직이지 않아요. 그 색을 이어서 풀어주세요.'),
 portal:msg('같은 표시의 두 열이 중간에서 서로 이어져요.'),
 belt:msg('화살표 줄은 한 수마다 오른쪽으로 한 칸 돌아요.'),
 vine:msg('덩굴 옆에서 매치하세요. 못 깨면 한 칸씩 번져요.')
};
export const movable=t=>!!t&&!t.terrain;
const fixed=(kind,i)=>({terrain:kind,color:-1-i,special:null});
const neighbors=i=>[i-6,i+6,...(i%6?[i-1]:[]),...(i%6<5?[i+1]:[])].filter(j=>j>=0&&j<36);
const active=(b,kind)=>b.filter(t=>t?.terrain===kind).length;
export function validateLayout(level){
 const layout=level.layout;
 if(!layout)return;
 const used=new Set();
 for(const [kind,cells] of Object.entries(layout)){
  if(!Object.hasOwn(terrainTips,kind)||!Array.isArray(cells)||!cells.length)throw Error('Unknown terrain');
  for(const i of cells){
   if(!Number.isInteger(i)||i<0||i>=36||used.has(i)||kind==='gift'&&i>=30||
      kind==='thick'&&!level.ice.includes(i)||['gap','gift','box','vine'].includes(kind)&&level.ice.includes(i))throw Error('Invalid terrain cell');
   used.add(i);
  }
 }
 if(layout.portal&&(layout.portal.length!==2||layout.portal.some(c=>c>5)))throw Error('Invalid portal columns');
 if(layout.belt&&(layout.belt.length!==1||layout.belt[0]>5))throw Error('Invalid belt row');
 if(layout.gift&&layout.gift.some(i=>layout.gap?.some(g=>g%6===i%6)))throw Error('Blocked delivery');
 const kind=level.mission?.kind;
 if(['gift','box','lock','vine'].includes(kind)&&layout[kind]?.length!==level.mission.target)throw Error('Wrong objective total');
}
export function populate(s,layout){
 for(const kind of ['gap','gift','box','vine'])for(const i of layout[kind]||[])s.board[i]=fixed(kind,i);
 for(const i of layout.lock||[])s.board[i].terrain='lock';
 for(const i of layout.thick||[])s.ice[i]=2;
}
export function canRestore(board,config){
 const layout=config.layout||{};
 const parcels=new Set();
 const cells=board.every((t,i)=>{
  if(!t||layout.gap?.includes(i)&&t.terrain!=='gap')return false;
  if(t.terrain===undefined)return true;
  if(t.special!==null||!Object.hasOwn(terrainLabels,t.terrain)||!layout[t.terrain])return false;
  if(t.terrain==='gift'){
   const start=-1-t.color;
   if(parcels.has(start))return false;
   parcels.add(start);
   return i<30&&layout.gift.includes(start)&&i%6===start%6&&i>=start;
  }
  if(t.terrain==='vine')return t.color===-1-i;
  return layout[t.terrain].includes(i)&&(t.terrain==='lock'?t.color>=0:t.color===-1-i);
 });
 return cells&&active(board,'vine')<=6&&active(board,'gift')<=(layout.gift?.length||0);
}
export function terrainProgress(board,mission){
 if(!mission||!['gift','box','lock','vine'].includes(mission.kind))return null;
 return Math.max(0,mission.target-active(board,mission.kind));
}
export function damage(board,hits,births){
 const removed=new Set(hits.filter(i=>!['gap','gift'].includes(board[i].terrain)&&!births.has(i)));
 for(const i of [...removed]){
  if(board[i].color<0)continue;
  for(const j of neighbors(i))if(['box','vine'].includes(board[j].terrain))removed.add(j);
 }
 return [...removed];
}
// All 36 indices keep their original keyboard positions, including gaps.
export function settle(s,config,draw,combo,frame){
 const {layout}=config,b=s.board;
 const paths=[];
 for(let c=0;c<6;c++){
  let lane=[];
  for(let r=0;r<6;r++){
   const pair=layout.portal;
   const column=pair&&r>=3&&pair.includes(c)?pair[1-pair.indexOf(c)]:c;
   const i=r*6+column,kind=b[i]?.terrain;
   if(kind==='gap')continue;
   if(kind&&kind!=='gift'){paths.push(lane);lane=[];}
   else lane.push(i);
  }
  paths.push(lane);
 }
 const from=Array(36).fill(null);
 for(const lane of paths){
  const kept=lane.filter(i=>b[i]).map(i=>[b[i],i]);
  while(lane.at(-1)>=30&&kept.at(-1)?.[0].terrain==='gift'){
   const [,i]=kept.pop();
   frame.delivered.push(i);
  }
  for(let n=lane.length-1;n>=0;n--){
   const i=lane[n],entry=kept.pop();
   b[i]=entry?.[0]||draw(s);
   from[i]=entry?.[1]??-1;
  }
 }
 if(combo===1&&layout.belt){
  const start=layout.belt[0]*6;
  const row=Array.from({length:6},(_,n)=>start+n).filter(i=>movable(b[i]));
  const copy=[...b],origins=[...from];
  row.forEach((i,n)=>{const prev=row[(n+row.length-1)%row.length];b[i]=copy[prev];from[i]=origins[prev];});
 }
 frame.from=from;
}
export function spread(s,before){
 const b=s.board,count=active(b,'vine');
 if(!count||count!==before||count>=6)return;
 const choices=b.flatMap((t,i)=>t.terrain==='vine'?neighbors(i):[]).filter(i=>movable(b[i])&&!b[i].special&&!s.ice[i]);
 if(choices.length){
  const i=choices[s.rng%choices.length];b[i]=fixed('vine',i);
 }
}
