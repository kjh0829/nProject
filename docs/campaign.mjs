import {journeyCatalog as published} from './journey-data.mjs';
import {tourDesigns} from './journey-designs.mjs';
import {additions,newChapters} from './journey-content/chapter-packs.mjs';
import {pace} from './journey-content/pace.mjs';
import {terrainLabels,terrainTips,validateLayout} from './puzzle-terrain.mjs';
import {msg} from './locale.mjs';

function tune(level){
 const [target,moves,variant]=pace[level.id]||[level.target,level.moves,level.variant];
 const result={...level,target,moves,variant,revision:4};
 validateLayout(result);
 return result;
}

function guardian(base){
 const {chapter}=base;
 const target=chapter<4?6:chapter<8?26:chapter<14?32:38;
 const mission={...base.mission,target};
 const level={...base,mission,phaseAt:target/2,moves:chapter<4?18:36,
  subtitle:msg('체력이 절반이 되면 상자가 생기고 약점이 바뀌어요.')};
 if(chapter<4){
  const phaseBoxes=Array.from({length:base.size},(_,i)=>i).filter(i=>!base.layout.gap?.includes(i)&&!base.layout.boss.includes(i)&&!base.ice.includes(i));
  return tune({...level,inherit:true,phaseBoxes:[phaseBoxes[1],phaseBoxes.at(-2)]});
 }
 const cols=chapter>=14?8:7,size=8*cols,anchor=cols*3+3-(cols===7?chapter%2:0);
 const layout={boss:[anchor,anchor+1,anchor+cols,anchor+cols+1]};
 const gap=[0,cols-1,size-cols,size-1].filter((_,i)=>(chapter+i)%3);
 if(chapter%2)gap.push(cols);
 layout.gap=gap;
 const ice=[cols+1,2*cols-2,6*cols+1,7*cols-2,cols*2+chapter%cols];
 if(chapter>=10)layout.thick=ice.slice(0,2);
 return tune({...level,shape:'arena-'+chapter,size,layout,ice,phaseBoxes:[cols*3,cols*5-1],
  target:32+chapter,variant:chapter*7});
}

function challenge(base,id,index){
 const {chapter}=base;
 const kind=['gift','box','belt','lock','gift'][index];
 const cols=index===3?8:7,size=8*cols;
 const corners=[0,cols-1,size-1,size-cols,cols,2*cols-1,size-2*cols,size-cols-1];
 const gaps=corners.filter((_,i)=>((id*37)>>i)&1);
 const notch=(2+chapter%4)*cols+(index%2?cols-1:0);
 const gap=[...gaps,notch];
 const layout={gap};
 const pool=Array.from({length:size-cols},(_,n)=>n+cols).filter(i=>!gap.includes(i));
 function pick(){
  return pool.splice((id*11+pool.length*13)%pool.length,1)[0];
 }
 const ice=Array.from({length:4+chapter%4},pick);
 let mission;
 if(kind==='belt')layout.belt=[2+chapter%4];
 else{
  layout[kind]=kind==='gift'?(index===4?[1,3,5]:[2,4]):Array.from({length:4+chapter%3},pick);
  mission={kind,label:terrainLabels[kind],target:layout[kind].length};
 }
 if(index>=2)layout.thick=ice.slice(0,3);
 const delivery=kind==='gift';
 return tune({chapter,chapterId:base.chapterId,id,size,layout,ice,mission,delivery,
  name:delivery?msg('얼음 속 선물'):terrainTips[kind],
  subtitle:delivery?msg('얼음을 모두 깨면 선물이 나타나요. 맨 아래로 내려보세요.'):terrainTips[kind],
  color:(id+chapter)%4,shape:'runway-'+id,target:30+chapter+index,moves:32,variant:id});
}

