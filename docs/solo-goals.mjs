import {chapters,currentLevel,order,stageNumber,journeyLevels} from './campaign.mjs';
import {prizeLabels,milestones,starTargets} from './stage-prizes.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {itemById} from './avatar-data.mjs';
import {isFor} from './menswear.mjs';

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

// Stars count only the improvement on this particular board. A two-star
// finish can add one more star at most. The move limit is for a fresh retry.
function retry(records,id,needed=2){
 const best=records[id],from=best.stars,to=Math.min(3,from+needed);
 const moves=journeyLevels[id-1].moves;
 const limit=moves-Math.ceil(moves/(to===3?2:4));
 return {id,from,to,limit,shortfall:Math.max(0,best.moves-limit)};
}
function outfitStep(progress,chapter,item,accessible){
 const {records}=progress;
 const target=starTargets[item.reward];
 const ids=chapter.levelIds.filter(id=>accessible.has(id));
 const uncleared=ids.find(id=>!records[id]);
 if(!target){
  const list=item.reward==='top'?chapter.legacy:chapter.levelIds;
  // An in-progress original boss may be playable before the inserted stages.
  const id=list.find(i=>accessible.has(i)&&!records[i])||uncleared;
  return id&&{id,item};
 }
 const stars=milestones(chapter.id,progress).stars;
 const needed=target-stars;
 if(needed<=0)return null;
 const options=ids.filter(id=>records[id]?.stars<3).map(id=>retry(records,id,needed));
 options.sort((a,b)=>(b.to-b.from)-(a.to-a.from)||a.shortfall-b.shortfall||a.to-b.to);
 const best=options[0];
 const info={item,stars,target};
 if(uncleared&&(!best||best.to-best.from<needed))return {...info,id:uncleared};
 return best&&{...info,...best};
}

// Rotate categories as well as stages. A long list of missing stars should
// never push a missed photo or an unfinished score goal months into the future.
function rotate(groups,day){
 const choices=groups.filter(list=>list.length);
 const list=choices[day%choices.length];
 return list[Math.floor(day/choices.length)%list.length];
}

export function personalRoute(progress,wallet,day,missingCovers=[],confirmed=progress.records){
 const {records}=progress;
 const frontier=currentLevel(progress);
 const accessible=new Set(order.slice(0,stageNumber(frontier)));
 const upcoming=records[frontier]?order.find(id=>!records[id]):frontier;
 const pending=chapters.some(c=>{
  const met=milestones(c.id,{records:confirmed});
  return Object.keys(prizeLabels(c)).some(key=>met[key]&&!chosenPiece(wallet,{id:c.id+'-'+key}));
 });
 const route=goal=>({pending,upcoming,goal});
 const pin=itemById(wallet.collection?.wish);
 if(pin?.reward&&isFor(pin,wallet.body)&&!chosenPiece(wallet,pin)){
  const chapter=chapters.find(c=>c.id===pin.edition);
  if(milestones(chapter.id,{records:confirmed})[pin.reward])return route({claim:pin});
  const step=outfitStep(progress,chapter,pin,accessible);
  if(step)return route(step);
  if(upcoming)return route({id:upcoming,item:pin});
 }
 const photos=missingCovers.map(cover=>({cover}));
 // Keep the active stage and the first cover reachable during the tour.
 if(upcoming){
  const active=progress.slots?.[upcoming]?.state;
  if(active?.status==='playing'&&active.turns.length)return route({id:upcoming,resume:true});
  if(photos.length)return route(photos[day%photos.length]);
  return route({id:upcoming});
 }
 const looks=[];
 for(const c of chapters){
  const met=milestones(c.id,progress);
  const reward=Object.keys(prizeLabels(c)).find(key=>starTargets[key]===met.stars+1);
  if(!reward)continue;
  const piece=itemById((wallet.body==='male'?'m-':'')+c.id+'-'+reward);
  if(!piece||chosenPiece(wallet,piece))continue;
  const step=outfitStep(progress,c,piece,accessible);
  if(step)looks.push(step);
 }
 // A final star may complete the regional contract and unlock a jacket
 // on the same board. Offer that replay only once in the rotation.
 const challenges=regionalGoals(progress).filter(g=>g.accessible&&!g.done&&!looks.some(l=>l.id===g.id))
  .map(contract=>({id:contract.id,contract}));
 const featured=new Set([...looks,...challenges].map(g=>g.id));
 const stars=order.filter(id=>records[id].stars<3&&!featured.has(id)).map(id=>retry(records,id));
 const groups=[looks,challenges,photos,stars];
 // Even a single missing star shouldn't force the same suggestion every day.
 if(groups.flat().length<2)groups.push(order.filter(id=>!featured.has(id)&&records[id].stars===3)
  .map(id=>({id,score:records[id].score})));
 return route(rotate(groups,day));
}
