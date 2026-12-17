import {msg} from '../locale.mjs';
import {terrainTips,terrainLabels} from '../puzzle-terrain.mjs';
import {newChapters} from './chapter-packs.mjs';
import {tuning} from './tuning.mjs';

const originalRegions=[
 ["shell-bay", "조개 해변", "Shell Bay", "gap", "🏝", "파도", "Tide", "#3eafbf"],
 ["apple-pier", "사과 부두", "Apple Pier", "box", "🍎", "사과", "Apple", "#d85454"],
 ["snow-lake", "눈꽃 호수", "Snow Lake", "thick", "❄", "눈꽃", "Frost", "#6596cc"],
 ["ribbon-post", "리본 우체국", "Ribbon Post", "gift", "🎁", "리본", "Ribbon", "#dc679c"],
 ["brass-tower", "황동 시계탑", "Brass Tower", "lock", "🔑", "시계", "Clock", "#c57e37"],
 ["moon-bridge", "달빛 다리", "Moon Bridge", "portal", "☾", "달빛", "Moon", "#747edf"],
 ["melon-market", "멜론 시장", "Melon Market", "belt", "🍈", "멜론", "Melon", "#54b663"],
 ["ivy-maze", "담쟁이 미로", "Ivy Maze", "vine", "❧", "담쟁이", "Ivy", "#258668"],
 ["coral-reef", "산호 정원", "Coral Reef", "gap", "🐚", "산호", "Coral", "#f87e65"],
 ["cocoa-hill", "코코아 언덕", "Cocoa Hill", "box", "☕", "코코아", "Cocoa", "#ac7457"],
 ["aurora", "오로라 설원", "Aurora Fields", "thick", "✧", "오로라", "Aurora", "#5485be"],
 ["kite-field", "연날리기 들판", "Kite Field", "gift", "🪁", "하늘", "Sky", "#5375c2"],
 ["rose-gate", "장미 대문", "Rose Gate", "lock", "🌹", "장미", "Rose", "#c34570"],
 ["meteor", "유성 터널", "Meteor Tunnel", "portal", "☄", "유성", "Meteor", "#7452b7"],
 ["lemon-fair", "레몬 축제", "Lemon Fair", "belt", "🍋", "레몬", "Lemon", "#e2ac23"],
 ["evergreen", "영원의 숲", "Evergreen Wood", "vine", "🌳", "수풀", "Forest", "#518765"]
].map(([id,name,,kind,icon,motif,,color])=>({id,name:msg(name),kind,icon,motif:msg(motif),color}));

export const regions=[...originalRegions,...newChapters.map(({levels,...region})=>region)];

// Indices are row-major. Five layouts per region, followed by a mirrored second series.
const designs={
 gap:[[14,15,20,21],[0,5,30,35],[8,9,26,27],[6,11,18,23,30,35],[2,3,8,9,26,27,32,33]],
 box:[[14,15],[12,17,24,29],[13,14,15,16],[7,10,25,28],[12,13,14,15,16,17]],
 thick:[[14,15],[7,10,25,28],[12,17,18,23],[8,9,14,15,20,21],[0,5,14,15,20,21,30,35]],
 gift:[[2],[1,4],[7,10],[0,3,5],[1,3,5]],
 lock:[[14,21],[7,10,25,28],[12,17,18,23],[8,9,20,21,26,27],[7,8,9,10,25,26,27,28]],
 portal:[[1,4],[0,5],[2,4],[0,3],[1,5]],
 belt:[[2],[4],[1],[3],[5]],
 vine:[[14],[7,28],[12,17],[8,9,26],[0,5,30,35]]
};
const mirror=i=>i-i%6+5-i%6;
const availableIce=[13,22,8,27,10,25,16,19,6,29,9,26,14,21,24,11];
export const extraPacks=originalRegions.map(({id,name,kind,icon,color},r)=>({
 id,name,icon,color,intro:name,ending:name,
 levels:designs[kind].map((pattern,j)=>{
  const n=r*5+j,level=21+n,later=r>=8;
  const [variant,moves]=tuning[n];
  const cells=later?pattern.map(kind==='belt'?i=>5-i:mirror):pattern;
  const layout={[kind]:cells};
  const ice=kind==='thick'?[...cells]:availableIce.filter(i=>!cells.includes(i)).slice(0,
   (later?2:0)+(kind==='portal'||kind==='belt'?4:0)+[0,0,2,2,4][j]);
  const mission=['box','gift','lock','vine'].includes(kind)?{kind,target:cells.length,label:terrainLabels[kind]}:null;
  if(later&&j>=2&&!mission){
   const k=['lightning','bomb','activate'][j-2];
   if(kind==='thick')layout.gap=[1,4];
   return {id:level,name:name+' '+(j+1),subtitle:terrainTips[kind],color:(n+r)%4,ice,layout,variant,
    moves,target:18+j*2,mission:{kind:k,target:k==='activate'?3:1,label:msg(['번개 만들기','폭탄 만들기','특수 조각 발동'][j-2])}};
  }
  return {id:level,name:name+' '+(j+1),subtitle:terrainTips[kind],color:(n+r)%4,ice,layout,variant,
   moves,target:14+2*j+(later?4:0),...(mission?{mission}:{})};
 })
}));
