import {navigateTo} from './navigation.mjs';
import {guardDialog} from './dialog-back.mjs';
import {changeModel} from './runway-core.mjs';
import {starterPatch,firstGiftAvailable} from './debut.mjs';
import {msg,language} from './locale.mjs';
import {openEarnings} from './earn.mjs';
import {readAvatar,ensureAvatar,saveFirstLook,skipFirstLook} from './avatar-store.mjs';
import {firstCuts} from './avatar-core.mjs';
import {itemById,studioSkins,faces} from './avatar-data.mjs';
import {renderAvatar,releaseAvatar,hasAvatarPreview} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {availableGifts} from './wardrobe-core.mjs';
import {readJourney} from './journey-saves.mjs';

const $=id=>document.getElementById(id);
const first=$('first-dialog'),sheet=$('fitting-sheet');
// The shared studio crop covers the eyebrows through the chin on both models.
// Use it only for expression swatches. Hair thumbnails retain the silhouette.
export const expressionFrame=[456,88,150,150];
const sections=new Map();
for(const b of document.querySelectorAll('[data-sheet]')){
 const key=b.dataset.sheet,panel=document.querySelector('.'+key);
 const heading=panel.querySelector('summary,h2');
 sections.set(key,{panel,title:heading.firstChild.textContent});
 panel.hidden=true;
 sheet.querySelector('.sheet-content').append(panel);
 b.onclick=()=>openPanel(key);
}
export function openPanel(key,photo={}){
 if(key!=='collection-looks'){
  const tabs=sheet.querySelector('.look-modes');
  if(tabs)tabs.hidden=true;
  sheet.querySelector('.wear-notice')?.remove();
 }
 for(const [id,{panel}] of sections){
  panel.hidden=id!==key;
  if(panel.matches('details'))panel.open=id===key;
 }
 const editing=key==='avatar-base-look';
 sheet.classList.toggle('appearance-on',editing);
 $('fitting-title').textContent=editing?tr('외모 · 무료','Look · Free'):
  globalThis.runway&&key==='outfit-export'?tr('사진 내보내기','Export photo'):sections.get(key).title;
 $('fitting-message').textContent='';
 if(!sheet.open){
  sheet.showModal();
  if(globalThis.runway)guardDialog(sheet,$('rack-studio-open'));
 }
 sheet.scrollTop=0;
 if(key!=='outfit-export')window.dispatchEvent(new Event('teum-looks-open'));
 if(key==='outfit-export'){
  void import('./outfit-export.mjs').then(({openPhoto})=>{
    $('outfit-export-button').disabled=false;
    if(sheet.open&&!sections.get(key).panel.hidden)openPhoto(globalThis.runway?closet?.photoPreview?.():closet?.currentSelection(),photo);
   })
   .catch(()=>{$('fitting-message').textContent=msg('다시 시도해 주세요.');});
 }
 if(['avatar-base-look','outfit-export'].includes(key)){
  void import('./wardrobe-tools.mjs').then(({mount})=>{
   if(sheet.open&&!sections.get(key).panel.hidden)mount(key,sheet);
  }).catch(()=>{$('fitting-message').textContent=msg('다시 시도해 주세요.');});
 }
}
for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=()=>b.closest('dialog').close();
for(const d of [sheet,first,$('earn-dialog')])d.addEventListener('click',event=>{
 if(event.target!==d)return;
 const r=d.getBoundingClientRect();
 if(event.clientY<r.top||event.clientY>r.bottom||event.clientX<r.left||event.clientX>r.right)d.close();
});
document.querySelector('.player-coins').onclick=()=>openEarnings(closet?.currentSelection());
window.addEventListener('hashchange',()=>{
 for(const d of [sheet,first,$('earn-dialog')])if(d.open)d.close();
});
const tr=(ko,en)=>language==='en'?en:ko;
let look,committing=false,awaitingGift=null,giftStatus='';
const setName=id=>$('first-sets').querySelector('button[value="'+id+'"]')?.getAttribute('aria-label')||tr('첫 코디','First look');
function giftActions(){
 const verify=!!awaitingGift;
 $('first-play').hidden=verify||(!window.runway&&!!readJourney().value.records[1]);
 first.classList.toggle('keep-current',keepOption);
 first.classList.toggle('verifying',verify);
 $('first-play').textContent=keepOption?tr('옷장에만 받기','Closet only'):tr('이 모습으로 1판 시작','Save & play stage 1');
 $('first-save').textContent=verify?tr('지급 내역 확인','Check gift'):(keepOption?tr('받고 입기','Claim & wear'):tr('저장하고 홈으로','Save & go home'));
 $('first-skip').disabled=verify;
 for(const b of first.querySelectorAll('[data-choice]'))b.disabled=verify;
}
function suggestedHair(body){
 const v=readAvatar().value,cuts=firstCuts(body);
 return cuts.find(id=>!v.owned.includes(id))??cuts[0];
}
// Use the same model, skin and studio hair layers as the full preview.
function drawCuts(model,outfit){
 if($('first-hair').hidden)return;
 for(const b of $('first-hair').children){
  renderAvatar(b.firstElementChild,model,{outfit:{...outfit,hair:b.value,hat:null},
   framing:'portrait',thumbnail:true,decorative:true});
 }
}
function drawFirst(){
 if(!first.open)return;
 const v=changeModel(readAvatar().value,look.body).value;
 const buttons=[$('first-save'),$('first-play')];
 const items=[look.hair,...Object.values(starterPatch(look.body,look.set))];
 const overlap=items.filter(id=>v.owned.includes(id)).length;
 $('first-state').textContent=giftStatus||(overlap?
  tr('이미 보유한 '+overlap+'개 제외 · 선물은 한 번만 받아요.',overlap+' owned · One gift only.'):
  tr('선물은 한 번, 표정과 피부 톤은 언제든 바꿔요.','One gift. Change expression and skin anytime.'));
 for(const b of buttons)b.disabled=true;
 const outfit={...v.equipped,...starterPatch(look.body,look.set),hair:look.hair};
 const model={...v,skin:look.skin,face:look.face};
 renderAvatar($('first-art'),model,{outfit,onReady:()=>{
  if(!committing)for(const b of buttons)b.disabled=false;
 }});
 renderAvatar($('first-portrait'),model,{outfit,framing:'portrait',thumbnail:true,decorative:true});
 drawCuts(model,outfit);
 for(const b of $('first-sets').children){
  renderAvatar(b.firstElementChild,model,{outfit:{...outfit,...starterPatch(look.body,b.value)},
   mini:true,decorative:true});
 }
 if(!$('first-face').hidden)for(const b of $('first-face').children){
  renderAvatar(b.firstElementChild,{...model,face:b.value},{outfit,frame:expressionFrame,thumbnail:true,decorative:true});
 }
 for(const b of first.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(look[b.dataset.choice]===b.value));
}
function choices(group,items,key=group){
 const row=$('first-'+group);
 if(key==='hair')releaseAvatar(row);else row.replaceChildren();
 for(const it of items){
  const b=document.createElement('button');
  b.type='button';b.dataset.choice=key;b.value=it.id;b.textContent=it.name;
  if(key==='face'||key==='set'){
   const thumb=document.createElement('span');thumb.className='choice-art';thumb.setAttribute('aria-hidden','true');
   b.title=it.name;b.setAttribute('aria-label',it.name);b.prepend(thumb);
  }
  if(key==='hair'||key==='skin'){
   b.title=it.name;
   b.setAttribute('aria-label',it.name);
   b.textContent='';
   if(key==='skin')b.style.setProperty('--swatch',it.color);
   else b.append(document.createElement('span'));
  }
  b.onclick=()=>{
   if(committing||awaitingGift)return;
   giftStatus='';
   if(key==='body'&&look.body!==it.id){
    look.hair=suggestedHair(it.id);
    choices('hair',firstCuts(it.id).map(itemById));
   }
   look[key]=it.id;drawFirst();
  };
  row.append(b);
 }
}
const parts=first.querySelectorAll('.debut-parts button');
function showPart(active){
 if(active.getAttribute('aria-controls')!=='first-face'){
  for(const b of $('first-face').children)releaseAvatar(b.firstElementChild);
 }
 if(active.getAttribute('aria-controls')!=='first-hair'){
  for(const b of $('first-hair').children)releaseAvatar(b.firstElementChild);
 }
 for(const b of parts){
  $(b.getAttribute('aria-controls')).hidden=b!==active;
  b.setAttribute('aria-pressed',String(b===active));
 }
}
parts.forEach((b,index)=>{
 b.textContent=[tr('헤어','Hair'),tr('피부 톤','Skin tone'),tr('표정','Expression')][index];
 b.onclick=()=>{showPart(b);if(!$('first-hair').hidden||!$('first-face').hidden)drawFirst();};
});
choices('model',[{id:'female',name:tr('여성','Woman')},{id:'male',name:tr('남성','Man')}],'body');
choices('sets',[{id:'berry',name:tr('베리','Berry')},{id:'lagoon',name:tr('라군','Lagoon')},{id:'dusk',name:tr('별빛','Starlight')}],'set');
choices('skin',studioSkins);
choices('face',faces);
$('first-title').textContent=tr('첫 코디와 헤어 선물','A free outfit & hairstyle');
if(window.runway){
 $('first-skip').textContent=tr('나중에 받기','Later');
 $('first-open').textContent=tr('첫 코디 입기','First look');
}
let keepOption=false;
function openFirstLook(opener){
 const v=readAvatar().value;
 if(!firstGiftAvailable(v)||first.open)return;
 const fromRewards=location.hash.startsWith('#hub?tab=rewards');
 const progress=readJourney().value;
 const played=Object.keys(progress.records).length>0||Object.values(progress.slots).some(slot=>slot.state.turns.length)||
  Object.values(v.claims).some(claim=>claim.kind==='score');
 keepOption=fromRewards||!!(window.runway&&played);
 const preview=v.welcomeLook&&window.runway?.trialLook;
 const body=awaitingGift?.look.body||preview?.body||v.body||'female';
 choices('hair',firstCuts(body).map(itemById));
 const cut=preview&&firstCuts(body)[preview.set==='lagoon'?1:2];
 look=awaitingGift?.look||{body,set:preview?.set||'berry',skin:v.skin,face:v.face,hair:cut||suggestedHair(body)};
 if(!awaitingGift)giftStatus='';
 giftActions();
 showPart(parts[0]);first.showModal();first.scrollTop=0;drawFirst();
 if(window.runway)guardDialog(first,fromRewards?()=>document.querySelector('.debut-gift'):opener);
}
$('first-open').onclick=()=>openFirstLook($('first-open'));
// Keep the rewards link as a fallback while the fitting tools load.
$('deferred-look')?.addEventListener('click',event=>{
 if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!firstGiftAvailable(readAvatar().value))return;
 event.preventDefault();
 openFirstLook(event.currentTarget);
});
$('first-skip').onclick=async()=>{
 const b=$('first-skip'),start=location.hash;
 b.disabled=true;
 try{
  const result=await skipFirstLook();
  if(!result.ok||!window.runway||start!==location.hash)return;
  window.dispatchEvent(new Event('runway-debut-deferred'));
 }finally{b.disabled=false;}
};
function giftMessage(text){
 giftStatus=text;
 $('first-state').textContent=text;
 $('first-play').disabled=$('first-save').disabled=committing;
}
function giftDone(value){
 const order=awaitingGift;
 const play=order?.play&&first.open&&order.origin===location.hash&&
  value.debut?.body===order.look.body&&value.debut?.set===order.look.set&&value.firstHair===order.look.hair;
 awaitingGift=null;committing=false;giftStatus='';
 if(window.runway)delete window.runway.trialLook;
 first.close();
 if(play)navigateTo('#challenge?journey=1');
 else if(window.runway)window.dispatchEvent(new CustomEvent('runway-debut-claimed',{detail:{name:setName(value.debut?.set)}}));
}
function giftFailed(){
 awaitingGift=null;committing=false;
 giftActions();
 giftMessage(tr('미지급 · 선택한 코디로 다시 시도하세요.','Not received. Try again.'));
}
// A lost response can mean that the one-time gift was already claimed.
// Keep the original choice until the account confirms whether it was granted.
async function checkGift(){
 if(!awaitingGift||committing)return;
 committing=true;
 giftMessage(tr('첫 코디 지급 확인 중…','Checking first look…'));
 const confirmed=await window.runway.confirmWallet();
 if(confirmed){
  const {value}=readAvatar();
  if(!firstGiftAvailable(value))giftDone(value);
  else giftFailed();
 }else{
  committing=false;
  giftMessage(tr('연결 후 지급 내역을 확인하세요.','Reconnect to check your gift.'));
 }
}
async function finishFirst(play){
 if(committing)return;
 if(awaitingGift)return checkGift();
 if(!hasAvatarPreview($('first-art')))return;
 committing=true;
 awaitingGift={look:{...look},play:play&&!keepOption,origin:location.hash};
 giftActions();
 giftMessage(setName(look.set)+tr(' 코디 저장 중…',' · Saving…'));
 const result=await saveFirstLook({...look,keepOutfit:keepOption&&play});
 committing=false;
 if(result.ok||window.runway&&result.value&&!firstGiftAvailable(result.value))giftDone(result.value);
 else if(window.runway&&['pending','stale'].includes(result.reason))await checkGift();
 else giftFailed();
}
if(window.runway){
 window.addEventListener('online',checkGift);
 window.addEventListener('teum-avatar-changed',()=>{
  if(awaitingGift&&!committing&&!firstGiftAvailable(window.runway.value))giftDone(window.runway.value);
 });
}
$('first-play').onclick=()=>finishFirst(true);
$('first-save').onclick=()=>finishFirst(false);
first.onclose=()=>{
 if(awaitingGift)awaitingGift.play=false;
 for(const n of first.querySelectorAll('.choice-art'))releaseAvatar(n);
 releaseAvatar($('first-hair'));releaseAvatar($('first-art'));releaseAvatar($('first-portrait'));};
