import {guardDialog} from './dialog-back.mjs';
import {comparePanel} from './garment-compare.mjs';
import {pageItems} from './pager.mjs';
import {language} from './locale.mjs';
import {avatarThemes,itemById,owns} from './avatar-data.mjs';
import {openStylePicks} from './style-picks.mjs';
const t=(ko,en)=>language==='en'?en:ko;

// Static tool pictograms, separate from the labels and their translations.
const symbols={
 face:'M4 11a8 8 0 1 1 16 0v2a8 8 0 0 1-16 0Zm0-1q6 0 9-6 2 5 7 5M9 12v.6M15 12v.6M10 16q2 2 4 0',
 scene:'M3 4h18v16H3Zm0 14 7-8 5 6 2-3 4 5M16 8h.1',
 save:'M9 6a3 3 0 1 1 3 3v2l9 6q2 2-1 2H4q-3 0-1-2l9-6',
 camera:'M2 7h6l1-3h6l1 3h6v13H2Zm6 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z',
 album:'M4 3h16v18H4zM8 3v18m3-13h6v7h-6z',
 style:'M12 3q3 7 9 9-6 2-9 9-2-7-9-9 7-2 9-9ZM5 3v4M3 5h4',
 theme:'M5 17 2 6l6 4 4-7 4 7 6-4-3 11H5Zm1 4h12',
 gift:'M2 7h20v5H2zM4 12v9h16v-9M12 7v14M12 7Q2 6 6 3q3-2 6 4 3-6 6-4 4 3-6 4'
};
function markTool(control,tool){
 control.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="#fff9e6" fill-rule="evenodd" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[tool]+'"/></svg>');
}

