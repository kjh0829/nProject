import {guardDialog} from './dialog-back.mjs';
import {scenery} from './landscape.mjs';
import {confirmAction} from './confirm-action.mjs';
import {targetFor} from './debut.mjs';
import {setOutfitTarget} from './avatar-store.mjs';
import {notifyPlay} from './journey-play.mjs';
import {chooseRewards,showPrizeLook} from './reward-choice.mjs';
import {choiceKey} from './outfit-choices.mjs';
import {isFor} from './menswear.mjs';
import {mountAppearance} from './fitting-appearance.mjs';
import {mountStudio,updateStudio} from './runway-studio.mjs';
import {switchModel} from './avatar-store.mjs';
import {openMix,detailFrame} from './mix-room.mjs';
import {trouserFitLabel} from './avatar-garment-fit.mjs?v=2';
import {earningLabel,openEarnings,rememberPreview,recalledPreview,freePlayRange} from './earn.mjs';
import {mountRack} from './rack-pages.mjs';
import {openPanel,availableGifts,initialWallet,expressionFrame} from './fitting-tools.mjs';
import {guardianPortrait} from './guardian.mjs';
import {runwayTrim} from './runway-motifs.mjs';
import {outfitEffect} from './editions.mjs';
import {catalog,cardName,garmentQuery,matchesItem,designPatch,wardrobeSets,setsFor,activeItem,setSlots,collectionCount,rewardStatus,visibleItems} from './wardrobe-core.mjs';
import {language,msg, formatLocale} from './locale.mjs';
import {grade} from './style-code.mjs';
import {collectionOf,salePrice,weeklyWishPrice,outfitPrice,regionPrizes,unlockedPrizes} from './collection-core.mjs';
import {readJourney} from './journey-saves.mjs';
import {currentLevel,journeyLevels,nextJourneyLevel,stageNumber} from './campaign.mjs';
import {stageEntry} from './stage-entry.mjs';
import {owns,regularId,designId,avatarSlots,itemById} from './avatar-data.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {changeModel,modelOf} from './runway-core.mjs';
import {studioAppearance,saveStudioLook,previewDyes} from './studio-look.mjs';
import {hasRegionPin} from './wardrobe-core.mjs';
import {readAvatar as readWallet,wearPrize,purchaseAndWearAvatar,claimWardrobeRewards,toggleFavorite,setAvatarLook,setAvatarWish,saveLook,loadLook,setAvatarBackground} from './avatar-store.mjs';
import {renderAvatar,hasAvatarPreview,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {refreshAvatarBadges} from './avatar-rewards.mjs?canvas=studio-wrap-v21';

const $=id=>document.getElementById(id);
const picker=$('edition-picker'), grid=$('avatar-items');
let tab='wardrobe',slot='top',draft={},selected=null,pose='idle',busy=false,ready=false;
let comparing=false,detail=false,themed=false,zoomView='full';
let mirrorPose='idle',replay=0;
// Keep an explicit camera choice while comparing items of the same type.
let manualCamera=null;
let albumOrigin=null,originalColors=false;
// Only this mirror sees a different model or trial color. The rest of the
// game, including the wallet and the current outfit in photos, stays live.
let fitting=null;
function readAvatar(){
 const wallet=readWallet();
 if(fitting?.body&&modelOf(wallet.value)!==fitting.body){
  wallet.value=changeModel(wallet.value,fitting.body).value;
 }
 return wallet;
}
function dressed(v,outfit){
 if(!fitting)return v;
 const {dyes,skin,face,eyeShape,fabric}=fitting;
 return {...v,skin:skin??v.skin,face:face??v.face,eyeShape:eyeShape??v.eyeShape,dyes:previewDyes(v.dyes,dyes,fitting.targets,outfit||{...v.equipped,...draft}),
  fair:fabric===undefined?v.fair:{...v.fair,style:fabric}};
}
function displayModel(v){
 const model=dressed(v);
 return originalColors?originalOutfit(model):model;
}
export function photoPreview(){
 if(!globalThis.runway||document.body.dataset.view!=='avatar'||comparing||
    !(fitting||originalColors||Object.keys(draft).length))return null;
 const v=readAvatar().value;
 return {...studioAppearance(displayModel(v)),equipped:{...v.equipped,...draft}};
}
function resetLink(){
 if(location.hash.startsWith('#avatar?')&&location.hash.includes('item='))history.replaceState(history.state,'','#avatar');
}
function snapshotRack(){
 return {tab,slot,themed,filter,favoritesOnly,group:picker.value,search:$('avatar-search').value,sort:$('avatar-sort').value,
  selected,draft:{...draft},manualCamera,detail,originalColors,fitting,first:grid.querySelector('[data-avatar-item]')?.dataset.avatarItem};
}
let restoreFirst;
function restoreRack(state){
 ({tab,slot,themed,filter,favoritesOnly,selected,manualCamera,detail,originalColors}=state);
 draft={...state.draft};fitting=state.fitting||null;
 picker.value=state.group;$('avatar-search').value=state.search;$('avatar-sort').value=state.sort;
 comparing=false;reveal=false;restoreFirst=state.first;
}
function originalOutfit(v){
 if(slot==='hair'){
  const {hair,tips,fade,...dyes}=v.dyes||{};
  return {...v,dyes};
 }
 const {top,bottom,shoes,...dyes}=v.dyes||{};
 return {...v,dyes,fair:v.fair?{...v.fair,style:0}:v.fair};
}
const hasHairDye=v=>v.dyes?.hair!==undefined||v.dyes?.tips!==undefined;
const customColors=(v,part=slot)=>part==='hair'?hasHairDye(v):setSlots.some(s=>v.dyes?.[s]!==undefined)||!!v.fair?.style;
function favoriteSelection(){
 const piece=itemById(selected);
 return piece?.slot===slot?piece:itemById(draft[slot]);
}
function toggleFavoriteSelection(){
 const piece=favoriteSelection();
 if(!piece)return;
 const saved=collectionOf(readAvatar().value).favorites?.includes(piece.id);
 return mutate(()=>toggleFavorite(piece.id),saved?msg('즐겨찾기에서 뺐어요.'):msg('즐겨찾기에 추가했어요.'));
}
const designs=document.createElement('div');
designs.className='rack-designs';
designs.setAttribute('role','group');
designs.setAttribute('aria-label',language==='en'?'Clothing design':'의상 디자인');
$('avatar-list-title').after(designs);
for(const mode of [false,true]){
 const b=document.createElement('button');
 b.type='button';
 b.dataset.design=mode?'theme':'regular';
 b.textContent=mode?(language==='en'?'Theme':'테마'):(language==='en'?'Regular':'일반');
 b.onclick=()=>{
  if(busy||themed===mode)return;
  checkpoint();
  themed=mode;
  // When comparing a set, change only its pieces. A mixed outfit keeps
  // the other slots exactly as chosen, including their individual designs.
  const outfit={...readAvatar().value.equipped,...draft};
  const set=currentSet();
  const whole=slot==='top'&&set?.pieces.every(i=>draft[i.slot]===designId(i.id,!mode));
  for(const part of whole?setSlots:[slot]){
   const id=designId(outfit[part],themed);
   if(id!==outfit[part])draft[part]=id;
  }
  selected=draft[slot]||null;
  browse();
 };
 designs.append(b);
}
const undo=[];
let expandedOrigin=null;
let currentBody,linkedChoice,shelf;
const previewKey=()=>currentBody==='male'?'runway-fitting-shelf-men-v1':'runway-fitting-shelf-v1';
function readPreview(){
 try{
  const parsed=JSON.parse(sessionStorage.getItem(previewKey()));
  if(parsed&&Object.keys(parsed).length===avatarSlots.length&&avatarSlots.every(({id})=>{
   const item=itemById(parsed[id]);
   return item?.slot===id&&isFor(item,currentBody)||parsed[id]===null&&['hat','accessory'].includes(id);
  }))return parsed;
 }catch{}
 return null;
}
function keepPreview(outfit){
 shelf=outfit;
 try{
  if(shelf)sessionStorage.setItem(previewKey(),JSON.stringify(shelf));
  else sessionStorage.removeItem(previewKey());
 }catch{}
}
function checkpoint(){
 // Undo clothing changes, never a camera choice made afterwards.
 undo.push(pages?{...snapshotRack(),albumOrigin}:{draft:{...draft},selected,tab,slot,themed});
 if(undo.length>20)undo.shift();
 comparing=false;
}
function resetTools(){
 manualCamera=null;albumOrigin=null;originalColors=false;
 comparing=detail=false;undo.length=0;
}
function previewOutfit(outfit){
 if(!outfit||busy)return;
 checkpoint();resetFilters();
 const v=readAvatar().value;
 draft=Object.fromEntries(Object.entries(outfit).filter(([k,id])=>v.equipped[k]!==id));
 const pending=Object.values(draft).find(id=>id&&!owns(v.owned,id));
 selected=pending||Object.values(draft).find(Boolean)||null;
 slot=itemById(selected)?.slot||'top';
 themed=!!itemById(draft[slot])?.regular;
 tab=pending?'shop':'wardrobe';detail=false;reveal=true;
 browse();revealRack();
}
mountStudio(async body=>{
 const result=await mutate(()=>switchModel(body),msg('캐릭터를 바꿨어요.'),true);
 if(result?.ok){
  slot='top';render();
  const tabButton=document.querySelector('[data-avatar-tab="wardrobe"]');
  if(tabButton){
   tabButton.classList.add('model-ready');
   setTimeout(()=>tabButton.classList.remove('model-ready'),1800);
  }
 }
});
$('mix-dye').onclick=()=>{
 const v=readAvatar().value,model=displayModel(v),outfit={...v.equipped,...draft};
 openMix('dye',outfit,slot,null,globalThis.runway?{
  value:model,
  onDraft(dyes){
   checkpoint();
   fitting={...fitting,body:modelOf(model),dyes,targets:{...outfit},fabric:model.fair?.style||0};
   originalColors=false;render();
   say(labels('시착 색이에요. 코디 저장으로 남길 수 있어요.','Preview color · Save it with a look.'));
  },
  onSaved(){
   fitting=fitting?.skin?{...fitting,dyes:undefined}:null;
   originalColors=false;render();
  }
 }:{});
};
$('mix-random').onclick=()=>{
 const value=displayModel(readAvatar().value);
 openMix('shuffle',{...value.equipped,...draft},slot,previewOutfit,{value});
};
function stageLook(look,part,action){
 if(busy||!pages||document.body.dataset.view!=='avatar')return;
 const current=readWallet().value;
 const model=changeModel(current,look.body);
 if(!model.ok||!look.equipped||!avatarSlots.every(({id})=>{
  const piece=look.equipped[id];
  return piece===null&&['hat','accessory'].includes(id)||
   itemById(piece)?.slot===id&&isFor(itemById(piece),look.body)&&owns(model.value.owned,piece);
 })){
  say(labels('이 옷을 보유하고 있는지 확인해 주세요.','Check ownership to try on this look.'));
  return;
 }
 resetTools();resetLink();resetFilters();
 fitting={body:look.body,dyes:{...look.dyes},fabric:look.fabric,skin:look.skin,face:look.face,eyeShape:look.eyeShape};
 draft=Object.fromEntries(avatarSlots.map(({id})=>[id,look.equipped[id]]));
 tab='wardrobe';slot=part||'top';selected=draft[slot];
 themed=!!itemById(selected)?.regular;reveal=true;
 browse();
 if(action==='dye')$('mix-dye').click();
 if(action==='save')openSavePanel();
}
function openSavePanel(){
 openPanel('collection-looks');
 if(!savingLook)lookModes.querySelector('[data-look-mode="save"]').click();
}
window.addEventListener('teum-try-cover',e=>stageLook(e.detail,'top','preview'));
window.addEventListener('teum-style-pick',({detail:pick})=>{
 stageLook({...pick,equipped:pick.outfit},pick.part,pick.action);
});
$('avatar-before').onclick=()=>{comparing=!comparing;render();};
$('avatar-preview-label').onclick=()=>{manualCamera=slot;detail=!detail;render();};
$('avatar-resume').onclick=()=>previewOutfit(shelf);
$('avatar-undo').setAttribute('aria-label',msg('이전 선택으로 되돌리기'));
$('avatar-undo').onclick=()=>{
 const previous=undo.pop();
 if(!previous)return;
 if(pages){
  restoreRack({...previous,manualCamera,detail:previous.slot===slot&&detail});
  albumOrigin=previous.albumOrigin;
  browse();return;
 }
 if(previous.slot!==slot)detail=false;
 ({draft,selected,tab,slot,themed}=previous);
 comparing=false;resetFilters();browse();
};
window.addEventListener('teum-game-restored',()=>{fitting=null;keepPreview(null);resetTools();draft={};selected=null;});
let filter='all',favoritesOnly=false,reveal=false;
const say=(text,purchase=false)=>{
 $('avatar-status').classList.toggle('purchase-saved',purchase);
 $('avatar-status').textContent=text;$('fitting-message').textContent=text;
};
const checkingPurchase=()=>labels('구매 확인 중…','Checking purchase…');
const checkAgain=()=>labels('구매 다시 확인','Check purchase');
const purchaseResult={
 checking:()=>labels('연결 후 구매 내역을 확인할게요.','We’ll check your purchase when connected.'),
 unconfirmed:()=>labels('구매가 확인되지 않았어요. 잔액과 보유 의상을 확인해 주세요.','Purchase not confirmed. Check your balance and wardrobe.'),
 owned:()=>labels('이미 보유한 의상이에요. 옷장에서 확인해 주세요.','Already owned. Check your closet.')
};
window.addEventListener('runway-purchase-checking',()=>{render();say(checkingPurchase());});
window.addEventListener('runway-purchase-checked',({detail:result})=>{
 render();
 if(document.body.dataset.view!=='avatar')return;
 if(result.ok)say(labels('구매 확인 완료 · 잔액 ','Purchase confirmed · Balance ')+avatarBalance(result.value)+' P',true);
 else say(purchaseResult[result.reason]?.()||purchaseResult.unconfirmed());
});
export const currentSelection=()=>document.body.dataset.view==='avatar'&&Object.keys(draft).length?{...draft}:null;
export const showGifts=()=>{
 const gifts=availableGifts(readAvatar().value,readJourney().value);
 if(!gifts.length){
  if(globalThis.runway)say('지금 선택할 수 있는 지역 의상이 없어요.');
  return;
 }
 resetFilters();themed=false;detail=false;filter='claim';tab='shop';slot=gifts[0].slot;
 browse();
};
$('unclaimed').onclick=showGifts;
$('rack-toggle').onclick=()=>{
 const open=grid.classList.toggle('expanded');
 $('rack-toggle').setAttribute('aria-pressed',String(open));
 $('rack-toggle').title=$('rack-toggle').textContent=open?msg('한 줄 보기'):msg('전체 보기');
 grid.scrollLeft=grid.scrollTop=0;
};
const currentSet=(id=picker.value)=>setsFor(readAvatar().value).find(s=>s.id===id);
const setOptions=new Map();
picker.append(new Option('',''),new Option(msg('기본 컬렉션'),'classic'));
for(const [title,sets] of [
 [msg('테마 세트'),wardrobeSets.filter(s=>!s.prices&&!s.chapter)],
 [msg('포인트 세트'),wardrobeSets.filter(s=>s.prices)],
 [msg('지역 한정 의상'),wardrobeSets.filter(s=>s.chapter)]
]){
 const group=document.createElement('optgroup');
 group.label=title;
 for(const set of sets){
  const option=new Option(set.name,set.id);
  setOptions.set(set.id,option);
  group.append(option);
 }
 picker.append(group);
}
function clearPreview(){
 for(const id of ['avatar-stage','avatar-zoom-stage','avatar-items'])releaseAvatar($(id));
}
// Keep one set of live controls. The collection picker returns to its row
// once the sheet closes, and the claim shortcut stays available in the rack.
const filterSheet=document.createElement('dialog'),availability=$('avatar-availability');
const filterPanel=$('avatar-shop-filters'),filterButton=$('filter-toggle');
const labels=(ko,en)=>language==='en'?en:ko;
filterSheet.id='rack-filters';
filterSheet.setAttribute('aria-labelledby','rack-filter-title');
filterSheet.innerHTML=`<div class="sheet-head"><h2 id="rack-filter-title">${msg('검색·필터')}</h2>
 <button type="button" aria-label="${labels('닫기','Close')}" autofocus>×</button></div>
 <div class="filter-actions"><button type="button" id="rack-reset">${msg('필터 초기화')}</button>
 <button type="button" id="rack-apply" class="panel-icon"></button></div>`;
$('avatar').append(filterSheet);
filterButton.setAttribute('aria-controls',filterSheet.id);
filterButton.setAttribute('aria-haspopup','dialog');
const pages=globalThis.runway?mountRack(render,{
 weeklySale(){
  // Keep an existing fitting intact when changing the rack's filter.
  const theme=globalThis.runway?.pricing?.themeId;
  if(!theme||!setOptions.has(theme))return;
  const clear=tab==='shop'&&picker.value===theme;
  tab='shop';
  resetFilters();
  if(!clear){picker.value=theme;slot='top';}
  browse();
 },
 clearFilter(){
  // A set already being worn has no checkout bar. Its chip still leads back.
  if(albumOrigin&&$('avatar-item-detail').hidden){cancelPreview();return;}
  resetFilters();browse();
 },
 toggleColor(){originalColors=!originalColors;comparing=false;say('');render();},
 toggleHeart:toggleFavoriteSelection
}):null;
const filterTag=document.createElement('span');
filterTag.className='filter-tag';
if(pages)filterSheet.querySelector('.rack-scroll').append(filterTag);else filterButton.before(filterTag);
function showFilterState(){
 const open=!filterPanel.hidden;
 const toggle=filterButton;
 const active=filter!=='all'||favoritesOnly||picker.value||$('avatar-search').value.trim()||$('avatar-sort').value!=='catalog';
 availability.hidden=tab!=='shop'||(!open&&filter!=='claim');
 toggle.classList.toggle('filtered',!!active);
 toggle.textContent=filter==='affordable'?msg('구매 가능'):filter==='rewards'?(language==='en'?'Rewards':msg('도전 보상')):msg('필터');
 const applied=[favoritesOnly&&msg('즐겨찾기'),filter!=='all'&&availability.querySelector('[data-availability="'+filter+'"]').textContent,
  $('avatar-search').value.trim(),picker.value&&picker.selectedOptions[0]?.textContent,
  $('avatar-sort').value!=='catalog'&&$('avatar-sort').selectedOptions[0].textContent].filter(Boolean).join(' · ');
 filterTag.hidden=!active||filter==='claim';
 filterTag.textContent=applied;
 if(pages){
  const set=currentSet();
  const narrow=filter!=='claim'&&!!(filter==='rewards'||set?.chapter||set?.prices);
  pages.filter(set?.name||applied.split(' · ')[0]||'',narrow);
 }
 toggle.title=msg('검색·필터')+(applied?' · '+applied:'');
 toggle.setAttribute('aria-label',toggle.title);
}
function filters(open){
 filterPanel.hidden=!open;
 picker.hidden=!open&&!currentSet();
 filterButton.setAttribute('aria-expanded',String(open));
 if(open){
  if(pages)filterSheet.querySelector('.rack-scroll').append(availability,picker,filterPanel,$('edition-set'),$('set-progress'));
  else filterSheet.querySelector('.filter-actions').before(availability,picker,filterPanel);
  filterSheet.showModal();
  if(pages)guardDialog(filterSheet,filterButton);
 }else if(filterSheet.contains(filterPanel)){
  filterSheet.close();
  if(pages){
   document.querySelector('#avatar .edition-row').append($('edition-set'),$('set-progress'));
  }
  $('edition-set').before(picker);
  filterButton.parentElement.after(availability,filterPanel);
  alignRack(true);
 }
 showFilterState();
}
filterSheet.querySelector('.sheet-head button').onclick=$('rack-apply').onclick=()=>filters(false);
filterSheet.oncancel=e=>{e.preventDefault();filters(false);};
filterSheet.onclick=e=>{
 if(e.target!==filterSheet)return;
 const r=filterSheet.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)filters(false);
};
$('rack-reset').onclick=()=>{resetFilters();browse();};
window.addEventListener('hashchange',()=>{if(filterSheet.open)filters(false);});
function resetFilters(){
 picker.value='';
 favoritesOnly=false;
 filter='all';
 $('avatar-search').value='';
 $('avatar-sort').value='catalog';
 filters(false);
}
function browse(){
 expandedOrigin=null;
 grid.scrollLeft=grid.scrollTop=0;
 say('');
 render();
}
function switchTab(next){
 if(next===tab)return;
 tab=next;comparing=false;manualCamera=null;detail=false;albumOrigin=null;originalColors=false;
 // Never offer an unowned purchase in the owned-only view.
 if(tab==='wardrobe'){
  const {owned,equipped}=readAvatar().value;
  if(Object.values(draft).some(id=>id&&!owns(owned,id)))keepPreview({...equipped,...draft});
  for(const [part,id] of Object.entries(draft))if(id&&!owns(owned,id))delete draft[part];
  if(!owns(owned,selected))selected=null;
 }
 resetFilters();
 browse();
}
function renderSets(v,outfit){
 let complete=0;
 for(const set of setsFor(v)){
  const option=setOptions.get(set.id);
  const n=collectionCount(set,v.owned);
  if(n===3)complete++;
  const sale=tab==='shop'&&globalThis.runway?.pricing?.themeId===set.id;
  option.textContent=(sale?'−20% ':'')+(n===3?'✓ ':'')+set.name+' · '+n+'/3';
 }
 picker.options[0].textContent=msg('전체 컬렉션')+' · '+msg('세트 {0}/{1}',complete,wardrobeSets.length);
 const set=currentSet(),info=$('set-progress');
 $('edition-set').hidden=info.hidden=!set;
 picker.hidden=!set&&$('avatar-shop-filters').hidden;
 $('lookbook-open').textContent=msg('세트 도감')+' · '+complete+'/'+wardrobeSets.length;
 for(const b of document.querySelectorAll('[data-avatar-slot]')){
  b.hidden=!!(filter==='claim'||filter==='rewards'||set?.chapter||set?.prices)&&!setSlots.includes(b.dataset.avatarSlot)&&
   !(tab==='wardrobe'&&b.dataset.avatarSlot==='accessory'&&hasRegionPin(v,set?.id));
 }
 if(!set)return;
 const missing=set.pieces.filter(i=>!owns(v.owned,i.id));
 $('edition-set').textContent=missing.length?msg('세트 미리보기'):msg('세트 입어보기');
 const active=set.pieces.every(i=>regularId(outfit[i.slot])===i.id);
 const pieces=set.pieces.map(i=>(owns(v.owned,i.id)?'✓ ':'○ ')+avatarSlots.find(s=>s.id===i.slot).name);
 const badge=document.createElement('strong');
 badge.textContent=pieces.join('   ');
 info.replaceChildren(badge,document.createElement('br'),active?
  (set.chapter?msg('3연쇄에 수호자 등장'):msg('세트 효과 발동')):
  (set.chapter?msg('세 부위를 입으면 3연쇄에 수호자가 나타나요.'):msg('세 부위를 맞추면 폭발 효과가 커져요.')));
 if(set.chapter){
  const guardian=document.createElement('span');
  guardian.setAttribute('aria-hidden','true');
  guardian.innerHTML=guardianPortrait(outfitEffect(set.patch).guardian);
  info.prepend(guardian);
 }
}
function revealRack({showSet=false}={}){
 if(pages||$('avatar-item-detail').hidden)return;
 if(document.body.classList.contains('phone')){
  const shop=grid.closest('.avatar-shopping');
  const info=$('set-progress');
  if(showSet&&!info.hidden){
   // The set includes several slots. Keep its effect and collection status together.
   const panel=info.getBoundingClientRect(), viewport=shop.getBoundingClientRect();
   const end=Math.min(viewport.bottom,$('avatar-item-detail').getBoundingClientRect().top);
   if(panel.bottom>end-4){
    const dy=panel.bottom-end+4;
    const tabs=$('avatar-slots').getBoundingClientRect();
    const line=viewport.top+dy;
    shop.scrollTop+=dy+(line>tabs.top&&line<tabs.bottom?tabs.bottom-line:0);
   }
   else if(panel.top<viewport.top)shop.scrollTop+=panel.top-viewport.top-4;
   return;
  }
  const item=grid.querySelector('.avatar-item.selected')||grid.querySelector('.avatar-item');
  if(!item)return;
  const top=shop.getBoundingClientRect().top;
  const tabs=$('avatar-slots');
  const firstRow=!grid.classList.contains('expanded')||item.getBoundingClientRect().top-grid.getBoundingClientRect().top<15;
  const start=(firstRow&&!tabs.hidden?tabs:item).getBoundingClientRect().top;
  // A sticky footer can be above the viewport bottom after a tap scrolls
  // the product into view. Measure it again after restoring the part row.
  if(start<top)shop.scrollTop+=start-top-2;
  const overflow=item.getBoundingClientRect().bottom-$('avatar-item-detail').getBoundingClientRect().top;
  if(overflow>0)shop.scrollTop+=overflow+2;
  // When checkout takes a row, align the rack to a complete control row.
  const header=shop.querySelector('.avatar-tabs').getBoundingClientRect();
  const designs=shop.querySelector('.closet-tools')?.getBoundingClientRect();
  for(const row of [header,designs]){
   if(row&&row.top<top&&row.bottom>top&&row.bottom<=start+1){
    shop.scrollTop+=row.bottom-top;
   }
  }
  return;
 }
 if(!matchMedia('(max-width:700px)').matches)return;
 const bar=$('avatar-item-detail').getBoundingClientRect();
 const rack=grid.getBoundingClientRect();
 const room=$('avatar-legacy').querySelector('.avatar-dressing').getBoundingClientRect();
 // Keep all labels visible after the action bar appears, without scrolling past the character.
 if(bar.top<rack.bottom&&rack.height<bar.top-room.bottom)window.scrollBy(0,rack.bottom-bar.top);
}
window.addEventListener('teum-linked-garment',revealRack);
// Rotation changes which side of the mirror holds the rack. Re-anchor the
// selected piece once after rotation, not while the player scrolls the list.
matchMedia('(orientation:landscape)').addEventListener('change',()=>{
 if(document.body.dataset.view==='avatar'&&document.body.classList.contains('phone')){
  requestAnimationFrame(()=>revealRack());
 }
});
let previewLogged=false;
function recordPreview(){
 if(!globalThis.runway||previewLogged)return;
 previewLogged=true;
 notifyPlay({preview:true});
}
function tryItem(it){
 if(busy)return;
 recordPreview();
 expandedOrigin=grid.classList.contains('expanded')?grid.closest('.avatar-shopping').scrollTop:null;
 checkpoint();
 if(slot!==it.slot){slot=it.slot;detail=false;manualCamera=null;}
 // Trousers and skirts need the whole silhouette, including the shoes.
 if((tab==='shop'||['hair','hat','accessory'].includes(slot))&&manualCamera!==slot)detail=slot!=='bottom';
 selected=it.id;
 draft[it.slot]=it.id;
 say('');
 render();
 revealRack();
}
let rackHintShown=false;
function renderItems(v,outfit,progress,enabled){
 if(!pages&&!rackHintShown&&tab==='shop'&&enabled&&!grid.classList.contains('expanded')){
  rackHintShown=true;
  grid.classList.add('hint-rack');
  setTimeout(()=>grid.classList.remove('hint-rack'),1200);
 }
 const balance=avatarBalance(v);
 let items=visibleItems({value:v,themed,tab,slot,filter,group:picker.value,favoritesOnly,
  query:$('avatar-search').value,sort:$('avatar-sort').value,balance});
 if(filter==='claim'){
  const ready=availableGifts(v,progress),term=garmentQuery($('avatar-search').value);
  items=ready.filter(i=>(!favoritesOnly||v.collection?.favorites?.includes(i.id))&&matchesItem(i,term));
 }
 const favorites=collectionOf(v).favorites||[];
 const scroll=grid.scrollLeft,scrollTop=grid.scrollTop,focus=document.activeElement;
 const target=focus?.dataset.avatarItem||focus?.dataset.favorite;
 const control=focus?.dataset.favorite?'data-favorite':'data-avatar-item';
 const part=filter==='claim'?msg('무료로 받기'):avatarSlots.find(s=>s.id===slot).name;
 $('avatar-list-title').textContent=part+' · '+items.length;
 $('rack-apply').textContent=labels('보기','Show')+' · '+items.length;
 designs.hidden=filter==='claim'||!setSlots.includes(slot)||picker.value==='classic';
 $('avatar-list-title').classList.toggle('design-label',!designs.hidden);
 for(const button of designs.children){
  button.setAttribute('aria-pressed',String(themed===(button.dataset.design==='theme')));
  button.disabled=busy;
 }
 // Keep already rendered thumbnails when only the selected piece changes.
 const previous=new Map([...grid.querySelectorAll('[data-avatar-item]')].map(b=>[b.dataset.avatarItem,b.firstElementChild]));
 grid.replaceChildren();
 $('avatar-slots').hidden=filter==='claim';
 const visible=pages?pages.slice(items,JSON.stringify([tab,v.body,slot,themed,filter,favoritesOnly,picker.value,$('avatar-search').value,$('avatar-sort').value]),
  restoreFirst?items.findIndex(i=>i.id===restoreFirst):reveal?items.findIndex(i=>i.id===selected):-1):items;
 restoreFirst=undefined;
 for(const it of visible){
  const worn=v.equipped[it.slot]===it.id,chosen=outfit[it.slot]===it.id;
  const reward=rewardStatus(it,progress,v);
  const card=document.createElement('div');
  card.className='garment';
  const b=document.createElement('button');
  b.type='button';
  b.className='avatar-item'+(chosen?' selected':'');
  b.dataset.avatarItem=it.id;
  b.setAttribute('aria-pressed',String(chosen));
  const art=previous.get(it.id)||document.createElement('span'),name=document.createElement('strong'),label=document.createElement('small');
  art.className='avatar-item-art';
  name.textContent=pages?cardName(it):it.name;
  name.title=it.name;
  const fit=it.slot==='bottom'?trouserFitLabel(it):'';
  if(tab==='wardrobe'){
   label.textContent=worn?'✓ '+msg('착용 중'):chosen?msg('미리보기'):'';
   if(worn)card.classList.add('worn');
  }else if(reward){
   label.textContent=reward.label;
   card.classList.add(reward.ready?'claimable':'locked');
  }else{
   card.classList.add('priced');
   const price=salePrice(it);
   label.textContent=(price<it.price?(language==='en'?'Sale ':'특가 '):'')+price+' P';
   if(price<it.price)card.classList.add('on-sale');
   if(price>balance)card.classList.add('short');
  }
  b.setAttribute('aria-label',[it.name,fit,card.classList.contains('locked')?msg('잠김'):'',label.textContent,msg('미리보기')].filter(Boolean).join(' · '));
  b.disabled=true;
  b.append(art);
  if(fit){
   const tag=document.createElement('span');
   tag.className='trouser-fit';
   tag.textContent=fit;
   b.append(tag);
  }
  b.append(name,label);
  b.onclick=()=>tryItem(it);
  const swatch={...outfit,[it.slot]:it.id};
  const tint=dressed(v,swatch);
  if(pages){
   const dyed=!originalColors&&(it.slot==='hair'?hasHairDye(tint):
    setSlots.includes(it.slot)&&(tint.dyes?.[it.slot]!==undefined||!!tint.fair?.style));
   const saved=favorites.includes(it.id);
   if(dyed||saved){
    const badge=document.createElement('span');
    badge.className='item-mark';
    badge.setAttribute('aria-hidden','true');
    badge.textContent=[saved?'♥':'',dyed?labels('염색','Dye'):''].filter(Boolean).join(' ');
    b.append(badge);
    b.setAttribute('aria-label',b.getAttribute('aria-label')+(dyed?labels(' · 내 염색',' · Dyed'):'')+(saved?' · '+msg('즐겨찾기'):''));
   }
   card.append(b);
  }else{
   const star=document.createElement('button');
   star.type='button';
   star.className='favorite';
   star.dataset.favorite=it.id;
   const saved=favorites.includes(it.id);
   star.textContent=saved?'♥':'♡';
   star.disabled=!enabled;
   star.setAttribute('aria-label',it.name+' · '+msg('즐겨찾기'));
   star.setAttribute('aria-pressed',String(saved));
   star.onclick=()=>mutate(()=>toggleFavorite(it.id),saved?msg('즐겨찾기에서 뺐어요.'):msg('즐겨찾기에 추가했어요.'));
   card.append(b,star);
  }
  grid.append(card);
  // A headpiece can hide the whole cut. Keep every hair swatch bare and
  // show the actual headpiece on the fitting stage and in the zoom view.
  if(it.slot==='hair')swatch.hat=null;
  renderAvatar(art,originalColors?originalOutfit(tint):tint,{outfit:swatch,thumbnail:true,decorative:true,framing:'slot',
   focusSlot:it.slot,onReady:()=>{
    if(art.isConnected)art.parentElement.disabled=busy||!hasAvatarPreview($('avatar-stage'));
   }});
 }
 if(!pages&&tab==='wardrobe'&&items.length&&!favoritesOnly&&!picker.value&&!$('avatar-search').value&&
   catalog.some(i=>i.slot===slot&&!i.box&&isFor(i,v.body)&&!owns(v.owned,i.id))){
  const add=document.createElement('button');
  add.type='button';
  add.className='find-clothes';
  add.textContent=msg('옷 찾기');
  add.onclick=()=>switchTab('shop');
  grid.append(add);
 }
 grid.scrollLeft=scroll;grid.scrollTop=scrollTop;
 if(reveal){
  const linked=grid.querySelector('[data-avatar-item="'+selected+'"]');
  if(linked&&!pages){
   const box=linked.getBoundingClientRect(),rack=grid.getBoundingClientRect();
   grid.scrollLeft+=box.left-rack.left-4;
   grid.scrollTop+=box.top-rack.top-4;
  }
  reveal=false;
 }
 if(target)grid.querySelector('['+control+'="'+target+'"]')?.focus({preventScroll:true});
 $('avatar-empty').hidden=!!items.length;
 const filtered=!!($('avatar-sort').value==='unused'||themed&&setSlots.includes(slot)||favoritesOnly||picker.value||filter!=='all'||$('avatar-search').value);
 $('avatar-empty').querySelector('p').textContent=filtered?msg('조건에 맞는 의상이 없어요. 검색어나 필터를 바꿔보세요.'):
  tab==='shop'?msg('이 부위의 의상을 모두 모았어요!'):msg('아직 이 부위에 가진 의상이 없어요.');
 $('avatar-empty-shop').textContent=filtered?msg('필터 초기화'):tab==='shop'?msg('내 옷장'):msg('상점에서 구경하기 →');
 const emptyTheme=themed&&tab==='wardrobe'&&setSlots.includes(slot)&&!favoritesOnly&&!$('avatar-search').value&&!items.length;
 if(emptyTheme){
  $('avatar-empty').querySelector('p').textContent=language==='en'?'Unlock a matching regular piece to wear its theme design.':'해당 일반 의상을 얻으면 테마 의상도 함께 열려요.';
  $('avatar-empty-shop').textContent=language==='en'?'Browse theme outfits':'테마 의상 구경하기';
 }
 $('avatar-empty-shop').onclick=()=>{
  if(emptyTheme)switchTab('shop');
  else if(filtered){themed=false;resetFilters();browse();}
  else switchTab(tab==='shop'?'wardrobe':'shop');
 };
}
const bundle=$('avatar-bundle');
function expandBundle(open){
 bundle.setAttribute('aria-expanded',String(open));
 $('avatar-item-name').hidden=!bundle.hidden&&!open;
}
bundle.onclick=()=>{
 const open=bundle.getAttribute('aria-expanded')!=='true';
 expandBundle(open);
 if(!open)revealRack();
};
// Both designs share the same purchase, even when the preview shows the
// other cut. Keep the precise saved design until the player clears the goal.
function activeWishOffer(item){
 return !!item&&globalThis.runway?.pricing?.wishSale?.id===regularId(item.id);
}
// The quote is informational. The wallet still checks ownership, prices,
// balance and revision when the confirmed patch reaches the server.
function wearScope(value){
 const subject=modelOf(value)==='male'?labels('남성','male'):labels('여성','female');
 return modelOf(value)!==modelOf(window.runway.value)?
  labels(subject+' 모델로 전환하고 시착한 모습과 색을 적용해요.','Switch to the '+subject+' model and wear the preview, including its colors.'):
  labels('시착한 외모와 색이 '+subject+' 모델에 적용돼요.','Apply the preview and its colors to the '+subject+' model.');
}
function confirmWear(value,outfit,items,total){
 const dialog=document.createElement('dialog');
 dialog.id='wear-checkout';
 dialog.className='action-sheet';
 dialog.setAttribute('aria-labelledby','wear-question');
 dialog.setAttribute('aria-describedby','wear-balance');
 const heading=document.createElement('h2');
 heading.id='wear-question';
 heading.textContent=items.length===1?labels('이 옷을 구매할까요?','Buy this item?'):
  labels(items.length+'개를 구매할까요?','Buy '+items.length+' items?');
 const list=document.createElement('ul');
 for(const item of items){
  const row=document.createElement('li'),art=document.createElement('span'),name=document.createElement('strong');
  name.textContent=item.name;row.append(art,name);
  if(activeWishOffer(item)){
   const tag=document.createElement('small');
   tag.className='wish-sale-applied';
   tag.textContent=labels('이번 주 20% 할인 사용','Uses this week’s 20% off');
   name.append(tag);
  }
  if(items.length>1){
   const unit=document.createElement('b');unit.textContent=salePrice(item)+' P';row.append(unit);
  }
  list.append(row);
 }
 const balance=avatarBalance(value);
 const summary=document.createElement('p'),after=document.createElement('strong');
 summary.id='wear-balance';
 after.textContent=labels('잔액 ','Remaining ')+(balance-total).toLocaleString(formatLocale)+' P';
 summary.append(labels('보유 ','Balance ')+balance.toLocaleString(formatLocale)+' P  →  ',after);
 if(fitting)summary.append(document.createElement('br'),wearScope(value));
 const form=document.createElement('form');form.method='dialog';
 const cancel=document.createElement('button'),buy=document.createElement('button');
 cancel.textContent=labels('계속 입어보기','Try more');cancel.value='cancel';cancel.autofocus=true;
 buy.textContent=labels(total+' P 구매·착용','Buy & wear · '+total+' P');
 buy.value='buy';buy.id='wear-confirm';
 // A second tap from the rack must not authorize an accidental purchase,
 // even when rotation or a short screen puts both controls in the same spot.
 buy.disabled=true;
 form.append(cancel,buy);dialog.append(heading,list,summary,form);
 (document.fullscreenElement||document.body).append(dialog);
 dialog.showModal();
 guardDialog(dialog,$('avatar-item-action'));
 const arm=setTimeout(()=>{buy.disabled=false;},300);
 const leave=()=>dialog.close('cancel');
 window.addEventListener('hashchange',leave);
 items.forEach((item,index)=>renderAvatar(list.children[index].firstElementChild,value,{
  outfit:item.slot==='hair'?{...outfit,hat:null}:outfit,thumbnail:true,decorative:true,framing:'slot',focusSlot:item.slot
 }));
 return new Promise(resolve=>{
  dialog.onclose=()=>{
   clearTimeout(arm);
   window.removeEventListener('hashchange',leave);
   releaseAvatar(list);dialog.remove();
   resolve(dialog.returnValue==='buy');
  };
 });
}
// Keep the receipt optional. The current look changes only on a deliberate
// tap, even for a prize claimed for the other model. Navigation remains live.
function offerNextStage(id,value){
 const origin=location.hash,query=new URLSearchParams(origin.split('?')[1]);
 const {value:progress}=readJourney(),source=Number(query.get('fromStage'));
 const current=currentLevel(progress);
 const next=progress.records[source]?nextJourneyLevel(source):current;
 const finished=journeyLevels.every(l=>progress.records[l.id]);
 const throughTour=query.has('fromStage')||query.has('home');
 const target=finished||!throughTour?null:next&&stageNumber(next)<=stageNumber(current)?stageEntry(progress,next).href:'#journey';
 const item=itemById(id),cross=!isFor(item,value.body);
 const receipt=document.createElement('section');
 receipt.id='prize-continue';
 const heading=document.createElement('strong');
 heading.textContent=item.name;
 const status=document.createElement('small');
 status.setAttribute('role','status');
 status.textContent=cross?labels('입으면 모델도 바뀌어요.','Wearing switches models.'):labels('옷장에 담았어요.','Added to your closet.');
 const keep=document.createElement('button'),wear=document.createElement('button');
 keep.type=wear.type='button';
 keep.textContent=labels('보관만 하기','Keep only');
 wear.textContent=!target?labels('입고 꾸미기','Wear & style'):
  target==='#journey'?labels('입고 지도로','Wear & map'):labels('입고 다음 판으로','Wear & play');
 const rack=grid.closest('.avatar-shopping');
 const events=new AbortController();
 function close(){
  events.abort();receipt.remove();
 }
 window.addEventListener('hashchange',close,{signal:events.signal});
 document.addEventListener('click',e=>{if(!receipt.contains(e.target))close();},{capture:true,signal:events.signal});
 keep.onclick=()=>{close();rack.querySelector('[data-avatar-tab=wardrobe]')?.focus({preventScroll:true});};
 wear.onclick=async()=>{
  if(busy||wear.disabled)return;
  wear.disabled=keep.disabled=true;
  status.textContent=labels('입는 중…','Putting on…');
  const result=await mutate(()=>wearPrize(id),labels('착용했어요.','Wearing prize.'));
  if(!receipt.isConnected||location.hash!==origin)return;
  if(result?.ok){
   close();commitPreview(result.value);
   if(target)location.hash=target;
   else{tab='wardrobe';slot=item.slot;resetFilters();render();rack.querySelector('[data-avatar-tab=wardrobe]')?.focus({preventScroll:true});}
   return;
  }
  keep.disabled=false;
  wear.disabled=result?.reason==='pending';
  status.textContent=labels('착용을 확인하지 못했어요. 옷장을 확인해 주세요.','Check your closet to confirm the change.');
 };
 receipt.append(heading,status,wear,keep);
 rack.append(receipt);
 heading.tabIndex=-1;heading.focus({preventScroll:true});
}
const quickSave=document.createElement('button');
if(pages){
 quickSave.type='button';quickSave.hidden=true;quickSave.id='rack-save-look';
 quickSave.textContent=labels('코디 저장','Save');
 quickSave.setAttribute('aria-haspopup','dialog');
 quickSave.onclick=openSavePanel;
 $('avatar-item-action').before(quickSave);
}
function renderCheckout(v,outfit,progress,enabled){
 const changes=Object.keys(draft).filter(key=>outfit[key]!==v.equipped[key]);
 const pending=changes.map(k=>itemById(outfit[k])).filter(i=>i&&!owns(v.owned,i.id));
 const exclusive=pending.find(i=>i.box);
 const rewards=pending.filter(i=>i.reward);
 const locked=rewards.find(i=>!rewardStatus(i,progress,v).ready);
 const claimable=rewards.filter(i=>rewardStatus(i,progress,v).ready);
 const cost=outfitPrice(v,draft),shortage=cost-avatarBalance(v);
 const item=itemById(selected),action=$('avatar-item-action'),go=$('avatar-go'),wish=$('avatar-wish');
 const detail=$('avatar-item-detail');
 const multi=changes.length>1;
 detail.classList.toggle('bundle',multi);
 bundle.hidden=!multi;
 const selection=changes.map(k=>k+'='+outfit[k]).join(',');
 if(selection!==bundle.dataset.selection){
  bundle.dataset.selection=selection;
  expandBundle(false);
  detail.scrollTop=0;
 }
 const count=changes.length||(fitting?1:0);
 detail.hidden=!count;
 if(pages){
  quickSave.hidden=!count||pending.length>0||!(fitting||originalColors);
  quickSave.disabled=!enabled||!!pendingLook;
  const focus=favoriteSelection();
  pages.heart(focus,!!collectionOf(v).favorites?.includes(focus?.id),!enabled,count>0);
 }
 const regionGoal=pages&&item?.reward&&rewardStatus(item,progress,v);
 const offerPrice=pages&&!multi&&pending.some(i=>i.id===item?.id)?weeklyWishPrice(item):null;
 const wishOffer=offerPrice!==null;
 pages?.update({tab,theme:picker.value,cost,count,wishOffer,
  pinnable:regionGoal&&!regionGoal.ready&&!regionGoal.claimed&&!owns(v.owned,item.id),
  shortage:locked||exclusive||claimable.length?0:shortage,
  comparison:pending.length?{value:v,items:pending}:null});
 $('avatar-preview-cancel').hidden=detail.hidden;
 if(detail.hidden)return;
 const title=$('avatar-item-name');
 title.replaceChildren();
 for(const part of changes){
  const piece=itemById(outfit[part]);
  const chip=document.createElement('button');
  chip.type='button';
  const name=piece?.name||(part==='hat'?msg('모자 벗기'):msg('소품 빼기'));
  const price=piece?.price&&!owns(v.owned,piece.id)?salePrice(piece):null;
  if(pages){
   const row=document.createElement('span'),description=document.createElement('span');
   row.className='rack-price-line';
   description.textContent=name;
   if(price!==null){
    description.append(' · '+price+' P');
    if(price<piece.price)description.append(labels(' ('+(piece.price-price)+' P 할인)',' ('+(piece.price-price)+' P off)'));
   }
   chip.textContent=labels('빼기','Remove');
   row.append(description,chip);title.append(row);
  }else{
   chip.textContent=name+((shortage>0||pending.length>1)&&price!==null?' '+price+' P':'')+' ×';
   title.append(chip);
  }
  chip.setAttribute('aria-label',msg('{0} 선택 취소',name));
  chip.disabled=busy;
  chip.onclick=()=>{
   checkpoint();delete draft[part];if(item?.slot===part)selected=null;
   render();revealRack();
   (detail.hidden?grid.querySelector('.avatar-item'):bundle.hidden?title.querySelector('button'):bundle)?.focus({preventScroll:true});
  };
 }
 const wished=item&&(collectionOf(v).wish===item.id||activeWishOffer(item));
 wish.setAttribute('aria-pressed',String(!!wished));
 wish.hidden=!item||item.box||owns(v.owned,item.id)||(!wished&&!wishOffer&&(item.reward?
  !regionGoal||regionGoal.claimed||regionGoal.ready:!collectionOf(v).favorites?.includes(item.id)));
 wish.textContent=wished?msg('목표 해제'):regionGoal?labels('이 옷을 목표로','Set outfit goal'):msg('대표 목표');
 if(wishOffer&&!wished)wish.textContent=v.collection?.wish||v.collection?.target?
  labels('목표 변경 · 20% 할인','Switch goal · 20% off'):labels('목표로 정하기 · 20% 할인','Set goal · 20% off');
 wish.disabled=!enabled;
 const goal=$('outfit-goal');
 goal.hidden=!!exclusive||rewards.length>0||!cost||changes.length<2;
 if(!goal.hidden){
  wish.hidden=true;
  const saved=targetFor(v)?.outfit;
  const same=saved&&avatarSlots.every(({id})=>saved[id]===outfit[id]);
  goal.textContent=same?msg('목표 해제'):language==='en'?'Save goal':'목표 저장';
  goal.disabled=!enabled;
  goal.onclick=()=>mutate(()=>same?setAvatarWish(null):setOutfitTarget({...outfit}),
   same?msg('목표 해제'):language==='en'?'See your goal on Home.':'홈에서 코디 목표를 확인하세요.');
 }
 const fx=outfitEffect(outfit);
 let note='';
 const short=shortage>0&&!locked&&!exclusive&&!claimable.length;
 if(multi){
  const count=language==='en'?changes.length+' items':changes.length+'개';
  bundle.textContent=count+(cost?' · '+cost+' P':'')+(pages&&short?' · '+msg('{0} P 부족',shortage):'');
  if(pages){
   const more=document.createElement('span');
   more.textContent=cost?labels('가격 내역','Prices'):labels('목록','Items');
   bundle.append(more);
  }
  bundle.setAttribute('aria-label',[labels('선택 내역','Review selection'),...Array.from(bundle.childNodes,n=>n.textContent)].join(' · '));
 }
 detail.classList.toggle('points-short',short);
 if(short&&!(multi&&pages)&&!wishOffer)note=[note,msg('{0} P 부족',shortage)].filter(Boolean).join(' · ');
 const extra=[];
 if(fx?.full)extra.push(fx.symbol+' '+(fx.guardian!=null?msg('3연쇄에 수호자 등장'):msg('세트 효과 발동')));
 go.hidden=true;go.onclick=null;
 action.hidden=false;
 action.disabled=!enabled||cost===null;
 action.dataset.action=exclusive||locked||claimable.length?'gift':cost?'buy':'wear';
 if(cost===null&&pages)action.textContent=labels('구매 불가','Unavailable');
 else if(cost&&pages)action.textContent=labels(cost+' P 구매·착용','Buy & wear · '+cost+' P');
 else action.textContent=cost?msg('{0} P로 구매하고 입기',cost):msg('코디 적용');
 const patch={...draft};
 const style=fitting?studioAppearance(displayModel(v)):undefined;
 if(fitting&&!cost&&!pending.length)action.textContent=labels('시착 적용','Wear preview');
 action.disabled ||= !!locked||shortage>0;
 action.onclick=async()=>{
  if(busy||$('wear-checkout'))return;
  if(style&&!cost&&!pending.length){
   const revision=window.runway.rev;
   if(!await confirmAction(labels('이 모습으로 갈아입을까요? ','Wear this look? ')+wearScope(v),labels('적용','Apply'),{opener:action}))return;
   if(revision!==window.runway.rev)return render();
  }
  if(pages&&cost){
   const {rev:revision,pricing}=globalThis.runway,origin=location.hash;
   if(!await confirmWear(displayModel(v),outfit,pending,cost))return;
   if(origin!==location.hash)return;
   const current=readAvatar().value;
   if(revision!==globalThis.runway.rev||avatarBalance(current)!==avatarBalance(v)||cost!==outfitPrice(current,patch)||
      pricing?.week!==globalThis.runway.pricing?.week||pricing?.wishSale?.id!==globalThis.runway.pricing?.wishSale?.id){
    render();say(labels('보유 포인트와 가격을 다시 확인해 주세요.','Review the latest balance and price.'));
    return;
   }
   $('avatar').dataset.purchasing='true';
  }
  try{
   const message=cost?(pages?labels('구매·착용 완료 · '+cost+' P','Purchased & worn · '+cost+' P'):msg('코디 구매·착용을 저장했어요.')):msg('코디를 적용했어요.');
   const result=await mutate(()=>purchaseAndWearAvatar(patch,globalThis.runway?cost:undefined,style),message,true);
   if(!pages&&cost&&result?.ok)showPrizeLook(result.value,pending);
  }finally{delete $('avatar').dataset.purchasing;}
 };
 if(pages&&cost>0&&globalThis.runway.purchasePending?.()){
  action.textContent=busy?checkingPurchase():checkAgain();
  action.dataset.action='check';
  action.disabled=busy;
  action.onclick=async()=>{
   action.disabled=true;action.textContent=checkingPurchase();
   await globalThis.runway.checkPurchase();
   render();
  };
 }else if(pages&&cost&&busy&&$('avatar').dataset.purchasing){
  action.textContent=labels('구매 중…','Buying…');
 }else if(exclusive){
  action.textContent=language==='en'?'View theme box':'테마 상자 보기';
  action.disabled=!enabled;
  action.onclick=()=>window.dispatchEvent(new CustomEvent('teum-box',{detail:itemById(regularId(exclusive.id))}));
  note=language==='en'?'Box exclusive':'상자 전용 의상';
 }else if(locked){
  const {region,label,claimed}=rewardStatus(locked,progress,v);
  note=region.name+' · '+label;
  action.hidden=true;
  go.hidden=!!claimed;
  if(claimed){
   action.hidden=false;action.disabled=!enabled;
   action.textContent=language==='en'?'View theme box':'테마 상자 보기';
   action.onclick=()=>window.dispatchEvent(new CustomEvent('teum-box',{detail:itemById(regularId(locked.id))}));
  }
  go.href='#journey?region='+region.id;
  go.textContent=msg('지도 보기');
 }else if(shortage>0){
  action.hidden=true;
  go.hidden=false;
  go.href='#home';
  go.textContent=multi||pages?(language==='en'?'Earn P':'P 모으기'):earningLabel();
  go.onclick=event=>{event.preventDefault();openEarnings(patch);};
 }
 if(claimable.length){
  action.hidden=false;
  action.disabled=!enabled;
  action.textContent=(language==='en'?'Choose reward':'보상 선택')+(claimable.length>1?' ×'+claimable.length:'');
  if(!locked)note=language==='en'?'One version per piece. Your look stays on.':'부위마다 여성복·남성복 중 하나를 받아요.';
  const region=rewardStatus(claimable[0],progress,v).region;
  action.onclick=()=>chooseRewards(v,claimable,region.name,async ids=>{
   const selectedItems=ids.map(itemById);
   const message=selectedItems.every(i=>i.body==='male')?(language==='en'?'Added to the men’s closet.':'남성 옷장에 담았어요.'):
    selectedItems.every(i=>!i.body)?(language==='en'?'Added to the women’s closet.':'여성 옷장에 담았어요.'):msg('보상을 내 옷장에 담았어요.');
   const result=await mutate(()=>claimWardrobeRewards(ids),message);
   if(!result?.ok)return result;
   resetTools();
   for(const i of claimable)if(selectedItems.some(p=>choiceKey(p)===choiceKey(i)))delete draft[i.slot];
   if(!Object.keys(draft).some(k=>draft[k]!==result.value.equipped[k])){
    const received=selectedItems.find(piece=>isFor(piece,result.value.body));
    tab='wardrobe';draft={};resetFilters();
    // A mixed receipt may start with a garment for the other model.
    slot=received?.slot||claimable[0].slot;
    themed=!!received?.regular;
    if(received?.edition)picker.value=received.edition;
    grid.scrollLeft=grid.scrollTop=0;
    grid.closest('.avatar-shopping').scrollTop=0;
   }
   selected=null;
   render();
   return result;
  },pages?offerNextStage:null);
  if(enabled&&linkedChoice&&claimable.some(i=>i.id===linkedChoice)){
   linkedChoice=null;
   action.onclick();
  }
 }
 if(!locked&&!exclusive&&!claimable.length&&changes.some(k=>designId(outfit[k],true)!==regularId(outfit[k]))){
  extra.push(language==='en'?'Includes both designs':'일반·테마 함께 보유');
 }
 if(extra.length&&!locked&&!exclusive&&!claimable.length){
  if(multi){
   const info=document.createElement('span');
   info.className='bundle-info';info.textContent=extra.join(' · ');title.append(info);
  }else note=[note,...extra].filter(Boolean).join(' · ');
 }
 if(globalThis.runway&&item&&tab==='shop'&&!item.reward&&!item.box&&!wishOffer){
  const price=salePrice(item);
  const info=price===null?(language==='en'?'Unavailable':'판매 중지'):[(language==='en'?['Basic','Rare','Special']:['기본','레어','스페셜'])[grade(item)],price<item.price?item.price+' → '+price+' P':''].filter(Boolean).join(' · ');
  note=[info,note].filter(Boolean).join(' · ');
 }
 if(pages&&!fitting&&customColors(dressed(v))&&changes.some(k=>slot==='hair'?k==='hair':setSlots.includes(k))){
  note=[originalColors?labels('원래 색 체험 중 · 착용 시 내 염색 유지','Viewing originals · Wearing keeps your dyes'):labels('내 염색으로 착용','Wear with my dyes'),note].filter(Boolean).join(' · ');
  if(originalColors&&!locked&&!exclusive&&!claimable.length&&cost!==null&&!short){
   action.dataset.action='wear';
   action.textContent=labels('내 염색 확인','Check my dyes');
   action.onclick=()=>{originalColors=false;render();};
  }
 }
 const description=$('avatar-item-description');
 description.textContent=note;
 if(wishOffer){
  const need=offerPrice-avatarBalance(v);
  const panel=document.createElement('span'),price=document.createElement('strong'),progress=document.createElement('progress');
  const caption=document.createElement('small');
  panel.className='wish-sale';
  price.textContent=(wished?labels('목표 할인','Goal price'):labels('할인 예상','Preview'))+' · '+item.price+' → '+offerPrice+' P';
  progress.max=offerPrice;progress.value=Math.min(offerPrice,avatarBalance(v));
  progress.setAttribute('aria-label',labels('할인가까지 모은 포인트','Points saved for the discounted price'));
  caption.textContent=labels('주 1회 · 구매 시 20% 할인 · 중복 불가','20% off one purchase a week · No stacking');
  panel.append(price,progress,need>0?
   labels(need+' P 부족 · 자유 플레이 '+freePlayRange(need),need+' P short · '+freePlayRange(need)+' of free play'):
   labels('할인가로 구매 가능','Enough points for this offer'),caption);
  description.prepend(panel);
 }
}
// Only replay a complete set when it changes or is explicitly requested.
let previewEdition=null;
function showWeave(stage,look){
 const room=stage.parentElement;
 room.querySelector('.runway-trim')?.remove();
 const trim=runwayTrim(look.edition,look.color);
 trim.classList.add('mirror-weave');
 room.append(trim);
 setTimeout(()=>trim.remove(),1250);
}
function render(){
 if(document.body.dataset.view!=='avatar'){clearPreview();return;}
 const {value:v,writable,exists}=readAvatar();
 const body=v.body||'female';
 if(currentBody&&currentBody!==body){
  lookInput.value='';lookEdit++;lastWorn=-1;shootSaved.hidden=true;
 }
 if(currentBody&&currentBody!==body&&!fitting){
  resetTools();draft={};selected=null;resetFilters();tab='wardrobe';themed=!!itemById(v.equipped.top)?.regular;
  releaseAvatar(grid);
 }
 if(currentBody!==body){currentBody=body;shelf=readPreview();}
 const outfit={...v.equipped,...draft};
 const progress=readJourney().value;
 const preview=!!fitting||Object.keys(draft).some(key=>draft[key]!==v.equipped[key]);
 if(!preview)comparing=false;
 if(!customColors(dressed(v)))originalColors=false;
 const model=comparing?readWallet().value:displayModel(v);
 const displayed=comparing?model.equipped:outfit;
 const frame=detail?detailFrame(slot,displayed):undefined;
 const stage=$('avatar-stage');
 stage.classList.toggle('detail',!!frame);
 stage.dataset.framing=frame?slot:'full';
 const look=outfitEffect(displayed);
 const edition=!comparing&&look?.full?look.edition:null;
 if(!edition)delete stage.dataset.playWeave;
 else if(edition!==previewEdition&&preview)stage.dataset.playWeave=edition;
 if(edition!==previewEdition)stage.parentElement.querySelector('.runway-trim')?.remove();
 previewEdition=edition;
 renderAvatar(stage,model,{outfit:displayed,pose,frame,fitting:['shoes','top','bottom'].includes(slot),floor:!frame||slot==='shoes',
  onReady:()=>{
   if(edition&&!frame&&stage.dataset.playWeave===edition){
    delete stage.dataset.playWeave;
    showWeave(stage,look);
   }
  }});
 $('avatar-undo').hidden=!undo.length;
 $('avatar-before').hidden=!preview;
 $('avatar-undo').disabled=$('avatar-before').disabled=$('avatar-resume').disabled=busy;
 $('avatar-before').textContent=comparing?msg('미리보기로'):pages?(language==='en'?'Saved':'입던 옷'):msg('비교');
 $('avatar-before').setAttribute('aria-pressed',String(comparing));
 $('avatar-resume').hidden=preview||!shelf||!avatarSlots.some(({id})=>shelf[id]!==v.equipped[id]);
 const part=avatarSlots.find(s=>s.id===slot).name;
 const label=$('avatar-preview-label');
 label.textContent=comparing?msg('저장된 모습'):fitting?.dyes?labels('시착 중','Trial'):
  fitting&&modelOf(v)!==modelOf(readWallet().value)?(body==='male'?labels('남성 시착','Try men'):labels('여성 시착','Try women')):
  preview?msg('미리보기'):msg('저장된 내 모습');
 label.classList.toggle('is-preview',preview&&!comparing);
 const focusName=language==='en'
  ?({top:'Top',bottom:'Bottom',shoes:'Shoe',hat:'Hat',accessory:'Item'}[slot]||part)+' detail'
  :part+' 자세히';
 label.dataset.mode=detail?msg('전신'):focusName;
 label.dataset.pin=detail?'full':'detail';
 label.dataset.caption=detail?(language==='en'?'Full':'전신'):(language==='en'?'Detail':'부위');
 label.title=label.dataset.mode;
 $('mirror-state').hidden=!preview;
 $('mirror-state').textContent=label.textContent;
 label.setAttribute('aria-pressed',String(detail));
 label.setAttribute('aria-label',label.textContent+' · '+label.dataset.mode);
 if($('avatar-zoom-dialog').open){
  $('zoom-part').textContent=slot==='hair'?labels('길이','Length'):part;
  $('zoom-part').dataset.part=slot;
  for(const b of zoomModes.querySelectorAll('[data-zoom]'))b.setAttribute('aria-pressed',String(b.dataset.zoom===zoomView));
  zoomHat.hidden=!displayed.hat;
  zoomHat.setAttribute('aria-pressed',String(bareHead));
  zoomHat.textContent=bareHead?labels('모자 보기','Show hat'):labels('모자 숨김','Hide hat');
  const zoomOutfit=bareHead?{...displayed,hat:null}:displayed;
  const full=zoomView==='full';
  if(pages){
   poseBar.hidden=!full;
   for(const b of poseBar.children)b.setAttribute('aria-pressed',String(b.dataset.mirrorPose===mirrorPose));
  }
  renderAvatar($('avatar-zoom-stage'),model,{outfit:zoomOutfit,pose:pages&&full?mirrorPose:pose,
   replay:pages&&full?replay:0,zoom:true,fitting:zoomView==='part'&&['shoes','top','bottom'].includes(slot),floor:zoomView==='full'||zoomView==='part'&&slot==='shoes',
   frame:zoomView==='full'?undefined:detailFrame(zoomView==='hair'?'closeup':slot,zoomOutfit)});
 }
 const enabled=writable&&exists&&ready&&!busy&&hasAvatarPreview($('avatar-stage'));
 pages?.color(customColors(dressed(v))&&(slot==='hair'||setSlots.includes(slot)||originalColors),originalColors,busy||comparing,!!fitting?.dyes);
 pages?.picks?.({value:model,outfit,focus:favoriteSelection(),enabled:enabled&&!comparing,tab,slot});
 const saved=readWallet().value;
 updateStudio(saved,enabled);
 $('avatar-points').textContent=writable&&exists?avatarBalance(v).toLocaleString(formatLocale):'—';
 $('avatar-owned-count').textContent=msg('수집 {0}/{1}',v.owned.filter(id=>isFor(itemById(id),body)).length,catalog.filter(i=>isFor(i,body)).length);
 $('avatar-save-note').textContent=writable&&pages?labels('포인트와 의상은 회원 계정에 저장돼요.','Points and clothes are saved to your account.'):writable?msg('포인트·구매한 옷·착장은 이 브라우저에 저장됩니다.'):msg('저장 공간을 읽지 못했어요. 기존 데이터는 보존하며 구매와 착장을 저장할 수 없습니다.');
 for(const [key,value] of Object.entries({avatarTab:tab,avatarSlot:slot,avatarPose:pose,availability:filter})){
  const attr=key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
  for(const b of document.querySelectorAll('[data-'+attr+']'))b.setAttribute('aria-pressed',String(value===b.dataset[key]));
 }
 $('favorite-filter').setAttribute('aria-pressed',String(favoritesOnly));
 $('looks-count').textContent=collectionOf(v).looks.filter(Boolean).length+'/6';
 renderSets(v,outfit);
 showFilterState();
 renderItems(v,outfit,progress,enabled);
 renderCheckout(v,outfit,progress,enabled&&!comparing);
 renderLooks(v,enabled);
 renderBackgrounds(v,enabled);
 $('avatar-remove').hidden=!['hat','accessory'].includes(slot)||!outfit[slot];
 $('avatar-remove').textContent=slot==='hat'?msg('모자 벗기'):msg('소품 빼기');
 $('avatar-remove').disabled=!enabled;
 // The appearance panel writes immediately. Never present the other
 // model's preview as the target of an edit on the active account.
 if(modelOf(v)!==modelOf(saved)){
  appearance.render(saved,saved.equipped,enabled,false,saved);
 }else appearance.render(model,displayed,enabled,preview&&!comparing,v);
 refreshAvatarBadges();
}
function commitPreview(value){
 fitting=null;resetTools();
 // Retire a one-off item preview once a look has been committed. Otherwise
 // reloading a regular-item link would cover a saved theme piece again.
 resetLink();
 if(shelf&&avatarSlots.every(({id})=>shelf[id]===value.equipped[id]))keepPreview(null);
 rememberPreview(null);draft={};selected=null;
 if(!pages||tab!=='shop'){
  tab='wardrobe';
  themed=!!itemById(value.equipped[slot])?.regular;
  resetFilters();
 }
 grid.scrollLeft=grid.scrollTop=0;
 grid.closest('.avatar-shopping').scrollTop=0;
}
async function mutate(action,success,resetDraft=false){
 if(busy)return;
 if(!hasAvatarPreview($('avatar-stage'))){
  say(msg('미리보기를 불러온 뒤 다시 시도해 주세요.'));
  return;
 }
 busy=true;
 render();
 const result=await action();
 busy=false;
 if(result.ok){
  if(resetDraft)commitPreview(result.value);
  say(result.reconciled?labels('구매 확인 완료 · 잔액 ','Purchase confirmed · Balance ')+avatarBalance(result.value)+' P':success,!!$('avatar').dataset.purchasing);
 }else{
  const reasons={
   price:language==='en'?'Price changed. Check the new price and select again.':'가격이 변경됐어요. 표시된 가격을 확인한 뒤 다시 선택해 주세요.',
   funds:msg('포인트가 부족해요. 게임을 완료하고 다시 골라주세요.'),
   owned:msg('이미 보유한 아이템이에요. 추가 포인트는 쓰지 않았어요.'),
   'not-owned':msg('미리 입은 옷을 구매한 뒤 코디를 저장해 주세요.'),
   locked:msg('이 지역 의상은 아직 잠겨 있어요.'),
   storage:msg('저장하지 못했어요. 포인트를 차감하거나 착장을 바꾸지 않았습니다.')
  };
  say(purchaseResult[result.reason]?.()||reasons[result.reason]||msg('이 아이템을 적용할 수 없어요. 보유한 옷을 확인해 주세요.'));
 }
 render();
 return result;
}
// Icons stay in a fixed six-column rack in both languages.
const slotPaths={
 hair:'M4 19Q1 4 12 3Q23 4 20 19L16 21Q20 14 14 8Q12 13 7 13L8 21ZM7 13Q6 10 9 7',
 hat:'M5 14V11A7 7 0 0 1 19 11V14M5 11H19M5 14H19L22 17Q12 21 2 17Z',
 top:'M9 3Q12 8 15 3L22 7L19 12L17 11V21H7V11L5 12L2 7Z',
 bottom:'M6 3H18L20 21H14L12 10L10 21H4ZM6 7H18M12 4V6',
 shoes:'M3 7Q6 11 10 5L14 11Q21 13 21 15V19H3ZM3 16H21M10 9L12 8M12 12L14 11',
 accessory:'M2 10Q6 8 10 10V13A4 4 0 0 1 2 13ZM14 10Q18 8 22 10V13A4 4 0 0 1 14 13ZM10 11Q12 10 14 11'
};
for(const {id,name}of avatarSlots){
 const b=document.createElement('button');
 b.type='button';b.dataset.avatarSlot=id;
 b.title=name;b.setAttribute('aria-label',name);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 24 24');
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',slotPaths[id]);svg.append(path);
 const text=document.createElement('span');text.textContent=language==='en'&&id==='accessory'?'Items':name;
 b.append(svg,text);
 b.onclick=()=>{
  if(slot!==id){detail=false;manualCamera=null;if(slot==='hair'||id==='hair')originalColors=false;}
  comparing=false;slot=id;browse();revealRack();
 };
 $('avatar-slots').append(b);
}
const appearance=mountAppearance(expressionFrame,(key,id,name)=>
 mutate(()=>setAvatarLook(key,id),language==='en'?name+' saved.':name+' 저장 완료'));
