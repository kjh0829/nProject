import {salePrice} from './collection-core.mjs';
import {themePieces} from './theme-pieces.mjs';
import {themedItems,designId,regularId,owns,avatarItems,longHair,avatarThemes,nocturne,runwayHair,mensItems,itemById} from './avatar-data.mjs';
import {editions,editionItems} from './editions.mjs';
import {chapters} from './campaign.mjs';
import {milestones,starTargets} from './stage-prizes.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {isFor,forBody} from './menswear.mjs';
import {language,msg} from './locale.mjs';

export const catalog=[...avatarItems,...longHair,...editionItems,...nocturne,...runwayHair,...mensItems,...themePieces];
export const wearables=[...catalog,...themedItems];
// Shuffle and pinned styling use the same eligible clothes. Only a free
// shuffle can opt in to shop items. Suggestions compare base cuts directly.
export const mixPool=(value,withShop=false,items=wearables)=>items.filter(i=>
 isFor(i,value.body)&&(owns(value.owned,i.id)||withShop&&!i.reward&&!i.box));
// The short label shown on a phone must remain searchable, and must
// never replace another garment's official name.
const officialNames=new Set(wearables.map(i=>i.name));
export function cardName(item){
 const brief=language==='ko'?item.name.replace(' 런웨이 ',' '):item.name;
 return officialNames.has(brief)?item.name:brief;
}
export const garmentQuery=text=>text.trim().replace(/\s+/g,' ').toLowerCase();
const terms=new Map(wearables.map(i=>[i.id,[...new Set([i.name,i.legacyName,cardName(i)].filter(Boolean))].map(garmentQuery)]));
export const matchesItem=(item,term)=>!term||terms.get(item.id).some(name=>name.includes(term));
export const designPatch=(patch,themed)=>Object.fromEntries(Object.entries(patch).map(([slot,id])=>[slot,designId(id,themed)]));
const waltz={id:'nocturne',name:msg('밤의 왈츠'),color:'#8572bb',prices:nocturne.slice(0,3).map(i=>i.price)};
export const setSlots=['top','bottom','shoes'];
export const wardrobeSets=[...avatarThemes,...editions,waltz].map(set=>{
 const pieces=catalog.filter(i=>!i.box&&!i.body&&(i.edition||i.theme)===set.id&&setSlots.includes(i.slot)&&!['gold','runway','spotlight'].includes(i.reward));
 return {...set,pieces,patch:Object.fromEntries(pieces.map(i=>[i.slot,i.id])),
  chapter:chapters.find(c=>c.id===set.id)};
});
const mensSets=wardrobeSets.map(set=>{
 const pieces=set.pieces.map(it=>itemById(forBody(it,'male')));
 return {...set,pieces,patch:Object.fromEntries(pieces.map(i=>[i.slot,i.id]))};
});
export const setsFor=value=>value.body==='male'?mensSets:wardrobeSets;
export function activeItem(item,value){
 const original=item?.regular?itemById(item.regular):item;
 return itemById(designId(forBody(original,value.body),!!item?.regular));
}
export function availableGifts(value,progress){
 return catalog.filter(i=>i.reward&&isFor(i,value.body)&&!value.owned.includes(i.id)&&rewardStatus(i,progress,value).ready);
}
export function collectionCount(set,owned){
 return set.pieces.filter(i=>owned.includes(i.id)).length;
}
// Themed variants and dyes share ownership with their base item. Choosing one
// cut spends a single regional entitlement, even if both cuts are owned later.
export function wardrobeSummary(wallet,progress,both=false){
 const owned=new Set(wallet.owned);
 const visible=both?catalog:catalog.filter(item=>isFor(item,wallet.body));
 const regions=new Map(chapters.map(c=>[c.id,milestones(c.id,progress)]));
 const prizes=catalog.filter(item=>item.reward&&!item.body);
 const picked=prizes.filter(item=>chosenPiece(wallet,item)).length;
 const ready=prizes.filter(item=>regions.get(item.edition)?.[item.reward]&&!chosenPiece(wallet,item)).length;
 return {total:visible.length,owned:visible.filter(item=>owned.has(item.id)).length,
  choices:prizes.length,picked,ready};
}
// A shop collection credits six slots across both models. This does not
// change a cut's ownership or the three matching pieces in the set album.
const themeHair={blossom:'hair-cloud',coast:'hair-dandy',starlit:'hair-shadow',forest:'hair-wolf',cafe:'hair-comma'};
const collections=new Map(avatarThemes.map(({id})=>[id,
 ['top','bottom','shoes','hat','acc','hair'].map(part=>{
  const first=itemById(part+'-'+id);
  const other=part==='hair'?themeHair[id]:forBody(first,'male');
  return [first.id,other];
 })
]));
export function collectionMission(theme,wallet){
 const slots=collections.get(theme);
 if(!slots)return null;
 const missing=slots.filter(pair=>!pair.some(id=>wallet.owned.includes(id)))
  .map(pair=>pair[Number(wallet.body==='male')]);
 return {goal:slots.length,n:slots.length-missing.length,missing};
}
export const matchesShopTheme=(item,theme)=>item.theme===theme||themeHair[theme]===item.id;
export function rewardStatus(item,progress,value){
 if(!item.reward)return null;
 const region=chapters.find(c=>c.id===item.edition);
 // An older or partially cached journey catalog may omit this edition.
 if(!region)return {ready:false,region:{id:'',name:msg('스테이지')},label:msg('지역 정보를 불러올 수 없어요.')};
 if(value&&!owns(value.owned,item.id)&&chosenPiece(value,item)){
  return {ready:false,claimed:true,region,label:item.body==='male'?(language==='en'?'Women’s claimed':'여성복 수령 완료'):(language==='en'?'Men’s claimed':'남성복 수령 완료')};
 }
 const m=milestones(region.id,progress);
 const target=starTargets[item.reward];
 const cleared=region.levelIds.filter(id=>progress.records[id]).length;
 return {ready:m[item.reward],region,
  label:m[item.reward]?(language==='en'?'Choose a style':'보상 선택'):target?'★ '+m.stars+'/'+target:msg('완주 {0}/{1}',cleared,region.levelIds.length)};
}
// Shared hats and pins count in either model's slots. The alternate cut
// and its base garment use the same ownership and acquisition record.
export function savedPieces(value){
 const looks=[...(value.collection?.looks||[]),...(value.partner?.looks||[])];
 return new Set(looks.flatMap(look=>Object.values(look?.equipped||{}).filter(Boolean).map(regularId)));
}
export const hasRegionPin=(value,id)=>!!id&&themePieces.some(i=>
 i.slot==='accessory'&&i.box===id&&value.owned.includes(i.id));