window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target)drawFirst();});
export {availableGifts};
function refresh(){
 const {value,writable}=readAvatar();
 $('welcome-look').hidden=!writable||!value.welcomeLook||!firstGiftAvailable(value);
 const count=writable?availableGifts(value,readJourney().value).length:0;
 const dot=$('gift-dot'),button=$('unclaimed');
 button.hidden=dot.hidden=!count;
 dot.textContent=count||'';
 dot.title=dot.ariaLabel=button.textContent=msg('무료 의상 {0}개 받기',count);
 document.querySelector('[data-availability=claim]').hidden=!count;
}
for(const event of ['teum-avatar-changed','teum-journey-saved','hashchange','storage'])window.addEventListener(event,refresh);
refresh();
// The first-look row already reserves its height in the member shell.
// Do not accept a tap until the controls above have their event handlers.
$('welcome-look').removeAttribute('inert');

// The welcome gift, wallet and header shortcuts work before the closet is opened.
// The member page already carries the authenticated wallet. Local games
// still initialize their device store and all changes still go to the server.
export const initialWallet=window.runway?.value&&Number.isInteger(window.runway.rev)
 ?Promise.resolve({ok:true,value:readAvatar().value}):ensureAvatar();
let closet,loading;
export async function readyCloset(){return closet||import('./avatar.mjs?wardrobe=5');}
async function enterCloset(){
 if(document.body.dataset.view!=='avatar'||closet||loading)return;
 loading=true;
 const panel=$('avatar-legacy');
 panel.inert=true;
 try{
  closet=await readyCloset();
 }catch{
  // A failed module import stays cached until reload. Keep navigation usable.
  panel.hidden=true;
  if(!$('avatar').querySelector('.closet-retry')){
   const retry=document.createElement('button');
   retry.type='button';retry.className='closet-retry';
   retry.textContent=tr('옷장을 열 수 없어요. 다시 불러오기','Could not open your closet. Reload');
   retry.onclick=()=>location.reload();
   panel.before(retry);
  }
 }finally{panel.inert=false;loading=false;}
}
$('gift-dot').onclick=event=>{
 event.preventDefault();event.stopPropagation();
 if(location.hash==='#avatar?gifts')closet?.showGifts();
 else location.hash='#avatar?gifts';
};
window.addEventListener('hashchange',enterCloset);
enterCloset();
