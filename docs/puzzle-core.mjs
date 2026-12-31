import {cast} from './arena.mjs';
import {journeyLevels as campaign,campaignV4} from './campaign.mjs';
import {grid} from './puzzle-grid.mjs';
import {designs,tourDesigns} from './journey-designs.mjs';
import {advancePhase,hitGuardian,canRestore,movable,populate,damage,settle,spread,terrainProgress} from './puzzle-terrain.mjs';
import {questIds,questConfig,validHour,questSeed} from './quest-data.mjs';
import {msg} from './locale.mjs';
import {missionGain,missionComplete} from './puzzle-missions.mjs';
import {journeyLevels} from './journey-data.mjs';
import {specialBirths,resolveSpecials} from './puzzle-specials.mjs';
export const SIZE=6;
export const pieces=[{name:msg('별 단추'),icon:'⭐'},{name:msg('클로버'),icon:'🍀'},{name:msg('하트'),icon:'🩷'},{name:msg('다이아'),icon:'💎'},{name:msg('꽃 단추'),icon:'🌸'}];
export const stages=[
{id:1,name:msg('단추 급행'),subtitle:msg('가볍게 한 판'),color:0,target:9,moves:12,ice:[]},
{id:2,name:msg('파란 환승역'),subtitle:msg('번개를 만들어봐요'),color:3,target:14,moves:14,ice:[]},
{id:3,name:msg('얼음 정류장'),subtitle:msg('수집도, 얼음도'),color:2,target:14,moves:18,ice:[8,9,26,27]},
{id:4,name:msg('초록빛 우회로'),subtitle:msg('한 번의 선택, 긴 연쇄'),color:1,target:18,moves:20,ice:[7,10,14,21,25,28]},
{id:5,name:msg('별빛 종착역'),subtitle:msg('마지막 얼음까지'),color:4,target:20,moves:22,ice:[7,8,9,10,25,26,27,28]}
];
export function hashSeed(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0||1;}
function random(s){let x=s.rng;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0||1;return s.rng/4294967296;}
const tile=s=>({color:Math.floor(random(s)*(s.feel?4:5)),special:null});
const copyBoard=b=>b.map(x=>x?{...x}:null);
export function adjacent(a,b,size=36){
 const {cols}=grid(size);
 return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<size&&b<size&&
  (Math.abs(a-b)===cols||Math.abs(a-b)===1&&Math.floor(a/cols)===Math.floor(b/cols));
}
export function matchGroups(b){
 const {cols,rows}=grid(b.length),groups=[];
 function scan(start,step,count){
  for(let i=0;i<count;){
   const at=start+i*step,color=b[at]?.color;
   let end=i+1;
   while(end<count&&color>=0&&b[start+end*step]?.color===color)end++;
   if(end-i>=3)groups.push(Array.from({length:end-i},(_,k)=>at+k*step));
   i=end;
  }
 }
 for(let r=0;r<rows;r++)scan(r*cols,1,cols);
 for(let c=0;c<cols;c++)scan(c,cols,rows);
 return groups;
}
export function legalMoves(b){
 const {cols}=grid(b.length),result=[];
 for(let i=0;i<b.length;i++)for(const j of [i+1,i+cols]){
  if(!adjacent(i,j,b.length)||!movable(b[i])||!movable(b[j]))continue;
  if(b[i].special||b[j].special){result.push([i,j]);continue;}
  [b[i],b[j]]=[b[j],b[i]];
  const hit=matchGroups(b).length>0;
  [b[i],b[j]]=[b[j],b[i]];
  if(hit)result.push([i,j]);
 }
 return result;
}
function freshBoard(s,size=36){
 const {cols}=grid(size);
 for(let attempt=0;attempt<200;attempt++){
  const b=[];
  for(let i=0;i<size;i++){
   let t;
   do{t=tile(s);}while((i%cols>=2&&t.color===b[i-1].color&&t.color===b[i-2].color)||
    (i>=2*cols&&t.color===b[i-cols].color&&t.color===b[i-2*cols].color));
   b.push(t);
  }
  if(legalMoves(b).length)return b;
 }
 throw Error('No playable board');
}
export function createPuzzle(stageId=1,seed){const config=stages.find(x=>x.id===stageId)||stages[0];const s={version:1,stage:config.id,seed:String(seed??`teum-stage-${config.id}`),rng:hashSeed(seed??`teum-stage-${config.id}`),moves:config.moves,score:0,collected:0,cleared:0,status:'playing',turns:[],ice:Array.from({length:36},(_,i)=>config.ice.includes(i))};s.board=freshBoard(s);return s;}
export function createScorePuzzle(seed,burst=true){const value=String(seed);const s=createPuzzle(1,value.startsWith('score-')?value:'score-'+value);s.mode='score';s.moves=20;if(burst){s.feel=burst==='free-v2'?'free-v2':'burst-v1';s.board=freshBoard(s);}return s;}
function collapse(s,combo=0){const fresh=[];for(let c=0;c<6;c++){const column=[];for(let r=5;r>=0;r--)if(s.board[r*6+c])column.push(s.board[r*6+c]);for(let r=5;r>=0;r--){const kept=column[5-r];s.board[r*6+c]=kept||tile(s);if(!kept)fresh.push(r*6+c);}}
 // Free play compares four refills, older burst rounds three, in the first two waves. Only newly
 // arriving tiles change; every displayed cascade still requires a real match.
 if(s.feel&&combo<=2&&fresh.length){let chosen=copyBoard(s.board),value=matchGroups(chosen).reduce((n,g)=>n+g.length,0);for(let attempt=0;attempt<(s.feel==='free-v2'?3:2);attempt++){const candidate=copyBoard(s.board);for(const i of fresh)candidate[i]=tile(s);const next=matchGroups(candidate).reduce((n,g)=>n+g.length,0);if(next>value){chosen=candidate;value=next;}}s.board=chosen;}}
