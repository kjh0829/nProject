import {language} from './locale.mjs';
import {grid} from './puzzle-grid.mjs';
const t=(ko,en)=>language==='en'?en:ko;
const titles=[t('서리','Frost'),t('거울','Mirror'),t('덩굴','Vine'),t('돌풍','Gust')];
const tips=[
 t('얼음 한 칸이 두 겹이 됩니다.','One icy tile gains a second layer.'),
 t('별 약점의 이동 방향이 뒤집힙니다.','The weak spots reverse their path.'),
 t('덩굴이 한 칸을 막습니다. 옆에서 매치하세요.','A vine blocks one tile. Match beside it.'),
 t('한 줄이 오른쪽으로 한 칸 밀립니다.','One row slides one space right.')
];
export function arenaKind(level,turn){
 if(level.chapter!==19)return level.chapter%4;
 return Math.min(3,Math.floor(turn/4));
}
export function arenaLabel(level,turn){
 const kind=arenaKind(level,turn);
 if(kind===1)return titles[kind];
 if(turn>=16)return '';
 const left=4-turn%4;
 return t(left+'수 후 '+titles[kind]+' 공격',titles[kind]+' in '+left+(left===1?' move':' moves'));
}
export function arenaTip(level,turn){
 const kind=arenaKind(level,turn);
 const clock=kind===1?'':t('4수마다 최대 4번 · ','Every 4 moves, up to 4 times · ');
 return (level.chapter===19?t('혼합전 · ','Medley · '):'')+clock+tips[kind];
}
// Apply only to new arena runs. Never disturb a cascade or leave a free match.
export function cast(s,config,stable){
 const turn=s.turns.length+1;
 if(!s.arena||turn%4||turn>16||s.missionCount>=config.mission.target)return;
 const kind=arenaKind(config,turn-1),{cols,rows}=grid(s.board.length);
 if(kind===0){
  const index=config.ice.find(i=>s.ice[i]===true);
  if(index!==undefined){s.ice[index]=2;return [index];}
 }else if(kind===2&&!s.board.some(t=>t.terrain==='vine')){
  const choices=s.board.flatMap((tile,i)=>!tile.terrain&&!tile.special&&!s.ice[i]&&!config.phaseBoxes.includes(i)?[i]:[]);
  if(choices.length){
   const i=choices[s.rng%choices.length];
   s.board[i]={terrain:'vine',color:-1-i,special:null};return [i];
  }
 }else if(kind===3){
  for(let r=0;r<rows;r++){
   const start=((r+turn/4+1)%rows)*cols,tiles=s.board.slice(start,start+cols);
   if(tiles.some(tile=>tile.terrain))continue;
   s.board.splice(start,cols,tiles.at(-1),...tiles.slice(0,-1));
   if(stable(s.board))return tiles.map((_,i)=>start+i);
   s.board.splice(start,cols,...tiles);
  }
 }
}