$('avatar-wish').onclick=()=>{
 const item=itemById(selected);if(!item)return;
 const next=collectionOf(readAvatar().value).wish===item.id||activeWishOffer(item)?null:item.id;
 const feedback=item.reward?(next?labels('내 목표에서 이 옷을 얻을 판을 확인하세요.','See My goals for your next stage.'):msg('목표 해제')):
  next?msg('구매 목표로 정했어요. 홈과 게임 결과에서 확인해 보세요.'):msg('구매 목표를 해제했어요.');
 void mutate(()=>setAvatarWish(next),feedback);
};
$('avatar-preview-cancel').onclick=cancelPreview;
function cancelPreview(){
 checkpoint();rememberPreview(null);selected=null;draft={};detail=false;originalColors=false;
 fitting=null;resetLink();
 if(albumOrigin){
  restoreRack(albumOrigin);albumOrigin=null;
  say('');render();return;
 }
 render();say(msg('저장된 코디를 보여드려요.'));
 // A horizontally scrolled rack already restores its own offset in renderItems.
 // Do not jump to row one if a later row in the expanded rack was selected.
 if(grid.classList.contains('expanded')&&expandedOrigin!==null)grid.closest('.avatar-shopping').scrollTop=expandedOrigin;
 else alignRack(true);
 expandedOrigin=null;
}
$('avatar-remove').onclick=()=>{checkpoint();draft[slot]=null;selected=null;render();};
// The fitting sheet is shared by five tools. The controls below are mounted
// once, so scrolling, rotating or refreshing a wallet never resets the tab.
const looksPanel=document.querySelector('.collection-looks');
const lookModes=document.createElement('div');
const availableScenes=document.createElement('button');
let savingLook=false,pendingLook=null,lookEdit=0,lastWorn=-1;
const saveSummary=document.createElement('div');
const summaryArt=document.createElement('span');
const saveScope=document.createElement('span');
const saveColor=document.createElement('button');
const duplicate=document.createElement('button');
const shootSaved=document.createElement('button');
if(pages){
 saveSummary.id='look-summary';
 summaryArt.className='look-portrait';
 saveColor.type=duplicate.type=shootSaved.type='button';
 saveColor.id='look-color';duplicate.id='look-rename';shootSaved.id='shoot-saved';
 saveColor.onclick=()=>{originalColors=!originalColors;render();};
 saveSummary.append(summaryArt,saveScope,saveColor);
 $('collection-look-note').after(saveSummary);
 $('collection-look-name').parentElement.after(duplicate);
 $('fitting-message').after(shootSaved);
 shootSaved.hidden=true;
}
function lookPortrait(target,look){
 renderAvatar(target,{...look,fair:{style:look.fabric||0}},{outfit:look.equipped,mini:true,decorative:true});
}
async function confirmReplace(index,look,value,opener){
 const old={...look,body:modelOf(value),fabric:look.fabric??value.fair?.style};
 const next={...studioAppearance(displayModel(value)),equipped:{...value.equipped,...draft}};
 const pair=document.createElement('div');
 pair.id='look-pair';
 const arts=[];
 for(const label of [labels((index+1)+'번 · 기존','Slot '+(index+1)),labels('저장할 모습','New look')]){
  const column=document.createElement('div'),art=document.createElement('span');
  column.append(art,label);pair.append(column);arts.push(art);
 }
 const confirmed=confirmAction(msg('“{0}” 코디를 현재 미리보기로 덮어 저장할까요?',look.name),msg('덮어 저장'),{content:pair,opener});
 lookPortrait(arts[0],old);lookPortrait(arts[1],next);
 try{return await confirmed;}finally{releaseAvatar(pair);}
}
function updateSaveSummary(value,looks,enabled,unpaid){
 saveSummary.hidden=duplicate.hidden=true;
 if(!savingLook){releaseAvatar(summaryArt);return;}
 saveSummary.hidden=false;
 const model=displayModel(value);
 const draftLook={...studioAppearance(model),equipped:{...value.equipped,...draft}};
 const index=looks.findIndex(l=>l&&wearing({...model,equipped:draftLook.equipped},l));
 const free=looks.findIndex(x=>!x);
 saveScope.textContent=unpaid?labels('미보유 옷 포함','Unowned items'):
  (modelOf(value)==='male'?labels('남성','Men'):labels('여성','Women'))+' · '+
  (free>=0?labels((free+1)+'번 빈칸','Free slot '+(free+1)):labels('6칸 사용 중','6 slots used'));
 lookPortrait(summaryArt,draftLook);
 saveColor.hidden=!customColors(dressed(value));
 saveColor.disabled=!enabled||!!pendingLook;
 saveColor.textContent=originalColors?labels('원래 색 ⇄','Original ⇄'):fitting?.dyes?labels('시착 색 ⇄','Trial ⇄'):labels('내 염색 ⇄','My dye ⇄');
 saveColor.setAttribute('aria-pressed',String(originalColors));
 if(index>=0&&!unpaid){
  duplicate.hidden=false;duplicate.disabled=!enabled||!!pendingLook;
  duplicate.textContent=labels((index+1)+'번과 같아요 · 이름만 변경','Same as #'+(index+1)+' · Rename');
  duplicate.onclick=()=>{
   const name=lookInput.value.trim();
   if(!name){lookInput.focus();lookStatus(labels('새 이름을 입력해 주세요.','Enter a new name.'));return;}
   void storeLook(index,name);
  };
 }
}
function afterSave(job){
 if(!$('fitting-sheet').open||looksPanel.hidden||modelOf(readAvatar().value)!==job.body)return;
 shootSaved.textContent=labels((job.index+1)+'번 코디로 촬영하기','Shoot look #'+(job.index+1));
 shootSaved.hidden=false;
 shootSaved.onclick=()=>{
  const current=collectionOf(changeModel(window.runway.value,job.body).value).looks[job.index];
  if(!current||JSON.stringify(current)!==JSON.stringify(job.expected)){
   shootSaved.hidden=true;lookStatus(labels('다른 곳에서 코디가 바뀌었어요.','This look has changed.'));return;
  }
  shootSaved.hidden=true;
  openPanel('outfit-export',{slot:job.index+1,body:job.body});
 };
}
const wearNotice=document.createElement('small');
wearNotice.className='wear-notice';
wearNotice.setAttribute('role','status');
const lookInput=$('collection-look-name');
lookInput.addEventListener('input',()=>{lookEdit++;shootSaved.hidden=true;});
lookInput.enterKeyHint='done';
lookInput.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)lookInput.blur();});
function lookStatus(text){
 if($('fitting-sheet').open&&!looksPanel.hidden)$('fitting-message').textContent=text;
}
// A saved look includes dye channels (including index zero), eyes and fabric.
// Older saves can omit dyes, eye shape and fabric. Match loadAvatarLook defaults.
function wearing(value,look){
 const dyes=value.dyes??{},colors=look.dyes??{};
 return value.skin===look.skin&&value.face===look.face&&(value.eyeShape||'classic')===(look.eyeShape||'classic')&&
  (look.fabric===undefined||look.fabric===(value.fair?.style||0))&&
  avatarSlots.every(({id})=>value.equipped[id]===look.equipped[id])&&
  Object.keys(dyes).length===Object.keys(colors).length&&Object.keys(colors).every(k=>colors[k]===dyes[k]);
}
function wearStatus(text,warning=false){
 if(!$('fitting-sheet').open||looksPanel.hidden)return;
 wearNotice.classList.toggle('warning',warning);
 if(wearNotice.textContent!==text)wearNotice.textContent=text;
}
function finishWear(job){
 const value=window.runway.value,n=job.index+1;
 const worn=(value.body||'female')===job.body&&wearing(value,job.expected);
 // A late confirmation must not clear a preview started after closing the sheet.
 if(worn&&job.preview===draft){commitPreview(value);lastWorn=job.index;}
 wearStatus(worn?labels(n+'번 코디를 입었어요','Wearing #'+n):labels('착용을 확인하지 못했어요','Wear not confirmed'),!worn);
}
async function wearLook(index,look){
 if(busy||pendingLook)return;
 const value=readAvatar().value;
 if(modelOf(value)===modelOf(window.runway.value)&&wearing(value,look)){
  finishWear({index,expected:look,body:modelOf(value),preview:draft});render();return;
 }
 const job={index,expected:look,body:value.body||'female',preview:draft,wear:true,phase:'wearing'};
 pendingLook=job;busy=true;
 // Keep the rack and stage unchanged while the server validates this slot.
 renderLooks(value,false);
 const result=await loadLook(index,modelOf(value)===modelOf(window.runway.value)?undefined:{body:modelOf(value)});
 busy=false;
 if(result.reason==='pending'){
  job.phase='waiting';
  return checkLook();
 }
 finishLook(job,result.ok);
}
function finishLook(job,ok){
 if(job!==pendingLook)return;
 pendingLook=null;
 if(job.wear){finishWear(job);render();return;}
 if(ok&&job.edit===lookEdit&&lookInput.value===job.text){lookInput.value='';afterSave(job);}
 lookStatus(ok?labels((job.index+1)+'번 칸에 코디를 저장했어요.','Saved to slot '+(job.index+1)+'.'):
  labels('저장이 확인되지 않았어요. 이 칸을 확인하고 다시 저장하세요.','Save not confirmed. Review the slot and save again.'));
 render();
}
// A lost response can mean the save or outfit change succeeded. Never replay a write,
// especially when the slot may already hold a different outfit.
async function checkLook(){
 const job=pendingLook;
 if(!job||job.phase!=='waiting')return;
 job.phase='checking';
 render();
 if(!await window.runway.confirmWallet()){
  job.phase='waiting';render();return;
 }
 if(job.wear){finishLook(job);return;}
 const saved=collectionOf(changeModel(window.runway.value,job.body).value).looks[job.index];
 const same=window.runway.rev>job.rev&&saved&&JSON.stringify(saved)===JSON.stringify(job.expected);
 finishLook(job,!!same);
}
async function storeLook(index,name){
 const patch={...draft},text=lookInput.value,edit=lookEdit;
 if(!pages){
  const r=await mutate(()=>saveLook(index,name,patch),msg('코디를 저장했어요.'));
  if(r?.ok&&lookEdit===edit&&lookInput.value===text)lookInput.value='';
  return;
 }
 if(busy||pendingLook)return;
 const value=readAvatar().value;
 const style=studioAppearance(displayModel(value));
 const preview=saveStudioLook(window.runway.value,index,name,patch,style);
 if(!preview.ok){lookStatus(msg('미리 입은 옷을 구매한 뒤 코디를 저장해 주세요.'));return;}
 const stored=changeModel(preview.value,style.body).value;
 const job={index,body:style.body,expected:stored.collection.looks[index],rev:window.runway.rev,text,edit,phase:'saving'};
 shootSaved.hidden=true;
 pendingLook=job;busy=true;
 render();
 const result=await saveLook(index,name,patch,style);
 busy=false;
 if(result.reason==='pending'){
  job.phase='waiting';
  return checkLook();
 }
 finishLook(job,result.ok);
}
window.addEventListener('online',checkLook);
window.addEventListener('pageshow',checkLook);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkLook();});
if(pages){
 lookModes.className='look-modes';lookModes.hidden=true;
 lookModes.setAttribute('role','group');
 lookModes.setAttribute('aria-label',labels('코디 관리','Manage looks'));
 for(const save of [false,true]){
  const b=document.createElement('button');b.type='button';
  b.dataset.lookMode=save?'save':'load';
  b.setAttribute('aria-controls','collection-looks');
  b.textContent=save?labels('현재 코디 저장','Save outfit'):labels('불러오기','Load');
  b.onclick=()=>{
   if(busy||pendingLook?.wear||savingLook===save)return;
   wearStatus('');
   savingLook=save;shootSaved.hidden=true;
   $('fitting-message').textContent='';
   $('fitting-sheet').querySelector('.sheet-content').scrollTop=0;
   render();
  };
  lookModes.append(b);
 }
 $('fitting-sheet').querySelector('.sheet-content').before(lookModes);
 availableScenes.id='available-scenes';availableScenes.type='button';
 availableScenes.setAttribute('aria-pressed','true');
 availableScenes.setAttribute('aria-controls','collection-backgrounds');
 availableScenes.onclick=()=>{
  availableScenes.setAttribute('aria-pressed',String(availableScenes.getAttribute('aria-pressed')!=='true'));
  render();
 };
 $('collection-backgrounds').before(availableScenes);
}
window.addEventListener('teum-looks-open',()=>{
 if(pages&&!looksPanel.hidden){
  savingLook=pendingLook?!pendingLook.wear:!collectionOf(readAvatar().value).looks.some(Boolean);
  $('fitting-title').textContent=labels('코디 저장·입기','Saved looks');
  $('fitting-title').after(wearNotice);wearNotice.textContent='';
  lookModes.hidden=false;
 }
 if(pages)$('fitting-sheet').querySelector('.sheet-content').scrollTop=0;
 render();
});
$('fitting-sheet').addEventListener('close',()=>{
 lookModes.hidden=true;wearNotice.remove();
 shootSaved.hidden=true;releaseAvatar(summaryArt);
 releaseAvatar($('collection-looks'));
 appearance.release();
 $('collection-backgrounds').replaceChildren();
 sceneryLoader.disconnect();
});
function renderLooks(value,enabled){
 if(!$('fitting-sheet').open||looksPanel.hidden)return;
 const container=$('collection-looks');
 const looks=collectionOf(value).looks;
 if(pages){
  if(pendingLook?.wear){
   const phase=pendingLook.phase;
   if(phase==='waiting')wearStatus(labels('연결되면 다시 확인해요','Checking on reconnect'),true);
   else wearStatus(phase==='wearing'?labels('입는 중…','Putting on…'):labels('착용 확인 중…','Checking…'));
  }else if(pendingLook){
   const n=pendingLook.index+1;
   const phase=pendingLook.phase;
   lookStatus(phase==='waiting'?labels('연결 후 '+n+'번 칸을 다시 확인해 주세요.','Reconnect and check slot '+n+'.'):
    phase==='saving'?labels(n+'번 칸에 저장 중…','Saving to slot '+n+'…'):labels(n+'번 칸 확인 중…','Checking slot '+n+'…'));
  }
  const count=looks.filter(Boolean).length;
  const [load,save]=lookModes.children;
  save.disabled=!!pendingLook?.wear;
  load.disabled=!count;load.setAttribute('aria-pressed',String(!savingLook));
  load.textContent=labels('불러오기','Load')+' · '+count;
  save.setAttribute('aria-pressed',String(savingLook));
  $('collection-look-note').hidden=true;
  $('collection-look-name').parentElement.hidden=!savingLook;
  container.classList.toggle('saving-looks',savingLook);
 }
 const temp=$('mix-shelf');temp.replaceChildren();
 const unpaid=Object.values(draft).some(id=>id&&!owns(value.owned,id));
 if(pages)updateSaveSummary(value,looks,enabled&&!comparing,unpaid);
 const option=(label,run)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;temp.append(b);
 };
 if(unpaid||shelf){
  const hint=document.createElement('p');
  hint.textContent=msg('이 탭에서만 보관해요. 구매하거나 포인트를 쓰지 않아요.');
  temp.append(hint);
 }
 if(unpaid)option(msg('미보유 코디 임시 보관'),()=>{
  keepPreview({...value.equipped,...draft});render();say(msg('미리 입은 옷을 임시 보관했어요.'));
 });
 if(shelf){
  option(msg('임시 코디 입어 보기'),()=>{$('fitting-sheet').close();previewOutfit(shelf);});
  option(msg('임시 보관함 비우기'),()=>{keepPreview(null);render();});
 }
 // Keep the canvas target keyed by slot. renderAvatar already replaces only
 // changed images, and releaseAvatar disposes removed rows and closed sheets.
 const previous=new Map([...container.children].map(row=>[Number(row.dataset.lookIndex),row]));
 let next=container.firstElementChild;
 const match=i=>looks[i]&&wearing(value,looks[i]);
 const wornIndex=pages&&modelOf(value)===modelOf(window.runway.value)?
  (match(lastWorn)?lastWorn:looks.findIndex((_,i)=>match(i))):-1;
 looks.forEach((look,index)=>{
  if(pages&&!savingLook&&!look)return;
  const row=previous.get(index)||document.createElement('div');
  previous.delete(index);
  row.dataset.lookIndex=index;row.className='collection-look';
  if(row!==next)container.insertBefore(row,next);
  next=row.nextElementSibling;
  const name=row.querySelector('strong')||document.createElement('strong');name.textContent=look?.name||msg('코디 ')+(index+1);
  if(pages&&look&&savingLook)name.textContent=(index+1)+' · '+look.name;
  const save=row.querySelector('[data-save-look]')||document.createElement('button');save.type='button';save.textContent=look?msg('덮어 저장'):msg('이 칸에 저장');save.disabled=!enabled||unpaid||comparing;
  save.dataset.saveLook=index;save.removeAttribute('title');save.removeAttribute('aria-label');
  save.onclick=async()=>{
   if(pendingLook)return;
   const rev=window.runway?.rev;
   if(look){
    if(pages)save.focus({preventScroll:true});
    if(pages?!await confirmReplace(index,look,value,save):
      !await confirmAction(msg('“{0}” 코디를 현재 미리보기로 덮어 저장할까요?',look.name),msg('덮어 저장')))return;
   }
   if(rev!==window.runway?.rev){
    lookStatus(labels('기록이 바뀌었어요. 코디를 다시 확인해 주세요.','Outfits changed. Review this slot again.'));
    render();return;
   }
   const name=lookInput.value.trim()||look?.name||msg('코디 ')+(index+1);
   void storeLook(index,name);
  };
  const load=row.querySelector('[data-load-look]')||document.createElement('button');
  load.type='button';load.dataset.loadLook=index;
  const awaiting=pendingLook?.wear&&pendingLook.index===index;
  const worn=pages&&look&&!pendingLook?.wear&&wornIndex===index;
  if(worn)load.setAttribute('aria-current','true');else load.removeAttribute('aria-current');
  if(awaiting){
   const phase=pendingLook.phase;
   load.disabled=phase!=='waiting';
   load.textContent=phase==='waiting'?labels('다시 확인','Check again'):
    phase==='wearing'?labels('입는 중…','Wearing…'):labels('확인 중…','Checking…');
   load.onclick=checkLook;
  }else{
   load.disabled=!enabled||!look||!!worn||!!pendingLook;
   load.textContent=worn?labels('✓ 착용 중','✓ Worn'):msg('입기');
   load.onclick=pages?()=>wearLook(index,look):()=>{
    selected=null;void mutate(()=>loadLook(index),msg('저장한 코디로 갈아입었어요.'),true);
   };
  }
  const stamp=row.querySelector('.look-stamp')||document.createElement('span');stamp.className='look-stamp';
  if(pages){
   const action=savingLook?save:load;
   action.setAttribute('aria-label',name.textContent+' · '+action.textContent);
   if(look&&(row.firstElementChild!==stamp||row.lastElementChild!==action))row.replaceChildren(stamp,name,action);
  }else if(look&&row.lastElementChild!==load)row.replaceChildren(stamp,name,save,load);
  if(look)renderAvatar(stamp,{...value,...look,eyeShape:look.eyeShape,dyes:look.dyes,fair:{style:look.fabric??value.fair?.style}},{mini:true,decorative:true});
  else{
   save.setAttribute('aria-label',name.textContent+' · '+save.textContent);
   save.title=save.textContent;
   save.textContent='＋  '+String(index+1).padStart(2,'0');
   if(stamp.isConnected)releaseAvatar(stamp);
   row.classList.add('empty-look');if(row.firstElementChild!==save)row.replaceChildren(save);
  }
  if(pendingLook&&!pendingLook.wear){
   save.disabled=true;
   if(index===pendingLook.index){
    load.disabled=true;
    const phase=pendingLook.phase;
    save.textContent=phase==='waiting'?labels('다시 확인','Check again'):phase==='saving'?labels('저장 중…','Saving…'):labels('확인 중…','Checking…');
    save.setAttribute('aria-label',(index+1)+' · '+save.textContent);
    save.disabled=phase!=='waiting';
    save.onclick=checkLook;
   }
  }
 });
 for(const row of previous.values()){releaseAvatar(row);row.remove();}
}
// Only paint visible chapter art. Prefix every SVG's local definitions separately.
const sceneryLoader=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!target.isConnected)continue;
  const id=target.dataset.scene;
  target.innerHTML=scenery(id,'picker-'+id);
  sceneryLoader.unobserve(target);
 }
});
function renderBackgrounds(value,enabled){
 const container=$('collection-backgrounds');
 if(!$('fitting-sheet').open||container.closest('[hidden]'))return;
 sceneryLoader.disconnect();container.replaceChildren();
 const unlocked=unlockedPrizes(readJourney().value);
 const onlyAvailable=pages&&availableScenes.getAttribute('aria-pressed')==='true';
 if(pages)availableScenes.textContent=(onlyAvailable?'✓ ':'')+labels('사용 가능한 배경만 보기','Show unlocked only')+' · '+(unlocked.length+1);
 for(const prize of [{id:'studio',background:msg('기본 피팅룸'),name:msg('기본'),symbol:'○'},...regionPrizes]){
  const available=prize.id==='studio'||unlocked.some(p=>p.id===prize.id);
  if(onlyAvailable&&!available)continue;
  const button=document.createElement('button');button.type='button';button.dataset.background=prize.id;
  const preview=document.createElement('span');
  preview.className='scene-art';preview.setAttribute('aria-hidden','true');
  preview.dataset.scene=prize.id;
  if(prize.id!=='studio')sceneryLoader.observe(preview);
  button.append(preview,prize.background);
  if(!available){
   button.classList.add('locked-scene');
   const requirement=document.createElement('small');
   requirement.textContent=prize.name===prize.background?(language==='en'?'Clear region':'지역 완주'):
    prize.name+msg(' 완주로 해금');
   button.append(requirement);
  }else if(prize.badge)button.title=prize.badge;
  button.disabled=!enabled||!available;
  const selectedBackground=unlocked.some(p=>p.id===collectionOf(value).background)?collectionOf(value).background:'studio';
  button.setAttribute('aria-pressed',String(selectedBackground===prize.id));
  button.onclick=()=>void mutate(()=>setAvatarBackground(prize.id),msg('배경을 적용했어요.'));
  container.append(button);
 }
}
window.addEventListener('teum-avatar-art-ready',event=>{if(!event.detail?.target||event.detail.target===$('avatar-stage'))render();});
window.addEventListener('teum-avatar-changed', () => { if (!busy) render(); });
window.addEventListener('storage', event => { if (!event.key||event.key==='teum-avatar-v1'||event.key==='teum-journey-v1') render(); });
window.addEventListener('hashchange', () => {
 if (location.hash.slice(1).split('?')[0] !== 'avatar') {
  fitting=null;clearPreview();
  return;
 }
 loadLinkedItem();
 requestAnimationFrame(()=>{render();alignRack();});
});
for(const b of document.querySelectorAll('[data-avatar-tab]'))b.onclick=()=>switchTab(b.dataset.avatarTab);
for(const b of document.querySelectorAll('[data-availability]'))b.onclick=()=>{
 if(b.dataset.availability==='claim'){showGifts();return;}
 filter=b.dataset.availability;
 if(filter==='rewards'&&!setSlots.includes(slot))slot='top';
 if((filter==='rewards'&&!currentSet()?.chapter)||(filter==='affordable'&&currentSet()?.chapter))picker.value='';
 browse();
};
$('favorite-filter').onclick=()=>{favoritesOnly=!favoritesOnly;browse();};
filterButton.onclick=()=>filters(true);
$('avatar-search').oninput=browse;
$('avatar-sort').onchange=browse;
picker.onchange=()=>{
 const choice=picker.value;
 resetFilters();
 picker.value=choice;
 if(choice==='classic')themed=false;
 if((currentSet()?.chapter||currentSet()?.prices)&&!setSlots.includes(slot)&&
    !(tab==='wardrobe'&&slot==='accessory'&&hasRegionPin(readAvatar().value,choice)))slot='top';
 browse();
};
$('edition-set').onclick=()=>{if(pages)filters(false);previewSet(themed);};
$('edition-set').addEventListener('teum-preview-set',({detail:{themed:design,setId}})=>{
 previewSet(design,setId);
});
function previewSet(useTheme,albumSet){
 if(busy)return;
 const set=currentSet(albumSet);
 if(!set)return;
 checkpoint();
 if(albumSet&&pages){
  albumOrigin??=snapshotRack();
  originalColors=customColors(readAvatar().value,'top');
 }
 themed=useTheme;
 const {owned}=readAvatar().value;
 tab=set.pieces.every(i=>owns(owned,i.id))?'wardrobe':'shop';
 resetFilters();picker.value=set.id;
 detail=false;
 draft={...draft,...designPatch(set.patch,themed)};selected=draft.top;slot='top';
 $('avatar-stage').dataset.playWeave=set.id;
 if(Object.values(draft).some(id=>id&&!owns(owned,id)))tab='shop';
 browse();
 revealRack({showSet:true});
}
function loadLinkedItem(){
 fitting=null;resetTools();
 const query=new URLSearchParams(location.hash.split('?')[1]);
 const request=itemById(query.get('item'));
 if(window.runway&&query.has('boxGoal')){
  const piece=itemById(query.get('boxGoal')),origin=location.hash;
  if(piece?.box||piece?.reward)requestAnimationFrame(()=>{
   if(location.hash===origin)window.dispatchEvent(new CustomEvent('teum-box',{detail:piece}));
  });
 }
 if(pages&&request&&query.get('fitting')==='1'&&owns(window.runway.value.owned,request.id)){
  fitting={body:request.body||'female'};
 }
 const item=request&&activeItem(request,readAvatar().value);
 // Switching back via a deep link is itself a new selection. Discard the
 // previous model's editor state before populating the new rack.
 if(currentBody&&currentBody!==modelOf(readAvatar().value)){
  currentBody=null;lookInput.value='';lookEdit++;lastWorn=-1;
  if(shootSaved)shootSaved.hidden=true;
  releaseAvatar(grid);
 }
 if(item)recordPreview();
 linkedChoice=query.get('choose')==='1'&&item?.reward?item.id:null;
 resetFilters();
 say('');
 tab=(item?!owns(readAvatar().value.owned,item.id):query.get('view')==='shop')?'shop':'wardrobe';
 slot=item?.slot||'top';
 selected=item?.id??null;
 draft=item?{[item.slot]:item.id}:{};
 picker.value=item?.edition||item?.theme||(query.has('sale')?globalThis.runway?.pricing?.themeId:query.get('theme')||'')||'';
 const goal=query.has('goal')&&targetFor(readAvatar().value);
 const previous=query.has('boxGoal')?null:goal?{origin:location.hash,patch:goal.outfit}:recalledPreview(readAvatar().value);
 if(query.has('book')){
  const id=query.get('book'),origin=location.hash;
  requestAnimationFrame(()=>{
   if(location.hash===origin)$('lookbook-open').dispatchEvent(new CustomEvent('teum-open-album',{detail:{id,compare:query.get('compare')}}));
  });
 }
 if(query.has('gifts')){showGifts();return;}
 if(query.has('reward'))requestAnimationFrame(()=>{if(document.body.dataset.view==='avatar')openPanel('collection-prizes');});
 if(previous&&(previous.origin===location.hash||query.has('resume')||(!query.has('view')&&!query.has('reward')&&!item))){
  draft={...previous.patch};
  const owned=readAvatar().value.owned;
  const pending=Object.values(draft).find(id=>id&&!owns(owned,id));
  tab=pending?'shop':'wardrobe';
  selected=pending||Object.values(draft).find(Boolean);
  slot=itemById(selected)?.slot||'top';
  picker.value='';
  say(msg('입어 보던 코디를 불러왔어요.'));
  rememberPreview(null);
 }
 themed=!!itemById(selected||readAvatar().value.equipped[slot])?.regular;
 reveal=!!selected;
 grid.scrollLeft=grid.scrollTop=0;
}
function alignRack(returning=false){
 if(pages)return;
 if(document.body.dataset.view!=='avatar'||filter==='claim')return;
 const shop=grid.closest('.avatar-shopping');
 shop.scrollTop=0;
 if(selected){revealRack();return;}
 // On a short screen the optional free-gift banner may cost a whole row.
 // Bring the tabs up to the top if a price would fall below the viewport.
 const card=grid.querySelector('.avatar-item');
 if((returning||globalThis.runway)&&card&&document.body.classList.contains('phone')&&card.getBoundingClientRect().bottom>shop.getBoundingClientRect().bottom){
  shop.scrollTop=globalThis.runway?card.getBoundingClientRect().bottom-shop.getBoundingClientRect().bottom+6:
   shop.querySelector('.avatar-tabs').getBoundingClientRect().top-shop.getBoundingClientRect().top;
 }
}
if(document.body.dataset.view==='avatar')loadLinkedItem();
render();requestAnimationFrame(()=>alignRack());initialWallet.then(r=>{ready=true;render();if(!r.ok)say(msg('저장 기능을 사용할 수 없어 구매와 착장 변경을 저장하지 못할 수 있어요.'));});