function journeyConfig(level,revision){
 const catalog=revision===5?campaign:revision===4?campaignV4:revision===3?tourDesigns:
  revision===2?designs:revision===undefined?journeyLevels:null;
 const config=catalog?.[level-1];
 return config?.revision===revision?config:undefined;
}
export const configFor=s=>s.mode==='quest'?questConfig(s.quest,s.hour):s.mode==='journey'?journeyConfig(s.level,s.revision):stages[s.stage-1];
export function createQuestPuzzle(id,hour,variant=0){
 const config=questConfig(id,hour),seed=questSeed(id,hour,variant);
 const s=createPuzzle(1,seed);
 // The last variant uses a verified board for each of the twelve goal patterns.
 if(variant===32)s.rng=createPuzzle(1,questSeed(id,hour%12,0)).rng;
 Object.assign(s,{mode:'quest',quest:id,hour,variant,feel:'burst-v1',moves:config.moves});
 s.board=freshBoard(s);
 s.ice=s.ice.map((_,i)=>config.ice.includes(i));
 if(config.mission){
  s.missionCount=0;
  s.board[14].special=hour%2?'row':'col';
  s.board[21].special='bomb';
 }
 return s;
}
function resetBoard(s,config){
 if(!config.layout){s.board=freshBoard(s);return;}
 const old=s.board;
 for(let attempt=0;attempt<200;attempt++){
  const board=freshBoard(s,config.size);
  s.board=board.map((t,i)=>old[i].terrain==='lock'?{...t,terrain:'lock'}:old[i].terrain?old[i]:t);
  if(legalMoves(s.board).length)return;
 }
 throw Error('Terrain has no playable layout');
}
export function createClassicJourneyPuzzle(level){
 return startJourney(journeyLevels[level-1]);
}
export function createJourneyPuzzle(level){
 return startJourney(designs[level-1]);
}
export function createTourPuzzle(level){
 const s=createJourneyPuzzle(level),config=tourDesigns[level-1];
 if(config.revision===3){
  s.revision=3;
  s.seed='score-journey-v3-'+level;
  s.moves=config.moves;
 }
 return s;
}
export function createCampaignPuzzle(level,revision){
 const config=(revision===4?campaignV4:campaign)[level-1];
 if(!config||(revision!==undefined&&config.revision!==revision))throw Error('Invalid campaign revision');
 if(config.revision!==4&&config.revision!==5)return createTourPuzzle(level);
 const seed='score-journey-v'+config.revision+'-'+level;
 if(!config.inherit){
  // Re-use the v4 random stream for calibrated boards. The version on the
  // resulting state and its public seed identify the new rules for replay.
  const fresh=startJourney({...config,revision:4});
  fresh.seed=seed;
  fresh.revision=config.revision;
  if(config.phaseAt&&config.chapter>=4)fresh.arena=2;
  return fresh;
 }
 const s=createTourPuzzle(level);
 return {...s,revision:config.revision,seed,moves:config.moves};
}
function startJourney(config){
 if(!config)throw Error('Invalid journey level');
 const level=config.id;
 const s=createScorePuzzle('journey-v'+(config.revision||1)+'-'+level);
 s.mode='journey';s.level=level;
 if(config.revision)s.revision=config.revision;
 if(config.mission)s.missionCount=0;
 s.moves=config.moves;
 s.ice=Array.from({length:config.size||36},(_,i)=>config.ice.includes(i));
 if(config.layout){
  s.rng=hashSeed(s.seed+'-terrain-'+config.variant);
  s.board=freshBoard(s,config.size);populate(s,config.layout,config.delivery);
  if(!legalMoves(s.board).length)resetBoard(s,config);
 }
 return s;
}
export function applyMove(original,a,b){
 if(original.status!=='playing'||!adjacent(a,b,original.board.length)||!movable(original.board[a])||!movable(original.board[b]))return {valid:false,state:original,frames:[]};
 const s={...original,board:copyBoard(original.board),ice:[...original.ice],turns:[...original.turns]};
 const config=configFor(s);
 const specialSwap=!!(s.board[a].special||s.board[b].special);[s.board[a],s.board[b]]=[s.board[b],s.board[a]];
 let groups=matchGroups(s.board);if(!specialSwap&&!groups.length)return {valid:false,state:original,frames:[]};
 s.moves--;let forced=specialSwap?[a,b]:[],combo=0;const frames=[];
 while(groups.length||forced.length){
  combo++;const births=specialBirths(s.board,groups,a,b,combo===1);
  const expanded=resolveSpecials(s.board,[...groups.flat(),...forced],combo===1&&specialSwap?[a,b]:null);
  // A newly created special survives its creation turn unless another existing special hits it.
  for(const i of births.keys())if(expanded.blast.has(i))births.delete(i);
  const clear=config.layout?damage(s.board,expanded.hits,births):expanded.hits.filter(i=>!births.has(i));
  const bossHit=config.layout?.boss?hitGuardian(s,config,clear,original.missionCount):0;
  for(const i of clear){if(s.board[i]?.color===config.color)s.collected++;if(s.ice[i]===2)s.ice[i]=true;else if(s.ice[i]){s.ice[i]=false;s.cleared++;}}
  s.score+=clear.length*10*combo+expanded.fired*30;
  frames.push({board:copyBoard(s.board),ice:[...s.ice],clear,collect:clear.filter(i=>s.board[i]?.color===config.color),combo,fired:expanded.fired,created:births.size,births:[...births].map(([at,special])=>({at,special})),effects:expanded.effects,combination:expanded.combination,score:s.score,collected:s.collected,cleared:s.cleared});
  if(config.mission&&terrainProgress(s.board,config.mission)===null){s.missionCount+=missionGain(config.mission,frames.at(-1));frames.at(-1).missionCount=s.missionCount;}
  for(const i of clear)s.board[i]=null;for(const [i,special]of births)s.board[i]={color:s.board[i].color,special};
  if(config.layout){
   const frame=frames.at(-1);frame.delivered=[];
   if(bossHit){
    frame.bossHit=bossHit;
    frame.bossDown=s.missionCount===config.mission.target;
   }
   settle(s,config,tile,combo,frame);
   const progress=terrainProgress(s.board,config.mission);
   if(progress!==null)s.missionCount=config.delivery&&original.cleared<config.ice.length?0:progress;
   if(config.mission)frame.missionCount=s.missionCount;
  }else collapse(s,combo);
  forced=[];groups=matchGroups(s.board);
  if(combo>=40&&groups.length){resetBoard(s,config);groups=[];}
 }
 advancePhase(s,original,config);
 if(s.arena)frames.at(-1).affected=cast(s,config,b=>!matchGroups(b).length,original,frames);
 if(config.layout?.vine){
  spread(s,original.board.filter(t=>t.terrain==='vine').length);
  s.missionCount=terrainProgress(s.board,config.mission);
  frames.at(-1).missionCount=s.missionCount;
 }
 if(globalThis.runway)s.swaps=[...(original.swaps||[]),[a,b]];
 s.turns.push(combo);if(s.mode==='score'){if(s.moves===0)s.status='won';}else if(s.collected>=config.target&&s.cleared>=config.ice.length&&missionComplete(s,config))s.status='won';else if(s.moves===0)s.status='lost';
 let reshuffled=false;if(s.status==='playing'&&!legalMoves(s.board).length){resetBoard(s,config);reshuffled=true;}
 return {valid:true,state:s,frames,reshuffled};
}
export function validSnapshot(s){
 if(!s||s.version!==1||!Number.isInteger(s.stage)||s.stage<1||s.stage>5||typeof s.seed!=='string'||s.seed.length>100)return false;
 if(s.mode!==undefined&&!['score','journey','quest'].includes(s.mode))return false;if(s.feel!==undefined&&(!['score','journey','quest'].includes(s.mode)||(s.feel!=='burst-v1'&&!(s.mode==='score'&&s.feel==='free-v2'))))return false;
 if(s.mode==='quest'&&(s.stage!==1||s.feel!=='burst-v1'||!questIds.includes(s.quest)||!validHour(s.hour)||
  !Number.isInteger(s.variant)||s.variant<0||s.variant>32||s.seed!==questSeed(s.quest,s.hour,s.variant)))return false;
 if(s.revision!==undefined&&s.mode!=='journey')return false;
 const scoreMode=s.mode==='score';if(scoreMode&&(s.stage!==1||!s.seed.startsWith('score-')))return false;if(s.mode==='journey'&&(!Number.isInteger(s.level)||!journeyConfig(s.level,s.revision)||s.stage!==1||s.seed!=='score-journey-v'+(s.revision||1)+'-'+s.level||s.feel!=='burst-v1'))return false;const config=configFor(s),total=scoreMode?20:config.moves;if(!Number.isInteger(s.rng)||s.rng<1||s.rng>4294967295||!Number.isInteger(s.moves)||s.moves<0||s.moves>total||!['playing','won','lost'].includes(s.status))return false;
 if(s.arena!==undefined&&(![1,2].includes(s.arena)||![4,5].includes(s.revision)||!config.phaseAt||config.chapter<4))return false;
 if(s.replaying!==undefined&&(s.replaying!==true||s.mode!=='journey'))return false;
 if(s.hintTurn!==undefined&&(s.mode!=='journey'||!Number.isInteger(s.hintTurn)||s.hintTurn<0||s.hintTurn>total))return false;
 if(s.assisted!==undefined&&(s.mode!=='journey'||s.assisted!==true))return false;
 if(!['score','collected','cleared'].every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<10000000))return false;
 if(!Array.isArray(s.board)||s.board.length!==(config.size||36)||!canRestore(s.board,config,s.arena)||!s.board.every(t=>t&&Number.isInteger(t.color)&&(t.color>=0||t.terrain)&&t.color<(s.mode==='quest'||config.layout?4:5)&&[null,'row','col','bomb','rainbow'].includes(t.special)))return false;
 if(!Array.isArray(s.ice)||s.ice.length!==s.board.length||!s.ice.every((x,i)=>(typeof x==='boolean'||x===2&&(s.arena||config.layout?.thick?.includes(i)))&&(!x||config.ice.includes(i)))||s.cleared!==config.ice.length-s.ice.filter(Boolean).length)return false;
 if(!Array.isArray(s.turns)||s.turns.length!==total-s.moves||!s.turns.every(x=>Number.isInteger(x)&&x>=1&&x<=40)||matchGroups(s.board).length)return false;
 if(s.mode==='quest'&&!s.turns.length&&(s.score||s.collected||s.cleared||s.missionCount))return false;
 if(scoreMode)return s.status==='won'?s.moves===0:s.status==='playing'&&s.moves>0&&legalMoves(s.board).length>0;
 if(config.mission&&(!Number.isInteger(s.missionCount)||s.missionCount<0||s.missionCount>100000))return false;
 if(config.layout?.boss){
  if(s.missionCount>config.mission.target||config.layout.boss.some(i=>
   (s.board[i].terrain==='boss')!==(s.missionCount<config.mission.target)))return false;
 }
 if(config.phaseAt&&s.missionCount<config.phaseAt&&s.board.some(t=>t.terrain==='box'))return false;
 const progress=terrainProgress(s.board,config.mission);
 if(config.delivery&&s.cleared<config.ice.length){
  if(s.missionCount!==0||s.board.some(t=>t.terrain==='gift'))return false;
 }else if(progress!==null&&progress!==s.missionCount)return false;
 const won=s.collected>=config.target&&s.cleared>=config.ice.length&&missionComplete(s,config);
 return s.status==='won'?won:s.status==='lost'?s.moves===0&&!won:s.moves>0&&!won&&legalMoves(s.board).length>0;
}
const dailySeeds=new Map();
// Pick a deterministic daily seed only after a simulated winning route is found.
export function dailySeed(date){
 if(dailySeeds.has(date))return dailySeeds.get(date);
 const config=stages[2];
 for(let variation=0;variation<40;variation++){
  const seed=`teum-daily-${date}-${variation}`;
  for(let attempt=0;attempt<4;attempt++){
   let s=createPuzzle(3,seed),chooser=hashSeed(seed+'-'+attempt);
   while(s.status==='playing'){
    const choices=legalMoves(s.board).map(pair=>{const turn=applyMove(s,...pair),next=turn.state;const value=(Math.min(config.target,next.collected)-Math.min(config.target,s.collected))*3+(next.cleared-s.cleared)*10+turn.frames.reduce((n,f)=>n+f.created*1.5,0)+Math.min(2,(next.score-s.score)/100);return {next,value};}).sort((a,b)=>b.value-a.value);
    if(!choices.length)break;chooser=(Math.imul(chooser,1664525)+1013904223)>>>0;s=choices[attempt===0?0:chooser%Math.min(choices.length,3)].next;
   }
   if(s.status==='won'){dailySeeds.set(date,seed);return seed;}
  }
 }
 // A known-solvable fallback still gives everyone the same board for that date.
 const fallback='teum-stage-3';dailySeeds.set(date,fallback);return fallback;
}
export function hintCounts(state){
 return state.mode==='journey'&&configFor(state).chapter>0;
}
export function useHint(state,automatic=false){
 if(!hintCounts(state)||state.status!=='playing')return;
 if(automatic||(state.hintTurn!==undefined&&state.hintTurn!==state.turns.length))state.assisted=true;
 state.hintTurn=state.turns.length;
}
export function starsFor(state){
 if(state.mode==='score'||state.status!=='won')return 0;
 const total=configFor(state).moves;
 const stars=state.moves>=Math.ceil(total/2)?3:state.moves>=Math.ceil(total/4)?2:1;
 return state.assisted?Math.min(2,stars):stars;
}
export function hintValue(state,turn){const first=turn.frames[0];if(!first)return {value:-Infinity,collected:0,ice:0,specials:0};if(state.mode==='score')return {value:first.score-state.score+first.created*10,collected:0,ice:0,specials:first.created};const config=configFor(state),collected=Math.min(config.target,first.collected)-Math.min(config.target,state.collected),ice=first.cleared-state.cleared,specials=first.created;const mission=config.mission?Math.min(Math.max(0,config.mission.target-state.missionCount),Math.max(0,turn.state.missionCount-state.missionCount)):0;if(config.layout){
 const after=turn.state;
 const delivered=config.layout.gift?state.board.reduce((points,t,i)=>t.terrain==='gift'?points+(after.board.findIndex(x=>x.terrain==='gift'&&x.color===t.color)-i)/grid(state.board.length).cols:points,0):0;
 const thawed=state.ice.filter((x,i)=>x===2&&after.ice[i]!==2).length;
 const goal=Math.min(config.target,after.collected)-Math.min(config.target,state.collected);
 const growth=state.board.filter(t=>t.terrain==='vine').length-after.board.filter(t=>t.terrain==='vine').length;
 return {value:mission*120+growth*20+goal*3+(after.cleared-state.cleared)*12+thawed*6+delivered*6+specials*2+turn.frames.length,collected,ice,specials};
}return {value:mission*120+collected*3+ice*8+specials*2+(first.fired?1:0),collected,ice,specials};}
export function bestHint(state){if(state.status!=='playing')return null;let best=null;for(const pair of legalMoves(state.board)){const turn=applyMove(state,...pair),benefit=hintValue(state,turn);if(!best||benefit.value>best.value)best={pair,...benefit};}return best;}
export function recordStars(record,stage){if(!record)return 0;if(Number.isInteger(record.stars)&&record.stars>=1&&record.stars<=3)return record.stars;const total=stages[stage-1]?.moves,used=Number(record.moves);return Number.isFinite(total)&&Number.isFinite(used)&&used>=0&&used<=total?starsFor({stage,status:'won',moves:total-used}):1;}
