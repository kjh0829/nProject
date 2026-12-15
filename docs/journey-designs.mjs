import {journeyLevels} from './journey-data.mjs';
import {outline,routes} from './journey-content/shapes.mjs';
import {tuning} from './journey-content/board-tuning.mjs';
import {grid,neighbors} from './puzzle-grid.mjs';
import {validateLayout,terrainLabels,terrainTips} from './puzzle-terrain.mjs';
import {msg} from './locale.mjs';

const themes=['gap','ice','ice','special','gap','box','thick','gift','lock','portal','belt','vine',
 'portal','box','thick','gift','lock','portal','belt','vine'];
const specials=['lightning','bomb','rainbow','activate'];
function design(base){
 const {id,chapter}=base,j=(id-1)%5;
 if(id===1||id>100||base.chapter>=routes.length||base.chapter!==Math.floor((id-1)/5))return base;
 const shape=routes[chapter][j],{size,cols,gap}=outline(shape,chapter%2===0);
 const {mid}=grid(size),layout=gap.length?{gap}:{};
 const open=Array.from({length:size},(_,i)=>i).filter(i=>!gap.includes(i));
 const blocked=new Set();
 const choose=(count,valid=()=>true)=>{
  const pool=open.filter(i=>!blocked.has(i)&&valid(i));
  const chosen=[];
  while(chosen.length<count&&pool.length){
   const index=(id*7+chosen.length*11)%pool.length;
   const i=pool.splice(index,1)[0];
   chosen.push(i);blocked.add(i);
  }
  return chosen;
 };
 const kind=j===4?'boss':shape==='islands'?'portal':themes[chapter];
 let mission,ice=[],subtitle=terrainTips[kind]||msg('얼음 위에서 조각을 맞추세요.');
 const target=Math.min(base.target,10+j*2+Math.floor(chapter/3)*2);
 if(kind==='boss'){
  const anchor=(mid-1)*cols+Math.floor(cols/2)-1;
  layout.boss=[anchor,anchor+1,anchor+cols,anchor+cols+1];
  layout.boss.forEach(i=>blocked.add(i));
  mission={kind,target:3+Math.floor(chapter/4),label:terrainLabels.boss};
  if(chapter>=4)ice=choose(chapter>=12?4:2);
  if(chapter===10||chapter===18)layout.belt=[1];
  if(chapter===9||chapter===17)layout.portal=[0,cols-1];
  if(chapter===6||chapter===14)layout.thick=ice.slice(0,2);
 }else if(kind==='special'){
  const k=specials[j];
  mission={...base.mission,kind:k};subtitle=base.subtitle;
  if(j===0)ice=[7];
  if(j===3)ice=choose(4);
 }else if(kind==='gift'){
  const lanes=Array.from({length:cols},(_,i)=>i).filter(c=>!gap.some(i=>i%cols===c));
  const count=Math.min(lanes.length,1+Math.min(j,2));
  layout.gift=lanes.slice(-count);
  layout.gift.forEach(i=>blocked.add(i));
  mission={kind,label:terrainLabels.gift,target:layout.gift.length};
 }else if(['box','lock','vine'].includes(kind)){
  const count=kind==='vine'?1+Math.floor(j/2):2+j;
  layout[kind]=shape==='gate'&&kind==='box'?[14,15,20,21]:
   choose(count,i=>neighbors(i,size).filter(k=>!gap.includes(k)&&!blocked.has(k)).length>=3);
  layout[kind].forEach(i=>blocked.add(i));
  mission={kind,target:layout[kind].length,label:terrainLabels[kind]};
 }else if(kind==='portal'){
  const lanes=Array.from({length:cols},(_,c)=>c).filter(c=>[mid-1,mid].every(r=>!gap.includes(r*cols+c)));
  layout.portal=shape==='islands'?[1,4]:[lanes[0],lanes.at(-1)];
  ice=choose(3+j,i=>i>=mid*cols);
 }else if(kind==='belt'){
  layout.belt=[mid-(j%2)];
  ice=choose(3+j);
 }else if(kind==='thick'||kind==='ice'){
  ice=kind==='ice'&&shape==='hourglass'?[14,15,20,21]:choose(2+j);
  if(kind==='thick')layout.thick=ice.slice();
 }else if(chapter>0)ice=choose(2+j);
 if(chapter>=8&&mission&&kind!=='boss')ice=choose(1+j);
 if(!mission&&chapter>=12&&j>=2){
  mission=base.mission||{kind:'activate',target:2,label:msg('특수 조각 발동')};
 }
 if(!gap.length&&kind==='gap')subtitle=msg('같은 색 조각을 세 개 이상 이으세요.');
 const [variant,moves]=tuning[id-2];
 const result={...base,revision:2,shape,size,layout,ice,mission,subtitle,target,variant,moves};
 validateLayout(result);
 return result;
}
export const designs=journeyLevels.map(design);

// Revision 3 inherits the exact starting board of revision 2. Only newly
// started games use the extra moves and rotating guardian weak points.
const relief=new Map([[40,1],[45,2],[60,2],[85,2],[89,5],[74,3],[39,3],[44,3],[78,3],[19,2],[37,2],[38,2]]);
export const tourDesigns=designs.map(d=>{
 if(!d.layout?.boss&&!relief.has(d.id))return d;
 // Hourglass gaps leave only the two side lanes next to the guardian.
 const sidesOnly=[20,45,85].includes(d.id);
 const pattern=d.layout?.boss?(sidesOnly?2:d.chapter%4):undefined;
 const subtitle=pattern===undefined?d.subtitle:[
  msg('별이 시계 방향으로 돌아요. 별 칸을 지우면 피해 2!'),
  msg('별이 위아래로 번갈아 떠요. 별 칸을 지우면 피해 2!'),
  msg('별이 좌우로 이동해요. 별 칸을 지우면 피해 2!'),
  msg('마주 보는 별이 돌아요. 별 칸을 지우면 피해 2!')
 ][pattern];
 return {...d,revision:3,pattern,offset:({70:1,85:1})[d.id]||0,subtitle,moves:d.moves+(relief.get(d.id)||0)};
});
