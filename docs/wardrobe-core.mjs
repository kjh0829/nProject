import {avatarItems,longHair,avatarThemes,nocturne,runwayHair} from './avatar-data.mjs';
import {editions,editionItems} from './editions.mjs';
import {chapters} from './campaign.mjs';
import {milestones,starTargets} from './stage-prizes.mjs';
import {msg} from './locale.mjs';

export const catalog=[...avatarItems,...longHair,...editionItems,...nocturne,...runwayHair];
const waltz={id:'nocturne',name:msg('밤의 왈츠'),color:'#8572bb',prices:nocturne.slice(0,3).map(i=>i.price)};
export const setSlots=['top','bottom','shoes'];
export const wardrobeSets=[...avatarThemes,...editions,waltz].map(set=>{
 const pieces=catalog.filter(i=>(i.edition||i.theme)===set.id&&setSlots.includes(i.slot)&&!['gold','runway','spotlight'].includes(i.reward));
 return {...set,pieces,patch:Object.fromEntries(pieces.map(i=>[i.slot,i.id])),
  chapter:chapters.find(c=>c.id===set.id)};
});
export function collectionCount(set,owned){
 return set.pieces.filter(i=>owned.includes(i.id)).length;
}
export function rewardStatus(item,progress){
 if(!item.reward)return null;
 const region=chapters.find(c=>c.id===item.edition);
 // An older or partially cached journey catalog may omit this edition.
 if(!region)return {ready:false,region:{id:'',name:msg('스테이지')},label:msg('지역 정보를 불러올 수 없어요.')};
 const m=milestones(region.id,progress);
 const target=starTargets[item.reward];
 const cleared=region.levelIds.filter(id=>progress.records[id]).length;
 return {ready:m[item.reward],region,
  label:m[item.reward]?msg('무료로 받기'):target?'★ '+m.stars+'/'+target:msg('완주 {0}/{1}',cleared,region.levelIds.length)};
}
export function visibleItems({value,tab,slot,filter,group,favoritesOnly,query,sort,balance}){
 const favorites=value.collection?.favorites||[];
 const items=catalog.filter(i=>{
  if(i.slot!==slot||value.owned.includes(i.id)!==(tab==='wardrobe'))return false;
  if(group&&(i.edition||i.theme||'classic')!==group)return false;
  if(favoritesOnly&&!favorites.includes(i.id))return false;
  if(tab==='shop'&&filter==='affordable'&&(i.reward||i.price>balance))return false;
  if(tab==='shop'&&filter==='rewards'&&!i.reward)return false;
  return i.name.toLowerCase().includes(query.trim().toLowerCase());
 });
 const order={'price-up':(a,b)=>a.price-b.price,'price-down':(a,b)=>b.price-a.price,
  name:(a,b)=>a.name.localeCompare(b.name)};
 const rank=i=>value.equipped[slot]===i.id?0:favorites.includes(i.id)?1:2;
 return items.sort((a,b)=>Number(value.equipped[slot]===b.id)-Number(value.equipped[slot]===a.id)||
  (order[sort]?.(a,b)??rank(a)-rank(b)));
}