export const journeyLevels=[...tourDesigns];
// Only these former v2/v3 stages switch to v4. Keep their original layouts
// and random sequence. An in-flight save still resolves to its own version.
const atelierTargets={6:32,7:32,8:16,9:38,11:44,12:46,13:18,14:22,16:20,17:30,18:52,19:24};
for(const [id,target] of Object.entries(atelierTargets)){
 const old=tourDesigns[id-1];
 journeyLevels[id-1]={...old,inherit:true,revision:4,target,moves:Math.max(old.moves,16)};
}
export const chapters=published.chapters.map(c=>{
 const extra=additions[c.id]||[],boss=tourDesigns[c.lastLevel-1];
 if(boss.layout?.boss)journeyLevels[boss.id-1]=guardian(boss);
 if(extra.length){
  for(const id of c.levelIds.slice(0,-1)){
   const base=tourDesigns[id-1];
   journeyLevels[id-1]=tune({...base,inherit:true,target:28+base.chapter+id%5,moves:30});
  }
  extra.forEach((id,i)=>{
   if(journeyLevels[id-1])throw Error('Duplicate chapter ID '+id);
   journeyLevels[id-1]=challenge(boss,id,i);
  });
 }
 return {...c,legacy:c.levelIds,extra,levelIds:[...c.levelIds.slice(0,-1),...extra,c.lastLevel]};
});
// Keep the legacy 1–100 catalog frozen. A new chapter starts after all
// previously assigned IDs, including the inserted challenges.
export function appendChapter(catalog,pack){
 const {levels,...meta}=pack;
 const chapter=catalog.chapters.length;
 if(!Array.isArray(levels)||levels.length<5||!levels.at(-1).layout?.boss||
    !/^[a-z0-9-]+$/.test(meta.id)||catalog.chapters.some(c=>c.id===meta.id)||
    !meta.name||!meta.motif||!meta.icon||!/^#[a-f0-9]{6}$/i.test(meta.color))throw Error('Invalid chapter pack');
 const entries=levels.map((level,i)=>{
  if(level.id!==catalog.levels.length+i+1||level.inherit||!Number.isInteger(level.moves)||
     level.moves<1||!Number.isInteger(level.target)||level.target<1||!level.layout)throw Error('Invalid chapter stage');
  const entry={...level,chapter,chapterId:meta.id,revision:4};
  validateLayout(entry);
  return entry;
 });
 const ids=entries.map(l=>l.id);
 catalog.levels.push(...entries);
 catalog.chapters.push({...meta,levelIds:ids,firstLevel:ids[0],lastLevel:ids.at(-1),legacy:ids,extra:ids.slice(4,-1)});
}
for(const pack of newChapters)appendChapter({chapters,levels:journeyLevels},pack);

// Existing runs, retries waiting for the server and backups use these exact
// configs. Only replace entries in the active catalog, never mutate their
// nested layout / mission objects. These keys are persistent IDs, not numbers
// displayed on the map (e.g. stage 25 = ID 101).
export const campaignV4=journeyLevels.slice();
function revise(id,changes){
 const level={...campaignV4[id-1],...changes,revision:5};
 validateLayout(level);
 journeyLevels[id-1]=level;
}
const original=id=>campaignV4[id-1];
revise(101,{moves:24,target:75,layout:{...original(101).layout,gift:[2]},
 mission:{...original(101).mission,target:1}});
revise(25,{target:95}); // Keep the guardian's HP and its phase transition.
revise(113,{target:90});
revise(115,{moves:26,ice:[42,26,47,36]});
revise(57,{moves:24,target:55});
revise(58,{moves:22,target:74});
revise(59,{target:75});
revise(118,{moves:26});
revise(131,{layout:{...original(131).layout,thick:[31]}});
revise(98,{target:86});

// Replace the middle of two long parcel sequences and vary the final
// challenge arc of each of the longer chapters. Reuse learned mechanics.
function special(id,kind,count,options={}){
 const {layout}=original(id);
 const {label,subtitle}={
  lightning:{label:msg('번개 만들기'),subtitle:msg('4개를 나란히 맞춰 번개를 만들어보세요.')},
  bomb:{label:msg('폭탄 만들기'),subtitle:msg('T자와 L자 매치로 주변 폭탄을 만들어보세요.')},
  activate:{label:msg('특수 조각 발동'),subtitle:msg('특수 조각을 터뜨리면서 얼음도 깨보세요.')}
 }[kind];
 const terrain={};
 if(layout.gap)terrain.gap=layout.gap;
 if(layout.thick)terrain.thick=layout.thick;
 revise(id,{name:label,subtitle,layout:terrain,...options,inherit:false,delivery:false,mission:{kind,label,target:count}});
}
special(38,'lightning',3,{ice:[14,21]});
special(78,'activate',4);
special(133,'lightning',4);
revise(137,{layout:{gap:original(137).layout.gap,portal:[1,5]},delivery:false,
 mission:undefined,name:terrainTips.portal,subtitle:terrainTips.portal});
special(145,'lightning',5,{variant:157});
special(147,'bomb',2);
special(153,'activate',5);

// Each final belt crosses a different row, with the ice following its
// path. Give the player a reason to aim ahead of the arrows.
for(const [id,row,variant,ice] of [
 [129,1,137,[8,10,12,22,24,26]],
 [134,2,136,[15,19,31,9,17,25,39]],
 [139,3,146,[22,24,26,38]],
 [144,4,157,[29,30,33,18,40]],
 [149,5,158,[35,41,38,22,24,26]],
 [154,6,167,[43,45,47,37,39,31,52]]
]){
 revise(id,{ice,variant,layout:{...original(id).layout,belt:[row],thick:ice.slice(0,3)}});
}

export const order=chapters.flatMap(c=>c.levelIds);
const numbers=new Map(order.map((id,i)=>[id,i+1]));
export const stageNumber=id=>numbers.get(id);
export const nextJourneyLevel=id=>order[stageNumber(id)]??null;
export const previousLevel=id=>order[stageNumber(id)-2];
export const isJourneyChapterEnd=id=>chapters[journeyLevels[id-1]?.chapter]?.lastLevel===id;
// Existing players keep access to a boss they already started and every
// chapter they cleared. The new stops remain playable for their extra prizes.
export function currentLevel(progress){
 for(const c of chapters){
  if(c.legacy.every(id=>progress.records[id]))continue;
  const ids=progress.slots?.[c.lastLevel]?c.legacy:c.levelIds;
  return ids.find(id=>!progress.records[id]);
 }
 return order.at(-1);
}
export const journeyCatalog={chapters,levels:journeyLevels,currentLevel};
