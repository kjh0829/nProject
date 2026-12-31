import {chapters,currentLevel,order,stageNumber} from './campaign.mjs';
import {prizeLabels,milestones} from './stage-prizes.mjs';
import {chosenPiece} from './outfit-choices.mjs';

// Optional targets use best records only. No new level IDs or save versions.
// Scores and moves refer to a single stage, never the total of repeated tries.
export const contracts=[
 ['aurora',4,'score',12000,'설원에 남긴 빛','Snow lights'],
 ['kite-field',6,'moves',12,'바람 타기','Catch the breeze'],
 ['rose-gate',7,'stars',3,'세 송이 장미','Three roses'],
 ['meteor',7,'score',20000,'유성 추월','Race a meteor'],
 ['lemon-fair',8,'moves',15,'축제의 마지막 배달','Last delivery'],
 ['evergreen',9,'stars',3,'숲의 수호자','Forest guardian']
];
export function regionalGoals(progress){
 const records=progress.records;
 const unlocked=stageNumber(currentLevel(progress));
 return contracts.map(([region,index,metric,goal,ko,en])=>{
  const chapter=chapters.find(c=>c.id===region),id=chapter.levelIds[index],stage=stageNumber(id);
  const current=records[id]?.[metric]??null;
  const done=current!==null&&(metric==='moves'?current<=goal:current>=goal);
  return {id,stage,region,chapter,metric,goal,ko,en,current,done,
   accessible:stage<=unlocked};
 });
}
export function personalRoute(progress,wallet,day){
 const records=progress.records;
 const upcoming=order.find(id=>!records[id]);
 const stars=order.find(id=>records[id]?.stars<3);
 const pending=chapters.some(c=>{
  const met=milestones(c.id,progress);
  return Object.keys(prizeLabels(c)).some(key=>met[key]&&!chosenPiece(wallet,{id:c.id+'-'+key}));
 });
 // A finished tour keeps a daily destination without falling back to level 156.
 return {upcoming,stars,pending,record:order[day%order.length]};
}