for(const button of document.querySelectorAll('[data-avatar-pose]'))button.onclick=()=>{pose=button.dataset.avatarPose;render();};
const zoomModes=document.createElement('div');
zoomModes.className='zoom-modes';
zoomModes.setAttribute('role','group');
zoomModes.setAttribute('aria-label',msg('확대 부위'));
for(const [mode,title] of [['full',msg('전신')],['part',''],['hair',labels('얼굴','Face')]]){
 const b=document.createElement('button');
 b.type='button';
 if(mode!=='hair')b.classList.add('panel-icon');
 b.id='zoom-'+mode;b.dataset.zoom=mode;b.textContent=title;
 b.onclick=()=>{zoomView=mode;render();};
 zoomModes.append(b);
}
// This is a camera control. Never place a null hat in the user's draft.
let bareHead=false;
const zoomHat=document.createElement('button');
zoomHat.id='zoom-hat-toggle';
zoomHat.type='button';
zoomHat.onclick=()=>{bareHead=!bareHead;render();};
zoomModes.append(zoomHat);
$('avatar-zoom-stage').before(zoomModes);
// An isolated full-body fitting. Re-tapping a pose plays it again without
// changing the outfit, the original mirror, or the photo editor's selection.
const poseBar=document.createElement('div');
if(pages){
 poseBar.id='mirror-poses';
 poseBar.setAttribute('role','group');
 poseBar.setAttribute('aria-label',labels('전신 동작 미리보기','Preview full-body poses'));
 for(const [id,title] of [['idle',labels('기본','Rest')],['runway',labels('걷기','Walk')],
   ['wave',labels('인사','Wave')],['victory',labels('승리','Win')]]){
  const button=document.createElement('button');
  button.type='button';button.dataset.mirrorPose=id;button.textContent=title;
  button.onclick=()=>{
   if(id==='idle'&&mirrorPose==='idle')return;
   mirrorPose=id;replay++;render();
  };
  poseBar.append(button);
 }
 $('avatar-zoom-stage').after(poseBar);
 $('avatar-zoom-dialog').querySelector('p').textContent=labels('포즈를 바꿔도 착용과 저장은 그대로예요.','Poses keep your worn and saved outfits unchanged.');
}
$('avatar-zoom').onclick=()=>{
 bareHead=false;mirrorPose='idle';replay=0;
 zoomView=detail?'part':'full';
 const dialog=$('avatar-zoom-dialog');
 dialog.showModal();
 if(pages)guardDialog(dialog,$('avatar-zoom'));
 render();
};
$('avatar-zoom-close').onclick=()=>$('avatar-zoom-dialog').close();$('avatar-zoom-dialog').addEventListener('close',()=>releaseAvatar($('avatar-zoom-stage')));
window.addEventListener('hashchange',()=>{if(location.hash.slice(1).split('?')[0]!=='avatar'&&$('avatar-zoom-dialog').open)$('avatar-zoom-dialog').close();});
