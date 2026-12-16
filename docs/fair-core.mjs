// The same deterministic round and replay rules run in the browser and ranking service.
import {createScorePuzzle,applyMove,legalMoves} from './puzzle-core.mjs';
export const modes=['daily','boss','season','endless'];
export const targets=[4,10,18,28,40];
export const passRewards=[15,20,30,40,60];
export const bossHP=100;
export function calendar(now=Date.now()){
 const d=new Date(now),day=Math.floor(now/86400000),week=Math.floor((day+3)/7);
 const season=d.getUTCFullYear()*4+Math.floor((d.getUTCMonth()+1)/3);
 return {day,week,season};
}
export function emptyFair(){
 return {v:1,day:0,week:0,season:0,credit:0,damage:0,xp:0,pass:0,stages:0,clears:0,best:0,
  daily:0,run:0,serial:0,returning:false,pet:1,decor:0,style:0,unlocked:1};
}
const int=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
export function validFair(f){
 return !!f&&f.v===1&&Object.keys(f).length===Object.keys(emptyFair()).length&&
  Object.keys(emptyFair()).every(k=>k==='returning'?typeof f[k]==='boolean':int(f[k]))&&
  f.damage<=bossHP&&f.pass<=targets.length&&f.stages<=4&&f.pet<=3&&f.decor<=3&&f.style<=3&&f.unlocked<=1023;
}
export function currentFair(wallet,now=Date.now()){
 const f={...(wallet.fair||emptyFair())},c=calendar(now);
 if(c.season>f.season)Object.assign(f,{season:c.season,xp:0,pass:0,stages:0});
 if(c.week>f.week)Object.assign(f,{week:c.week,damage:0});
 if(c.day>f.day)Object.assign(f,{day:c.day,daily:0,returning:f.returning||!!f.day&&c.day-f.day>=7});
 return f;
}
export function rewards(f,records){
 const won=Object.values(records);
 let flags=f.unlocked;
 if(f.clears>=1)flags|=2;
 if(f.damage>=bossHP)flags|=4;
 if(f.pass>=1)flags|=8;
 if(won.length>=5)flags|=16;
 if(f.best>=3)flags|=32;
 if(f.stages===4)flags|=64;
 if(won.filter(r=>r.stars===3).length>=10)flags|=128;
 if(records[80]?.stars===3)flags|=256;
 return flags;
}
export function roundKey(mode,f){
 return mode==='daily'?f.day:mode==='season'?f.season*10+Math.min(3,f.stages):
  mode==='boss'?f.week*100+f.damage:f.run;
}
export function startRound(mode,key){
 if(!modes.includes(mode)||!int(key))throw Error('Unknown round');
 const state=createScorePuzzle('fair1-'+mode+'-'+key,'free-v2');
 const stage=mode==='season'?key%10:0;
 const theme=mode==='boss'?Math.floor(key/100)%4:mode==='season'?Math.floor(key/10)%4:key%4;
 const moves=mode==='daily'?10:mode==='boss'?8:mode==='season'?10:Math.max(5,10-Math.floor(key/3));
 const goal=mode==='season'?[6,9,11,13][stage]:mode==='endless'?350+key*85:mode==='boss'?bossHP-key%100:0;
 return {state,mode,key,theme,goal,moves,progress:0,path:[],shield:[],marks:[],status:'playing'};
}
export function starAt(r){
 // A moving target follows the perimeter of the central 4 × 4.
 return [7,8,9,10,16,22,28,27,26,25,19,13][(r.key+r.path.length*(1+r.theme))%12];
}
export function pairs(r){
 if(r.status!=='playing')return [];
 const moves=legalMoves(r.state.board);
 const usable=moves.filter(pair=>pair.every(i=>!r.shield.includes(i)));
 return usable.length?usable:moves;
}
function attack(theme,n,star){
 const row=Math.floor(star/6),col=star%6;
 const tiles=Array.from({length:36},(_,i)=>i);
 return tiles.filter(i=>{
  const x=i%6,y=Math.floor(i/6);
  return [y===(row+2)%6,x===(col+3)%6,(x+y+n)%5===0,
   Math.abs(x-col)+Math.abs(y-row)===1][theme];
 });
}
export function advance(r,a,b){
 if(!Number.isInteger(a)||!Number.isInteger(b)||r.status!=='playing'||r.shield.includes(a)||r.shield.includes(b))return null;
 const turn=applyMove(r.state,a,b);
 if(!turn.valid)return null;
 const {frames,state}=turn,path=[...r.path,[a,b]],n=path.length;
 const landed=frames.some(f=>f.clear.includes(starAt(r)));
 const points=frames.reduce((sum,f)=>sum+f.clear.length,0);
 let progress=state.score;
 if(r.mode==='boss')progress=r.progress+1+Number(landed)*4+Math.min(4,frames.length-1);
 if(r.mode==='season')progress=r.progress+Number(landed)*2+Number(frames.some(f=>f.fired>0));
 const next={...r,state,path,progress,shield:[],marks:[],landed};
 if(r.mode!=='daily'&&progress>=r.goal)next.status='won';
 else if(n===r.moves)next.status=r.mode==='daily'||r.mode==='boss'?'won':'lost';
 if(next.status==='playing'&&r.mode!=='daily'){
  const period=r.mode==='endless'?Math.max(2,5-Math.floor(r.key/2)):3;
  if(n%period===period-1)next.marks=attack(r.theme,n,starAt(next));
  if(r.marks.length&&!landed){
   next.shield=r.marks;
   if(!legalMoves(state.board).some(pair=>pair.every(i=>!next.shield.includes(i))))next.shield=[];
  }
 }
 return {next,frames,points};
}
export function replay(mode,key,path){
 if(!Array.isArray(path)||path.length>10)return null;
 let r=startRound(mode,key);
 for(const move of path){
  if(!Array.isArray(move)||move.length!==2||!move.every(i=>Number.isInteger(i)&&i>=0&&i<36))return null;
  const step=advance(r,...move);
  if(!step)return null;
  r=step.next;
 }
 return r.status==='playing'?null:r;
}
export function bestMove(r){
 let best=-1,pick;
 for(const pair of pairs(r)){
  const {next}=advance(r,...pair);
  const score=next.progress*10000+next.state.score;
  if(score>best){pick=pair;best=score;}
 }
 return pick;
}
// Every reward and the progression that authorized it are a single wallet write.
export function updateFair(wallet,action,records={},now=Date.now()){
 const f=currentFair(wallet,now),reject={ok:false,value:wallet,reason:'stale'};
 let pay=0;
 f.unlocked=rewards(f,records);
 if(action.type==='round'){
  const {mode,key,path,serial}=action;
  if(f.serial!==serial||!modes.includes(mode)||key!==roundKey(mode,f))return reject;
  const r=replay(mode,key,path);
  if(!r)return reject;
  f.serial++;
  const win=r.status==='won';
  f.xp+=win?3:1;
  if(mode==='daily'){
   if(!f.daily)pay=20;
   f.daily=Math.max(f.daily,r.progress);
  }
  if(mode==='boss'){
   if(f.damage===bossHP)return reject;
   f.damage=Math.min(bossHP,f.damage+r.progress);
   if(f.damage===bossHP)pay=80;
  }
  if(mode==='season'&&win&&f.stages<4){f.stages++;pay=25;}
  if(mode==='endless'){
   f.run=win?f.run+1:0;
   f.best=Math.max(f.best,f.run);
  }
  if(win)f.clears++;
 }else if(action.type==='pass'){
  if(action.step!==f.pass||f.pass>=targets.length||f.xp<targets[f.pass])return reject;
  pay=passRewards[f.pass++];
 }else if(action.type==='return'){
  if(!f.returning)return reject;
  f.returning=false;pay=40;
 }else if(['style','pet','decor'].includes(action.type)){
  const offset={style:6,pet:0,decor:3}[action.type],id=action.id;
  if(!int(id)||id>3||id>0&&!(f.unlocked&(1<<(offset+id-1))))return reject;
  f[action.type]=id;
 }else if(action.type!=='visit')return reject;
 f.unlocked=rewards(f,records);
 f.credit+=pay;
 return {ok:true,value:{...wallet,fair:f,earned:wallet.earned+pay},pay};
}