export function visibleItems({value,tab,slot,filter,group,favoritesOnly,query,sort,balance,themed=false,acquired=globalThis.runway?.acquired}){
 const favorites=value.collection?.favorites||[];
 const saved=tab==='wardrobe'&&sort==='unused'?savedPieces(value):null;
 const term=garmentQuery(query);
 // Keep a shared piece accessible when its set uses the original cut.
 const source=themed&&setSlots.includes(slot)&&group!=='classic'
  ?group?catalog.filter(i=>i.edition===group||i.theme===group).map(i=>itemById(designId(i.id,true))):themedItems
  :catalog;
 const items=source.filter(i=>{
  if(tab==='shop'&&(i.box||salePrice(i)===null))return false;
  if(!isFor(i,value.body)||i.slot!==slot||owns(value.owned,i.id)!==(tab==='wardrobe'))return false;
  if(group&&(i.edition||i.theme||i.box||'classic')!==group&&themeHair[group]!==i.id)return false;
  if(saved?.has(regularId(i.id)))return false;
  if(favoritesOnly&&!favorites.includes(i.id))return false;
  if(tab==='shop'&&filter==='affordable'&&(i.reward||salePrice(i)>balance))return false;
  if(tab==='shop'&&filter==='rewards'&&!i.reward)return false;
  return matchesItem(i,term);
 });
 // Missing timestamps stay at the end in catalogue order. In particular,
 // a newly imported legacy wallet does not imply a new purchase today.
 if(tab==='wardrobe'&&sort==='recent'){
  const date=item=>acquired?.[regularId(item.id)]||0;
  return items.sort((a,b)=>date(b)-date(a));
 }
 // Challenge rewards cost no points but cannot be bought for 0 P.
 const byPrice=(a,b,direction)=>{
  if(tab==='shop'&&(a.reward||b.reward))return Number(!!a.reward)-Number(!!b.reward);
  return direction*(salePrice(a)-salePrice(b));
 };
 const order={'price-up':(a,b)=>byPrice(a,b,1),'price-down':(a,b)=>byPrice(a,b,-1),
  name:(a,b)=>a.name.localeCompare(b.name)};
 const rank=i=>tab==='shop'&&salePrice(i)<i.price?0:favorites.includes(i.id)?1:2;
 return items.sort((a,b)=>Number(value.equipped[slot]===b.id)-Number(value.equipped[slot]===a.id)||
  (order[sort]?.(a,b)??rank(a)-rank(b)));
}
