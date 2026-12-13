import {msg} from './locale.mjs';
import {regions} from './journey-content/expansion.mjs';

const starters=[
 ['citrus-lane','귤빛 골목','귤빛','#f68736'],
 ['glass-garden','유리 온실','새잎','#43aa7e'],
 ['starlight-station','밤하늘 정거장','별빛','#685bc6'],
 ['prism-workshop','프리즘 공방','프리즘','#dc7cb9']
].map(([id,name,motif,color])=>({id,name:msg(name),motif:msg(motif),color}));
export const boutiques=[
 ['rose-silk','장미 비단','#e55e92','petals',[300,300,300],1],
 ['deep-sea','심해 산책','#23869b','waves',[350,325,300],3],
 ['ice-crystal','얼음 결정','#79b8ea','snow',[400,350,300],2],
 ['prism-light','오색 유리','#9374d9','prism',[450,350,325],5],
 ['night-sky','은하수','#34479d','stars',[500,400,300],7]
].map(([id,title,color,effect,prices,cut],pattern)=>({id,name:msg(title),motif:msg(title),color,effect,prices,cut,pattern}));
export const editions=[...starters,...regions,...boutiques];
const sets=[
 ['mint','check','canvas'],['blossom','blossom','blossom'],['night','starlit','star'],
 ['coral','coast','coast'],['coast','lilac','lilac'],['forest','forest','forest'],
 ['cafe','cafe','red'],['starlit','check','starlit']
];
const effects=['petals','leaves','stars','prism','waves','petals','snow','stars',
 'stars','stars','leaves','leaves','waves','petals','snow','prism','petals','stars','leaves','leaves'];
export const editionItems=editions.flatMap(({id,motif,color,prices,cut,pattern,effect},n)=>{
 const [top,bottom,shoe]=sets[cut??n%sets.length];
 const entry=(key,slot,base,name,price=0)=>({
  id:id+'-'+key,slot,base:slot+'-'+base,name:msg(name,motif),price,
  edition:id,color,pattern:pattern??n%5,effect:effect??effects[n%effects.length],reward:prices?null:key
 });
 const look=[
  entry('top','top',top,'{0} 상의',prices?.[0]),
  entry('skirt','bottom',bottom,'{0} 하의',prices?.[1]),
  entry('shoe','shoes',shoe,'{0} 슈즈',prices?.[2])
 ];
 if(!prices)look.push(entry('gold','top','starlit','{0} 금빛 재킷'));
 return look;
});
export const editionById=id=>editionItems.find(item=>item.id===id);

const classic={
 blossom:['petals','#ed739a'],coast:['waves','#1796bc'],starlit:['stars','#6660ba'],
 forest:['leaves','#428659'],cafe:['prism','#a35d38']
};
const marks={petals:'✿',waves:'≈',stars:'✦',leaves:'❧',snow:'❄',prism:'◆'};
export function outfitEffect(outfit){
 const parts=['top','bottom','shoes'].map(slot=>{
  const id=outfit[slot],item=editionById(id);
  if(item)return item;
  const edition=id?.split('-')[1],pair=classic[edition];
  return pair?{edition,effect:pair[0],color:pair[1]}:null;
 });
 const first=parts.find(Boolean);
 if(!first)return null;
 const full=parts.every(p=>p?.edition===first.edition);
 const chapter=full&&first.reward?editions.findIndex(set=>set.id===first.edition):-1;
 const motif=chapter<0?null:['🍊','🌱','✦','◆'][chapter]||editions[chapter].icon;
 return {symbol:marks[first.effect],color:first.color,full,guardian:chapter<0?null:chapter,motif};
}
