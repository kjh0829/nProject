// A cell can hold a fixed obstruction, a bound piece or a falling parcel.
// Negative colors are never matchable and cannot join a color blast.
import {arenaKind} from './arena.mjs';
import {grid,neighbors} from './puzzle-grid.mjs';
import {msg} from './locale.mjs';
export const terrainLabels={
 boss:msg('수호자'),gap:msg('빈칸'),box:msg('나무 상자'),gift:msg('선물'),lock:msg('잠금'),vine:msg('덩굴')
};
export const terrainTips={
 boss:msg('수호자 옆에서 매치하세요. 폭발이 직접 닿으면 두 칸 깎여요.'),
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

const active=(b,kind)=>b.filter(t=>t?.terrain===kind).length;
export function validateLayout(level){
 const layout=level.layout;
 if(!layout)return;
 const {cols,rows,size}=grid(level.size);
 const used=new Set();
 if(level.ice.some(i=>!Number.isInteger(i)||i<0||i>=size))throw Error('Outside grid');
 if(layout.boss){
  const [i]=layout.boss;
  if(level.mission?.kind!=='boss'||i%cols===cols-1||layout.boss.length!==4||
   ![i,i+1,i+cols,i+cols+1].every((at,n)=>layout.boss[n]===at))throw Error('Invalid guardian');
 }
 for(const [kind,cells] of Object.entries(layout)){
  if(!Object.hasOwn(terrainTips,kind)||!Array.isArray(cells)||!cells.length)throw Error('Unknown terrain');
  if(kind==='portal'||kind==='belt')continue;
  for(const i of cells){
   if(!Number.isInteger(i)||i<0||i>=size||used.has(i)||kind==='gift'&&i>=size-cols||
      kind==='thick'&&!level.ice.includes(i)||['gap','gift','box','vine','boss'].includes(kind)&&level.ice.includes(i))throw Error('Invalid terrain cell');
   used.add(i);
  }
 }
 if(layout.portal&&(layout.portal.length!==2||new Set(layout.portal).size!==2||layout.portal.some(c=>!Number.isInteger(c)||c<0||c>=cols)))throw Error('Invalid portal columns');
 if(layout.belt&&(layout.belt.length!==1||!Number.isInteger(layout.belt[0])||layout.belt[0]<0||layout.belt[0]>=rows))throw Error('Invalid belt row');
 if(layout.gift&&layout.gift.some(i=>layout.gap?.some(g=>g%cols===i%cols)))throw Error('Blocked delivery');
 const kind=level.mission?.kind;
 if(['gift','box','lock','vine'].includes(kind)&&layout[kind]?.length!==level.mission.target)throw Error('Wrong objective total');
}
export function populate(s,layout,delivery=false){
 for(const kind of ['gap','gift','box','vine','boss'])for(const i of layout[kind]||[])if(!delivery||kind!=='gift')s.board[i]=fixed(kind,i);
 for(const i of layout.lock||[])s.board[i].terrain='lock';
 for(const i of layout.thick||[])s.ice[i]=2;
}
export function canRestore(board,config,arena){
 const layout=config.layout||{};
 const {cols,size}=grid(board.length);
 const parcels=new Set();
 const cells=board.every((t,i)=>{
  if(!t||layout.gap?.includes(i)&&t.terrain!=='gap')return false;
  if(t.terrain===undefined)return true;
  if(arena&&t.terrain==='vine')return !config.layout.boss.includes(i)&&t.special===null&&t.color===-1-i;
  if(t.terrain==='box'&&config.phaseBoxes?.includes(i))return t.special===null&&t.color===-1-i;
  if(t.special!==null||!Object.hasOwn(terrainLabels,t.terrain)||!layout[t.terrain])return false;
  if(t.terrain==='gift'){
   const start=-1-t.color;
   if(parcels.has(start))return false;
   parcels.add(start);
   return i<size-cols&&layout.gift.includes(start)&&i%cols===start%cols&&i>=start;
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
  for(const j of neighbors(i,board.length))if(['box','vine'].includes(board[j].terrain))removed.add(j);
 }
 return [...removed];
}
// All indices keep their original keyboard positions, including gaps.
export function settle(s,config,draw,combo,frame){
 const {layout}=config,b=s.board;
 const {cols,rows,size,mid}=grid(b.length);
 const paths=[];
 for(let c=0;c<cols;c++){
  let lane=[];
  for(let r=0;r<rows;r++){
   const pair=layout.portal;
   const column=pair&&r>=mid&&pair.includes(c)?pair[1-pair.indexOf(c)]:c;
   const i=r*cols+column,kind=b[i]?.terrain;
   if(kind==='gap')continue;
   if(kind&&kind!=='gift'){paths.push(lane);lane=[];}
   else lane.push(i);
  }
  paths.push(lane);
 }
 const from=Array(size).fill(null);
 for(const lane of paths){
  const kept=lane.filter(i=>b[i]).map(i=>[b[i],i]);
  while(lane.at(-1)>=size-cols&&kept.at(-1)?.[0].terrain==='gift'){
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
  const start=layout.belt[0]*cols;
  const row=Array.from({length:cols},(_,n)=>start+n).filter(i=>movable(b[i]));
  const copy=[...b],origins=[...from];
  row.forEach((i,n)=>{const prev=row[(n+row.length-1)%row.length];b[i]=copy[prev];from[i]=origins[prev];});
 }
 frame.from=from;
}
export function spread(s,before){
 const b=s.board,count=active(b,'vine');
 if(!count||count!==before||count>=6)return;
 const choices=b.flatMap((t,i)=>t.terrain==='vine'?neighbors(i,b.length):[]).filter(i=>movable(b[i])&&!b[i].special&&!s.ice[i]);
 if(choices.length){
  const i=choices[s.rng%choices.length];b[i]=fixed('vine',i);
 }
}

// The four occupied squares are one obstacle. A wave hits it once, even if
// multiple beams cross it. Only its final hit opens the central falling lanes.
// The marked edge changes once per valid swap, not between cascades.
// Transitions happen after the entire cascade. Newly released gifts and
// obstacles get a full, visible turn before any further damage.
export function advancePhase(s,original,config){
 if(config.delivery&&original.cleared<config.ice.length&&s.cleared===config.ice.length){
  for(const i of config.layout.gift)s.board[i]=fixed('gift',i);
 }
 if(config.phaseAt&&original.missionCount<config.phaseAt&&s.missionCount>=config.phaseAt){
  for(const i of config.phaseBoxes)s.board[i]=fixed('box',i);
 }
}
export function weakPoints(config,turn,damage=0,arena=false){
 if(config.pattern===undefined)return [];
 const [a,b,c,d]=config.layout.boss,{cols}=grid(config.size);
 const edges=[[a-cols,b-cols],[b+1,d+1],[d+cols,c+cols],[c-1,a-1]];
 const kind=arenaKind(config,turn);
 const mirror=arena&&kind===1;
 if(mirror)turn=(4-turn%4)%4;
 turn+=config.offset||0;
 const phase=turn%4;
 const pairs=[edges[phase],edges[2*(turn%2)],edges[1+2*(turn%2)],
  [edges[phase][0],edges[(phase+2)%4][0]]];
 const open=i=>!config.layout.gap?.includes(i);
 const second=config.phaseAt&&damage>=config.phaseAt;
 // Frost guards opposite corners. Vines alternate the sides and gusts
 // sweep round the rim. The mirror reverses the direction of rotation.
 if(arena===2){
  const pattern=[[3,1],[0,3],[2,3],[0,2]][kind][second?1:0];
  const marked=pairs[pattern].filter(open);
  return marked.length?marked:edges.flat().filter(open).slice(0,2);
 }
 const cells=pairs[mirror?(second?3:0):second?(config.pattern+1)%4:config.pattern].filter(open);
 return cells.length?cells:edges.flat().filter(open).slice(0,2);
}
export function hitGuardian(state,config,clear,initial=state.missionCount){
 const cells=config.layout.boss;
 if(!cells||state.missionCount>=config.mission.target)return 0;
 const direct=cells.some(i=>clear.includes(i));
 const near=cells.some(i=>neighbors(i,state.board.length).some(j=>clear.includes(j)&&state.board[j].color>=0));
 if(!direct&&!near)return 0;
 const weak=weakPoints(config,state.turns.length,initial,state.arena).some(i=>clear.includes(i));
 const cap=initial<config.phaseAt?config.phaseAt:config.mission.target;
 const loss=Math.min(direct||weak?2:1,cap-state.missionCount);
 state.missionCount+=loss;
 for(const i of cells){
  const k=clear.indexOf(i);
  if(k!==-1)clear.splice(k,1);
 }
 if(state.missionCount===config.mission.target)clear.push(...cells);
 return loss;
}
