import {maleBasics,validCloset,validChoices} from './outfit-choices.mjs';
import {collectionOf,validCollection,validOutfit} from './collection-core.mjs';
import {validAppearance,starterOutfit,maleStarter} from './avatar-data.mjs';
import {validDyes} from './atelier-color.mjs';

export const modelOf=v=>v.body??'female';
export const models=['female','male'];
export function validRunway(v){
 if(!validChoices(v)||!validCloset(v.body,v.equipped,v.collection?.looks))return false;
 if(v.separate!==undefined&&v.separate!==true)return false;
 if(v.body!==undefined&&!models.includes(v.body))return false;
 if(v.stamps!==undefined&&(!Number.isSafeInteger(v.stamps?.last)||v.stamps.last<0||
    !Number.isSafeInteger(v.stamps.total)||v.stamps.total<1||v.stamps.total>v.stamps.last+1))return false;
 if(v.stamps?.credit!==undefined&&(!Number.isSafeInteger(v.stamps.credit)||v.stamps.credit<0||
    v.stamps.credit%10!==0||v.stamps.credit>v.stamps.total*10))return false;
 const p=v.partner;
 if(p===undefined)return true;
 return !!p && validCloset(p.body,p.equipped,p.looks)&&p.body===(modelOf(v)==='female'?'male':'female')&&
  validAppearance(p)&&validDyes(p.dyes)&&
  [0,1,2,3].includes(p.fabric)&&validOutfit(p.equipped,v.owned)&&
  validCollection({looks:p.looks,background:'studio',wish:null},v.owned);
}
export function currentModel(v){
 return {body:modelOf(v),skin:v.skin,face:v.face,eyeShape:v.eyeShape||'classic',equipped:{...v.equipped},dyes:{...v.dyes},
  fabric:v.fair?.style||0,looks:collectionOf(v).looks};
}
export function otherModel(v){
 if(v.partner)return v.partner;
 const male=modelOf(v)==='female';
 return {body:male?'male':'female',skin:v.skin,face:'smile',dyes:{},fabric:0,
  equipped:{...(male?maleStarter:starterOutfit)},looks:Array(6).fill(null)};
}
export function changeModel(v,body){
 if(!models.includes(body))return {ok:false,reason:'invalid',value:v};
 if(body===modelOf(v))return {ok:true,value:v};
 const {looks,fabric,...next}=otherModel(v);
 const result={...v,...next,eyeShape:next.eyeShape||'classic',partner:currentModel(v),collection:{...collectionOf(v),looks},
  separate:true,owned:[...new Set([...v.owned,...maleBasics])]};
 if(v.fair)result.fair={...v.fair,style:fabric&&v.fair.unlocked&(1<<(5+fabric))?fabric:0};
 return {ok:true,value:result};
}
// Pair any two of the saved outfits, including two looks on the same model.
export function runwayLooks(v){
 return [currentModel(v),otherModel(v)].flatMap(model=>{
  const {looks,...base}=model;
  return [base,...looks.map((look,i)=>look&&{...look,body:model.body,slot:i+1}).filter(Boolean)];
 });
}
const themes=[
 ['picnic','봄 소풍','Spring picnic','top',4,'shoes',3],
 ['library','한밤의 도서관','Midnight library','hair',0,'top',7],
 ['sea','바닷가 산책','Seaside stroll','top',8,'bottom',3],
 ['concert','별빛 콘서트','Starlight concert','tips',6,'shoes',0],
 ['cafe','카페에서 만나요','Café date','hair',1,'bottom',2],
 ['garden','비밀 정원','Secret garden','top',10,'eyes',9],
 ['parade','주말 퍼레이드','Weekend parade','top',5,'shoes',11]
];
export function dressCode(v,now=Date.now()){
 const day=Math.floor(now/86400000);
 const [id,ko,en,a,x,b,y]=themes[day%themes.length];
 const rules=[[a,x],[b,y]].map(([slot,index])=>({slot,index,met:v.dyes?.[slot]===index}));
 return {id,day,ko,en,rules,ready:rules.every(r=>r.met),complete:v.stamps?.last>=day};
}
export function stampOutfit(v,day,now=Date.now()){
 const code=dressCode(v,now);
 if(day!==code.day||code.complete||!code.ready)return {ok:false,reason:'changed',value:v};
 // Past stamps predate the bonus. Credit only newly completed shows.
 return {ok:true,value:{...v,earned:v.earned+10,stamps:{last:day,total:(v.stamps?.total||0)+1,
  credit:(v.stamps?.credit||0)+10}}};
}
