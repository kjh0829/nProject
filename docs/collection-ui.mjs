import {targetFor} from './debut.mjs';
import {language} from './locale.mjs';
import {isFor} from './menswear.mjs';
import {prizeLinks} from './stage-prizes.mjs';
import {openEarnings} from './earn.mjs';
import {scenery} from './landscape.mjs';
import {msg} from './locale.mjs';
import {journeyCatalog} from './campaign.mjs';
import {itemById} from './avatar-data.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {readAvatar,setAvatarWish} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v11';
import {collectionOf,regionPrizes,unlockedPrizes} from './collection-core.mjs';

function element(tag,className,text) {
 const el=document.createElement(tag);
 if(className)el.className=className;
 if(text)el.textContent=text;
 return el;
}
export function prizeCopy(prize,unlocked) {
 const box=element('div','collection-prize-copy');
 box.append(element('span','collection-prize-symbol',prize.symbol),
  element('strong','',prize.badge),
  element('p','',prize.background));
 if(unlocked){
  const link=element('a','',msg('기념 배경 고르기 →'));
  link.href='#avatar?reward='+prize.id;
  box.append(link);
 }
 return box;
}
function render() {
 const avatar=readAvatar(),progress=readJourney();
 const value=avatar.value,collection=collectionOf(value),prizes=unlockedPrizes(progress.value);
 const selected=prizes.find(prize=>prize.id===collection.background);
 const background=selected?.id||'studio';
 const scene=document.getElementById('home-landscape');
 if(scene.dataset.region!==background){
  scene.innerHTML=scenery(background,'lobby');
  scene.dataset.region=background;
 }
 for(const room of document.querySelectorAll('.avatar-room,#home .avatar-entry')) {
  room.dataset.collectionBackground=background;
  if(room.classList.contains('avatar-room')){
   const region=journeyCatalog.chapters.find(c=>c.id===background);
   room.style.background=region&&region.firstLevel>20?'linear-gradient(160deg,'+region.color+',#fff1d7)':'';
  }
 }
 for(const el of document.querySelectorAll('[data-home-avatar]')) {
  if(document.body.dataset.view==='home')renderAvatar(el,value,{decorative:true});
  else releaseAvatar(el);
 }
 const badge=document.getElementById('home-region-badge');
 badge.textContent=selected?selected.symbol+' '+selected.badge:prizes.length?prizes.at(-1).symbol+' '+prizes.at(-1).badge:'';
 const targetItem=itemById(collection.wish);
 const goal=targetFor(value);
 const remaining=goal?Object.values(goal.outfit).filter(id=>id&&!value.owned.includes(id)):[];
 const label=remaining.slice(0,2).map(id=>itemById(id).name).join(' + ')+(remaining.length>2?' +'+(remaining.length-2):'');
 const wish=goal?{name:label||msg('내 목표 의상')}:isFor(targetItem,value.body)&&targetItem;
 const url=goal?'#avatar?goal=1':'#avatar?item='+wish?.id;
 for(const target of document.querySelectorAll('[data-wish-target]')) {
  target.replaceChildren();target.hidden=!wish;
  target.classList.toggle('outfit-target',!!goal);
  if(!wish)continue;
  const owned=goal?!goal.cost:value.owned.includes(wish.id),needed=goal?goal.need:Math.max(0,wish.price-avatarBalance(value));
  const copy=element('div','collection-wish-copy');
  copy.append(element('small','','🎯 '+msg('내 목표 의상')),element('strong','',wish.name),
   element('p','',!avatar.writable?msg('저장 상태를 확인해 주세요.'):owned?msg('구매 완료! 다음 코디를 골라보세요.'):needed?needed+msg(' P 더 모으면 구매할 수 있어요.'):msg('지금 구매할 수 있어요!')));
  if(needed&&!owned){
   const n=goal?.rounds??Math.ceil(needed/40);
   copy.append(element('small','',language==='en'?'About '+n+' rounds at 40 P each':'한 판 40 P 기준 약 '+n+'판'));
  }
  const link=element('a','',owned?msg('입어보기 →'):needed?msg('포인트 모으기 →'):msg('구매하고 입기 →'));
  if(needed&&!owned){
   link.href=url;
   link.textContent=msg('퀘스트 · 포인트 모으기');
   link.onclick=e=>{e.preventDefault();openEarnings(goal?goal.outfit:{[wish.slot]:wish.id});};
  }else link.href=url;
  const inspect=element('a','collection-wish-inspect',msg('의상 보기'));inspect.href=url;
  const remove=element('button','collection-wish-clear',msg('목표 해제'));remove.type='button';remove.disabled=!avatar.writable;
  remove.onclick=async()=>{const result=await setAvatarWish(null);if(!result.ok){remove.textContent=msg('저장 실패 · 다시 시도');}};
  const actions=element('div','collection-wish-actions');actions.append(link,inspect,remove);
  target.append(copy,actions);
 }
 const query=new URLSearchParams(location.hash.split('?')[1]||'');
 const resultBox=document.getElementById('puzzle-region-prize');
 const level=Number(query.get('journey'));
 const prize=prizes.find(p=>progress.value.records[level]&&prizeLastLevel(p.id)===level);
 resultBox.hidden=!location.hash.startsWith('#challenge?')||!prize;
 resultBox.replaceChildren();
 if(prize)resultBox.append(element('h3','',msg('지역 완주 기념품')),prizeCopy(prize,true),prizeLinks(prize.id,progress.value,value));
 if(location.hash.startsWith('#avatar')&&query.has('reward')) {
  document.querySelector('.collection-prizes').open=true;
 }
}
// Catalog IDs provide the completion boundary when future region packs are appended.
function prizeLastLevel(id) {
 return journeyCatalog.chapters.find(chapter=>chapter.id===id)?.lastLevel;
}
window.addEventListener('teum-avatar-art-ready',event=>{if(!event.detail?.target)render();});
window.addEventListener('hashchange',render);
window.addEventListener('teum-avatar-changed',render);
window.addEventListener('teum-journey-saved',render);
window.addEventListener('storage',render);
render();
window.addEventListener('teum-local-day',render);
