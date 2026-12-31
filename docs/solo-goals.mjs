import {chapters,currentLevel,order,stageNumber,journeyLevels} from './campaign.mjs';
import {prizeLabels,milestones,starTargets} from './stage-prizes.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {itemById} from './avatar-data.mjs';
import {isFor} from './menswear.mjs';
import {memberNow} from './week-core.mjs';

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

// Suggestions are ephemeral. Success and item eligibility still come only
// from actual records. Keep the next card in each category one tap away.
export function goalKey(g){
 return g.cover?'cover:'+g.cover.id:g.claim?'claim:'+g.claim.id:g.item?'item:'+g.item.id:'stage:'+g.id;
}
function rotate(list,day){
 if(!list.length)return [];
 const first=day%list.length;
 return [...list.slice(first),...list.slice(0,first)];
}
export function routeOptions(progress,wallet,day,missingCovers=[],confirmed=progress.records,recent=[]){
 const {records}=progress;
 const frontier=currentLevel(progress);
 const accessible=new Set(order.slice(0,stageNumber(frontier)));
 const upcoming=records[frontier]?order.find(id=>!records[id]):frontier;
 const pending=chapters.some(c=>{
  const met=milestones(c.id,{records:confirmed});
  return Object.keys(prizeLabels(c)).some(key=>met[key]&&!chosenPiece(wallet,{id:c.id+'-'+key}));
 });
 const priority=[];
 const pin=itemById(wallet.collection?.wish);
 if(pin?.reward&&isFor(pin,wallet.body)&&!chosenPiece(wallet,pin)){
  const chapter=chapters.find(c=>c.id===pin.edition);
  if(milestones(chapter.id,{records:confirmed})[pin.reward])priority.push({claim:pin});
  else{
   const step=outfitStep(progress,chapter,pin,accessible);
   if(step)priority.push(step);
   else if(upcoming)priority.push({id:upcoming,item:pin,unlock:stageNumber(chapter.levelIds[0]),region:chapter.name});
  }
 }
 const active=progress.slots?.[upcoming]?.state;
 if(active?.status==='playing'&&active.turns.length)priority.push({id:upcoming,resume:true});
 const photos=missingCovers.map(cover=>({cover}));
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
 const challenges=regionalGoals(progress).filter(g=>g.accessible&&g.current!==null&&!g.done&&!looks.some(l=>l.id===g.id))
  .map(contract=>({id:contract.id,contract}));
 const featured=new Set([...looks,...challenges].map(g=>g.id));
 const stars=order.filter(id=>records[id]?.stars<3&&!featured.has(id)).map(id=>retry(records,id));
 const bests=order.filter(id=>!featured.has(id)&&records[id]?.stars===3).map(id=>({id,score:records[id].score}));
 const blocks=[looks,challenges,photos,stars].filter(list=>list.length);
 const complete=!upcoming&&!blocks.length&&!pending;
 let candidates;
 if(upcoming){
  // A star within reach is useful even early in the tour. A player who
  // declines the first photo can carry on without having to shoot it.
  candidates=[...rotate(looks,day),...rotate(photos,day),{id:upcoming},...rotate(challenges,day)];
 }else if(!blocks.length)candidates=rotate(bests,day);
 else{
  // Leave room for a different score stage when only one or two goals
  // remain. Two hard contracts should not alternate for weeks.
  const count=blocks.flat().length;
  const period=count<=2?blocks.length*Math.ceil(4/count):blocks.length;
  const index=Math.floor(day/period);
  const ordered=rotate(blocks,day%period).map(list=>rotate(list,index)).flat();
  const scores=rotate(bests,day);
  candidates=day%period>=blocks.length?[...scores,...ordered]:[...ordered,...scores];
 }
 // Use the last three actual display days, not login streaks. Explicitly
 // pinned goals and resumes never enter the cooldown. Keep choices usable
 // even when there are fewer than four possible activities.
 const held=g=>recent.some(old=>old.day<day&&day-old.day<=3&&
  (g.id?g.id===old.id:goalKey(g)===old.key));
 const fresh=candidates.filter(g=>!held(g));
 const sorted=[...priority,...fresh,...candidates.filter(held)];
 const seen=new Set();
 const goals=sorted.filter(g=>{
  const key=g.id?'stage:'+g.id:goalKey(g);
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
 return {pending,upcoming,goals,priority:!!priority.length,complete};
}

export function personalRoute(progress,wallet,day,missingCovers=[],confirmed=progress.records){
 const {pending,upcoming,goals}=routeOptions(progress,wallet,day,missingCovers,confirmed);
 return {pending,upcoming,goal:goals[0]};
}

export function regionalGap(progress,id,prior){
 const g=regionalGoals(progress).find(row=>row.id===id);
 if(!g||g.current===null)return;
 const {metric,goal,current}=g;
 if(prior&&(metric==='moves'?prior.moves<=goal:prior[metric]>=goal))return;
 return {metric,goal,gap:Math.max(0,metric==='moves'?current-goal:goal-current)};
}

// The map remains a normal link. This one-tab preference only controls
// which of several simultaneous improvements to describe on the result.
const focusKey='teum-personal-retry-v1';
export function focusRetry(goal){
 try{
  const {id,from,to,score,contract}=goal;
  const selected=from?{metric:'stars',goal:to}:score!==undefined?{metric:'score',goal:score+1}:null;
  if(contract||!selected)sessionStorage.removeItem(focusKey);
  else sessionStorage.setItem(focusKey,JSON.stringify({...selected,id,day:Math.floor(memberNow()/86400000)}));
 }catch{}
}
export function resultGap(progress,id,prior){
 try{
  const selected=JSON.parse(sessionStorage.getItem(focusKey));
  if(selected?.id===id&&selected.day===Math.floor(memberNow()/86400000)&&prior&&
   ['score','stars'].includes(selected.metric)&&Number.isSafeInteger(selected.goal)&&prior[selected.metric]<selected.goal){
   const {goal,metric}=selected;
   return {metric,goal,gap:Math.max(0,goal-progress.records[id][metric])};
  }
 }catch{}
 return regionalGap(progress,id,prior);
}
