import {pageItems} from './pager.mjs';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;

// Relocate live controls, so pricing, rewards and selection stay in avatar.mjs.
export function mountRack(render){
 const $=id=>document.getElementById(id);
 const rack=$('avatar-items'),shop=rack.closest('.avatar-shopping'),tabs=shop.querySelector('.avatar-tabs');
 const filter=$('rack-filters');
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
 const studio=sheet(t('스튜디오','Studio'),'rack-studio'),tools=studio.lastElementChild;
 const detail=sheet(t('선택 내역','Selection'),'rack-detail'),summary=detail.lastElementChild;
 tabs.append($('lookbook-open'));
 const launch=button(tabs,t('스튜디오','Studio'),()=>studio.showModal());
 launch.setAttribute('aria-haspopup','dialog');
 tabs.append($('filter-toggle'));
 tabs.querySelector('[data-avatar-tab=wardrobe]').textContent=t('옷장','Closet');
 const actions=$('avatar-item-detail');
 const info=button(actions,t('상세','Info'),()=>{
  if(!$('avatar-bundle').hidden&&$('avatar-bundle').getAttribute('aria-expanded')!=='true')$('avatar-bundle').click();
  detail.showModal();
 });
 info.setAttribute('aria-haspopup','dialog');
 actions.prepend($('avatar-preview-cancel'),info);
 summary.append(actions.querySelector('.outfit-summary'),$('avatar-wish'),$('outfit-goal'));
 bar.append($('avatar-undo'),$('avatar-before'),$('avatar-resume'),$('avatar-remove'));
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
 for(const [name,selector] of [
  [t('외모 · 모델','Model'),'[data-pin=face]'],[t('배경','Scene'),'[data-pin=scene]'],[t('저장 · 불러오기','Looks'),'[data-pin=save]'],
  [t('사진 · 공유','Share'),'[data-pin=camera]'],[t('염색','Dye'),'#mix-dye'],[t('랜덤 코디','Shuffle'),'#mix-random'],[t('오늘의 코디','Daily look'),'#runway-day']
 ]){
  button(group,name,()=>{studio.close();document.querySelector(selector).click();});
 }
 const rewards=document.createElement('a');
 rewards.id='rp-sets';rewards.href='#hub?tab=rewards&view=set';rewards.textContent=t('수집 보상','Set rewards');
 group.append(rewards,$('unclaimed'));
 $('unclaimed').addEventListener('click',()=>studio.close());
 tools.append($('avatar-owned-count'));
 const notes=document.createElement('details');
 notes.innerHTML='<summary>'+t('포인트와 저장 안내','Points and saving')+'</summary>';
 for(const el of document.querySelectorAll('#avatar .avatar-art-credit,#avatar .avatar-earning,#avatar #avatar-save-note,#avatar-legacy .avatar-shopping>.small,#avatar>p.small'))notes.append(el);
 tools.append(notes);
 const status=$('avatar-status');
 let timeout;
 new MutationObserver(()=>{
  clearTimeout(timeout);
  if(status.textContent)timeout=setTimeout(()=>status.textContent='',4000);
 }).observe(status,{childList:true});
 function count(){return Math.max(3,Math.min(5,Math.floor((shop.clientWidth+4)/91)));}
 let previous=count();
 window.addEventListener('resize',()=>{
  if(previous!==count()&&document.body.dataset.view==='avatar')render();
 });
 return {
  slice(items,key,focus){
   previous=count();
   rack.style.setProperty('--rack-count',previous);
   return pageItems('rack:'+key,items,previous,controls,rack,render,focus);
  },
  update({cost,count,shortage}){
   if(actions.hidden)detail.close();
   const label=shortage>0?t(shortage+' P 부족',shortage+' P short'):count>1?t(count+'개 · 상세',count+' · Info'):t('상세','Info');
   info.textContent=label;
   info.setAttribute('aria-label',t('선택 내역 · '+count+'개','Selection · '+count)+(cost?' · '+cost+' P':''));
   launch.classList.toggle('has-gift',!$('unclaimed').hidden);
   $('lookbook-open').textContent=t('도감','Sets');
  }
 };
}