// Relocate live controls, so pricing, rewards and selection stay in avatar.mjs.
export function mountRack(render,{clearFilter,weeklySale,toggleColor,toggleHeart}){
 const $=id=>document.getElementById(id);
 const rack=$('avatar-items'),shop=rack.closest('.avatar-shopping'),tabs=shop.querySelector('.avatar-tabs');
 rack.classList.add('rack-cards');
 const filter=$('rack-filters');
 const order=$('avatar-sort');
 const recent=new Option(t('최근 획득순','Newest first'),'recent');
 const unused=new Option(t('저장 코디에 없는 옷','Not in saved looks'),'unused');
 order.options[0].after(recent,unused);
 const bar=document.createElement('div'),controls=document.createElement('div');
 bar.className='rack-pages';
 bar.append(controls);
 const wide=matchMedia('(orientation:landscape) and (max-height:540px)');
 function place(){
  if(wide.matches)document.querySelector('.avatar-dressing').append(bar);
  else rack.after(bar);
 }
 place();
 wide.addEventListener('change',place);
 function sheet(title,id){
  const dialog=document.createElement('dialog');
  dialog.className='rack-panel';dialog.id=id;
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML='<div class="sheet-head"><h2></h2><button type="button">닫기</button></div><div class="rack-content"></div>';
  dialog.querySelector('h2').textContent=title;
  dialog.querySelector('button').textContent=t('닫기','Close');
  dialog.querySelector('button').onclick=()=>dialog.close();
  $('avatar').append(dialog);
  window.addEventListener('hashchange',()=>dialog.close());
  return dialog;
 }
 function button(parent,text,action){
  const b=document.createElement('button');
  b.type='button';b.textContent=text;b.onclick=action;
  parent.append(b);return b;
 }
 // Use the same daily challenge as the deep link. A contextual sale
 // shortcut takes its place in the shop, leaving the wardrobe height intact.
 const daily=$('runway-day'),mirror=document.querySelector('#avatar .avatar-room');
 daily.classList.add('rack-quick');
 mirror.append(daily);
 const sale=button(mirror,'',weeklySale);
 sale.id='sale-link';sale.className='rack-quick';
 let pick;
 const suggest=event=>{if(pick)void openStylePicks(pick,event.currentTarget);};
 const label=t('이 옷으로 코디','Style this');
 const picks=button(mirror,label,suggest);
 picks.id='rack-style-picks';picks.hidden=true;
 picks.setAttribute('aria-haspopup','dialog');
 const studio=sheet(t('스튜디오','Studio'),'rack-studio'),tools=studio.lastElementChild;
 const detail=sheet(t('선택 내역','Selection'),'rack-detail'),summary=detail.lastElementChild;
 tabs.append($('lookbook-open'));
 const launch=button(tabs,t('스튜디오','Studio'),()=>{
  studio.showModal();
  guardDialog(studio,launch);
 });
 launch.id='rack-studio-open';
 launch.setAttribute('aria-haspopup','dialog');
 tabs.append($('filter-toggle'));
 tabs.querySelector('[data-avatar-tab=wardrobe]').textContent=t('옷장','Closet');
 const actions=$('avatar-item-detail');
 const comparison=document.createElement('div');
 comparison.className='garment-comparison';
 comparison.hidden=true;
 let offer,previousOffer,dispose;
 function paintComparison(){
  const key=offer&&JSON.stringify([offer.value.body,offer.items.map(i=>i.id),offer.value.equipped,offer.value.owned]);
  if(key===previousOffer)return;
  dispose?.();dispose=null;
  previousOffer=key;
  comparison.hidden=!offer;
  if(offer)dispose=comparePanel(comparison,offer);
 }
 detail.addEventListener('close',()=>{dispose?.();dispose=null;previousOffer=undefined;});
 const info=button(actions,t('상세','Info'),()=>{
  // Show the total first. Unit prices and individual removal stay together.
  const bundle=$('avatar-bundle');
  if(!bundle.hidden&&bundle.getAttribute('aria-expanded')==='true')bundle.click();
  detail.showModal();
  guardDialog(detail,info);
  paintComparison();summary.scrollTop=0;
 });
 info.setAttribute('aria-haspopup','dialog');
 actions.prepend($('avatar-preview-cancel'),info);
 summary.append(actions.querySelector('.outfit-summary'),comparison,$('avatar-wish'),$('outfit-goal'));
 bar.append($('avatar-undo'),$('avatar-before'),$('avatar-resume'),$('avatar-remove'));
 const clear=button(bar,'',clearFilter);
 clear.id='rack-clear';
 const color=button(bar,'',toggleColor);
 color.id='rack-color';
 const heart=button(actions,'',toggleHeart);
 heart.id='rack-heart';
 const parts=document.createElement('div');
 parts.className='rack-parts';
 $('avatar-slots').before(parts);
 parts.append($('avatar-slots'));
 const options=document.createElement('div');
 options.className='rack-options';
 options.append($('favorite-filter'),shop.querySelector('.rack-designs'));
 filter.querySelector('.filter-actions').before(options);
 const settings=document.createElement('div');
 settings.className='rack-scroll';
 options.before(settings);settings.append(options);
 const group=document.createElement('div');
 group.className='studio-tools';
 tools.append(group);
 for(const [name,tool,note] of [
  [t('외모 · 모델','Model'),'face'],[t('배경','Scene'),'scene'],
  [t('코디 저장·입기','Saved looks'),'save',t('모델별 6칸','6 per model')],
  [t('사진 내보내기','Export photo'),'camera',t('PNG 저장 · 공유','Save or share PNG')]
 ]){
  const control=button(group,name,()=>{studio.close();document.querySelector('[data-pin="'+tool+'"]').click();});
  markTool(control,tool);
  control.setAttribute('aria-haspopup','dialog');
  if(note)control.append(hint(note));
 }
 function hint(text){
  const n=document.createElement('small');n.textContent=text;return n;
 }
 const album=button(group,t('여행 앨범','Travel album'),async()=>{
  album.disabled=true;
  try{
   const {openAlbum}=await import('./solo-studio.mjs');
   if(studio.open){album.disabled=false;album.focus({preventScroll:true});openAlbum();}
  }catch{
   album.lastElementChild.textContent=t('다시 시도하세요','Try again');
  }finally{album.disabled=false;}
 });
 album.id='rack-album';album.setAttribute('aria-haspopup','dialog');
 album.append(hint(t('지역 화보 · 나만 보기','Private covers')));
 const style=button(group,t('오늘의 코디','Daily look'),()=>daily.click());
 style.id='rack-daily';style.setAttribute('aria-haspopup','dialog');
 style.append(hint(t('색 맞추기','Match colors')));
 const rewards=document.createElement('a');
 rewards.id='rp-sets';rewards.href='#hub?tab=rewards&view=set';rewards.textContent=t('테마 수집 보상','Theme rewards');
 markTool(album,'album');markTool(style,'style');markTool(rewards,'theme');markTool($('unclaimed'),'gift');
 const styleLink=button(group,label,suggest);
 styleLink.id='studio-style-picks';styleLink.hidden=true;
 styleLink.setAttribute('aria-haspopup','dialog');
 markTool(styleLink,'save');
 group.append(rewards,$('unclaimed'));
 $('unclaimed').addEventListener('click',()=>studio.close());
 tools.append($('avatar-owned-count'));
 const notes=document.createElement('details');
 notes.innerHTML='<summary>'+t('포인트와 저장 안내','Points and saving')+'</summary>';
 for(const el of document.querySelectorAll('#avatar .avatar-art-credit,#avatar .avatar-earning,#avatar #avatar-save-note,#avatar-legacy .avatar-shopping>.small,#avatar>p.small'))notes.append(el);
 // The public page only has a browser wallet. In this member panel,
 // explain account storage and the separate opt-in for publishing.
 const points=notes.querySelector('p.small:not(#avatar-save-note)');
 if(points)points.textContent=t('게임 포인트는 현금 구매·환전·회원 간 거래를 할 수 없어요.','Game points cannot be bought, cashed out or traded.');
 const privacy=document.createElement('p');
 privacy.textContent=t('코디나 여행 화보를 저장해도 자동으로 공개되지 않아요. 대표 코디는 광장에서 직접 공개해요.','Saving a look or cover keeps it private. Choose Publish in the Plaza to show your outfit.');
 notes.firstElementChild.after($('avatar-save-note'),privacy);
 tools.append(notes);
 const status=$('avatar-status');
 let timeout;
 new MutationObserver(()=>{
  clearTimeout(timeout);
  if(status.textContent)timeout=setTimeout(()=>status.textContent='',status.classList.contains('purchase-saved')?2200:4000);
 }).observe(status,{childList:true});
 function count(){return Math.max(3,Math.min(5,Math.floor((shop.clientWidth+4)/91)));}
 let previous=count();
 window.addEventListener('resize',()=>{
  if(previous!==count()&&document.body.dataset.view==='avatar')render();
 });
 return {
  picks({value,outfit,focus,slot,enabled,tab}){
   // The smaller mirror may have only two rows of touch targets. A second
   // entry in Studio keeps the same action accessible in that case.
   const piece=focus||itemById(outfit[slot]);
   const available=tab==='wardrobe'&&piece&&owns(value.owned,piece.id);
   pick=available?{value,outfit,part:piece.slot}:null;
   for(const b of [picks,styleLink]){
    b.hidden=!available;
    b.disabled=!enabled;
    if(available)b.setAttribute('aria-label',piece.name+' · '+label);
   }
   recent.hidden=unused.hidden=tab!=='wardrobe';
  },
  slice(items,key,focus){
   previous=count();
   rack.style.setProperty('--rack-count',previous);
   return pageItems('rack:'+key,items,previous,controls,rack,render,focus);
  },
  filter(label,narrow){
   clear.hidden=!label;
   clear.title=t('필터 해제','Clear filter')+(label?' · '+label:'');
   clear.setAttribute('aria-label',clear.title);
   const tag=document.createElement('span');
   tag.textContent=label===unused.text?t('미저장','Unused'):label===recent.text?t('최근','New'):label;
   clear.replaceChildren(tag,'×');
   const holder=narrow?parts:tabs;
   if(clear.parentElement!==holder)holder.append(clear);
  },
  color(visible,original,disabled,trial){
   color.hidden=!visible;
   color.disabled=disabled;
   color.textContent=original?t('원래 색 ⇄','Base ⇄'):trial?t('시착 색 ⇄','Trial ⇄'):t('내 염색 ⇄','Dye ⇄');
   color.setAttribute('aria-pressed',String(original));
   color.setAttribute('aria-label',trial?(original?t('원래 색 표시 중 · 시착 색 보기','Original colors · Show trial colors'):t('시착 색 표시 중 · 원래 색 보기','Trial colors · Show original colors')):original?t('원래 색 표시 중 · 내 염색 보기','Original colors · Show my dyes'):t('내 염색 표시 중 · 원래 색 보기','My dyes · Show original colors'));
  },
  heart(item,saved,disabled,preview){
   heart.hidden=!item;
   if(!item)return;
   const holder=preview?actions:bar;
   if(heart.parentElement!==holder)holder.append(heart);
   heart.disabled=disabled;
   heart.dataset.favorite=item.id;
   heart.textContent=saved?'♥':'♡';
   heart.setAttribute('aria-pressed',String(saved));
   heart.title=item.name+' · '+t('즐겨찾기','Favorite');
   heart.setAttribute('aria-label',heart.title);
  },
  update({tab,theme,cost,count,shortage,comparison:nextOffer,pinnable,wishOffer}){
   info.textContent=pinnable?t('목표','Goal'):t('상세','Info');
   info.setAttribute('aria-label',pinnable?t('의상 상세와 목표 설정','Item details and goal'):t('상세','Info'));
   const promo=avatarThemes.find(x=>x.id===globalThis.runway?.pricing?.themeId);
   daily.hidden=tab!=='wardrobe';
   sale.hidden=tab!=='shop'||!promo;
   if(!sale.hidden){
    const active=theme===promo.id;
    sale.textContent=active?t('특가 해제','All items'):t('특가 20%','20% off');
    sale.setAttribute('aria-pressed',String(active));
    sale.title=promo.name+t(' · 이번 주 20% 할인',' · 20% off this week');
    sale.setAttribute('aria-label',sale.textContent+' · '+sale.title);
   }
   style.disabled=daily.disabled;

   offer=nextOffer;
   // A weekly goal can be chosen without scrolling past fitting tools.
   const wish=$('avatar-wish');
   if(wishOffer&&comparison.previousElementSibling!==wish)comparison.before(wish);
   else if(!wishOffer&&comparison.previousElementSibling===wish)comparison.after(wish);
   if(actions.hidden)detail.close();
   else if(detail.open)paintComparison();
   const short=shortage>0;
   const total=cost?t(count+'벌 ',count+' · ')+cost+'P':t(count+'개',String(count));
   const deficit=short?t(shortage+'P 부족',shortage+'P short'):'';
   const label=wishOffer?t('할인','Offer'):offer?t('비교','Compare'):t('상세','Info');
   info.textContent=((count>1||short)?total+(short?' · '+deficit:'')+' ':'')+label+' ⌄';
   info.setAttribute('aria-label',(wishOffer?t('이번 주 한 벌 할인 · ','Weekly discount · '):'')+(offer?t('내 옷 비교 · ','Compare looks · '):'')+t('선택 내역 · '+count+'개','Selection · '+count+(count===1?' item':' items'))+(cost?' · '+cost+' P':'')+(short?' · '+deficit:''));
   actions.classList.toggle('rack-short',short);
   launch.classList.toggle('has-gift',!$('unclaimed').hidden);
   $('lookbook-open').textContent=t('도감','Sets');
  }
 };
}
