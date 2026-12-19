import {msg} from './locale.mjs';
import {readAvatar,saveFirstLook,skipFirstLook} from './avatar-store.mjs';
import {welcomeHair} from './avatar-core.mjs';
import {itemById,studioSkins,faces} from './avatar-data.mjs';
import {renderAvatar,releaseAvatar,hasAvatarPreview} from './avatar-runtime.mjs?canvas=studio-wrap-v11';
import {catalog,rewardStatus} from './wardrobe-core.mjs';
import {readJourney} from './journey-saves.mjs';

const $=id=>document.getElementById(id);
const first=$('first-dialog'),sheet=$('fitting-sheet');
const sections=new Map();
for(const b of document.querySelectorAll('[data-sheet]')){
 const key=b.dataset.sheet,panel=document.querySelector('.'+key);
 const heading=panel.querySelector('summary,h2');
 sections.set(key,{panel,title:heading.firstChild.textContent});
 panel.hidden=true;
 sheet.querySelector('.sheet-content').append(panel);
 b.onclick=()=>openPanel(key);
}
export function openPanel(key){
 for(const [id,{panel}] of sections){
  panel.hidden=id!==key;
  if(panel.matches('details'))panel.open=id===key;
 }
 $('fitting-title').textContent=sections.get(key).title;
 $('fitting-message').textContent='';
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
 if(key==='collection-looks')window.dispatchEvent(new Event('teum-looks-open'));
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
document.querySelector('.player-coins').onclick=()=>window.dispatchEvent(new Event('teum-show-earnings'));
window.addEventListener('hashchange',()=>{
 for(const d of [sheet,first,$('earn-dialog')])if(d.open)d.close();
});
let look;
function drawFirst(){
 if(!first.open)return;
 const v=readAvatar().value;
 const save=$('first-save');
 save.disabled=true;
 renderAvatar($('first-art'),{...v,...look},{outfit:{...v.equipped,hair:look.hair},framing:'portrait',onReady:()=>{save.disabled=false;}});
 for(const b of first.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(look[b.dataset.choice]===b.value));
}
for(const [group,items] of [['hair',welcomeHair.map(itemById)],['skin',studioSkins],['face',faces]]){
 for(const it of items){
  const b=document.createElement('button');
  b.type='button';b.dataset.choice=group;b.value=it.id;b.textContent=it.name;
  if(group==='skin')b.style.setProperty('--swatch',it.color);
  b.onclick=()=>{look[group]=it.id;drawFirst();};
  $('first-'+group).append(b);
 }
}
$('first-open').onclick=()=>{
 const v=readAvatar().value;
 look={skin:v.skin,face:v.face,hair:'hair-cocoa'};
 first.showModal();drawFirst();
};
$('first-skip').onclick=async()=>{if(!(await skipFirstLook()).ok)$('welcome-look').hidden=true;};
$('first-save').onclick=async()=>{
 if(!hasAvatarPreview($('first-art')))return;
 $('first-save').disabled=true;
 const result=await saveFirstLook({...look});
 if(result.ok)first.close();
 else {$('first-state').textContent=msg('저장하지 못했어요. 포인트를 차감하거나 착장을 바꾸지 않았습니다.');drawFirst();}
};
first.onclose=()=>releaseAvatar($('first-art'));
window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target)drawFirst();});
export function availableGifts(value,progress){
 return catalog.filter(i=>i.reward&&!value.owned.includes(i.id)&&rewardStatus(i,progress).ready);
}
function refresh(){
 const {value,writable}=readAvatar();
 $('welcome-look').hidden=!writable||!value.welcomeLook||!!value.spent;
 const count=writable?availableGifts(value,readJourney().value).length:0;
 const dot=$('gift-dot'),button=$('unclaimed');
 button.hidden=dot.hidden=!count;
 dot.textContent=count||'';
 dot.title=dot.ariaLabel=button.textContent=msg('무료 의상 {0}개 받기',count);
 document.querySelector('[data-availability=claim]').hidden=!count;
}
for(const event of ['teum-avatar-changed','teum-journey-saved','hashchange','storage'])window.addEventListener(event,refresh);
refresh();
