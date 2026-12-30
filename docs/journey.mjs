import {otherModel} from './runway-core.mjs';
import {dressSample,movePin} from './atelier.mjs';
import {prizeLinks,prizeLabels,milestones} from './stage-prizes.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {msg,formatLocale,language} from './locale.mjs';
import {journeyCatalog,stageNumber,previousLevel,nextJourneyLevel} from './campaign.mjs';
import {journeyMapState,MAP_PAGE_SIZE} from './journey-catalog.mjs';
import {readJourney} from './journey-saves.mjs';
import {readAvatar} from './avatar-store.mjs';
import {regionPrizes,unlockedPrizes} from './collection-core.mjs';
import {prizeCopy} from './collection-ui.mjs?canvas=studio-wrap-v20';
import {trailFor,terrainScene,pinPlacement} from './journey-routes.mjs';
import {createStagePreview} from './stage-preview.mjs';
import {scenery} from './landscape.mjs';
import {stageMapLink} from './stage-entry.mjs';
import {navigateTo} from './navigation.mjs';

const $=id=>document.getElementById(id), {chapters,levels}=journeyCatalog;
const mapURL=(region,page)=>'#journey?'+new URLSearchParams({region,...(page!==undefined?{page:String(page+1)}:{})});
function setLink(el,url){
 if(url){el.href=url;el.removeAttribute('aria-disabled');el.removeAttribute('tabindex');}
 else{el.removeAttribute('href');el.setAttribute('aria-disabled','true');el.tabIndex=-1;}
}
function element(tag,className,text){
 const el=document.createElement(tag);
 el.className=className;
 if(text!==undefined)el.textContent=text;
 return el;
}
const lock='<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" stroke="currentColor" stroke-width="3" fill="none"/><rect x="1" y="9" width="18" height="13" rx="4" fill="currentColor"/><circle cx="10" cy="15" r="2" fill="#fff"/></svg>';
function pathFor(nodes){
 let d='';
 nodes.forEach(([x,y],i)=>{
  if(!i){d='M'+x+' '+y;return;}
  const [lastX,lastY]=nodes[i-1],mid=(lastY+y)/2;
  d+=' C'+lastX+' '+mid+' '+x+' '+mid+' '+x+' '+y;
 });
 return d;
}

function renderMap(m,v){
 const {chapter,visibleLevels,selected,current}=m;
 const region=element('div','journey-region');
 region.setAttribute('role','group');
 region.setAttribute('aria-label',chapter.name);
 const n=visibleLevels.length;
 const [scene,positions]=trailFor(m.chapterIndex,n);
 region.dataset.scene=scene;
 const cleared=visibleLevels.filter(l=>stageNumber(l.id)<=stageNumber(current));
 const road=pathFor(positions);
 region.innerHTML=scenery(chapter.id,'map')+terrainScene(scene,positions)+`<svg class="map-road" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
 <path d="${road}" stroke="#66493742" stroke-width="16"/><path d="${road}" stroke="#fff6d9" stroke-width="12"/>
 <path d="${road}" stroke="#c3ab9c" stroke-width="3" stroke-dasharray="2 8"/>
 <path d="${pathFor(positions.slice(0,cleared.length))}" stroke="#f6ac41" stroke-width="7"/></svg>`;
 const last=positions[cleared.length-1];
 const fog=element('div','map-fog');
 fog.style.height=(last?Math.max(0,last[1]-3):100)+'%';
 fog.setAttribute('aria-hidden','true');
 if(cleared.length<n)region.append(fog);
 region.classList.toggle('stitched',chapter.levelIds.every(id=>v.records[id]));
 const track=element('div','journey-path');
 const long=n>5;
 region.classList.toggle('extended',long);
 if(long)region.style.height=n*78+'px';
 for(const [index,level] of visibleLevels.entries()){
  const record=v.records[level.id], locked=stageNumber(level.id)>stageNumber(current), active=level.id===current&&!m.complete;
  const el=element('button','journey-node'+(record?' completed':'')+(active?' current':'')+(level.id===selected.id?' is-selected':''));
  el.type='button';
  const boss=level.layout?.boss;
  if(boss){
   el.classList.add('boss-node');
   const crown=element('span','guardian-crown');
   crown.setAttribute('aria-hidden','true');
   crown.innerHTML='<svg viewBox="0 0 40 23"><path d="M6 21L2 4L13 10L20 1L27 10L38 4L34 21Z" fill="#ffce51" stroke="#834240" stroke-width="2"/><path d="M20 7l4 6-4 5-4-5Z" fill="#e04b71"/></svg>';
   el.append(crown);
   const sample=element('span','boss-sample');
   sample.dataset.sample=chapter.id+'-top';
   sample.setAttribute('aria-hidden','true');
   sample.classList.toggle('sample-left',positions[index][0]>50);
   el.append(sample);
  }
  el.dataset.level=level.id;
  el.classList.toggle('locked',locked);
  el.style.left=positions[index][0]+'%';
  el.style.top=positions[index][1]+'%';
  el.setAttribute('aria-label',msg('{0}번 {1}{2}',stageNumber(level.id),(boss?msg('보스전')+' · ':'')+level.name,locked?msg(' 잠김, 이전 스테이지를 통과하세요'):record?msg(' 완료, 별 ')+record.stars+msg('개'):msg(' 도전 가능')));
  el.setAttribute('aria-pressed',String(level.id===selected.id));
  if(active)el.setAttribute('aria-current','step');
  el.append(element('b','',String(stageNumber(level.id))));
  if(record)el.append(element('span','node-stars','★'.repeat(record.stars)+'☆'.repeat(3-record.stars)));
  if(locked){const icon=element('i','node-lock');icon.innerHTML=lock;el.append(icon);}
  if(active){
   const pin=element('span','node-pin');
   el.classList.add("pin-on-"+pinPlacement(positions,index));
   const portrait=element('span','map-player');
   pin.append(portrait);
   el.append(pin);
  }
  el.addEventListener('click',()=>selectStage(level.id));
  track.append(el);
 }
 region.append(track);
 $('journey-map').replaceChildren(region);
 const portrait=track.querySelector('.map-player');
 const sample=track.querySelector('.boss-sample');
 if(sample)dressSample(sample,readAvatar().value);
 if(portrait)movePin(portrait,visibleLevels,positions,current,region);
 if(portrait)renderAvatar(portrait,readAvatar().value,{decorative:true,framing:'portrait',mini:true});
}

let selection;
const preview=createStagePreview(delta=>{
 if(!selection)return;
 selectStage(delta<0?previousLevel(selection.id):nextJourneyLevel(selection.id));
});

function revealSelection(center){
 const map=$('journey-map'),node=map.querySelector('.is-selected');
 if(!node||!map.clientHeight)return;
 const rect=node.getBoundingClientRect(),bounds=map.getBoundingClientRect();
 const y=rect.top-bounds.top;
 if(center||y<14||y+rect.height>map.clientHeight-18){
  map.scrollTop+=y+(rect.height-map.clientHeight)/2;
 }
}

function selectStage(id){
 if(!id||!selection)return;
 const {m}=selection,chapter=chapters[levels[id-1].chapter];
 const page=Math.floor(chapter.levelIds.indexOf(id)/MAP_PAGE_SIZE);
 // Browsing does not fill the Back stack with every inspected stage.
 history.replaceState(history.state,'',stageMapLink(id));
 if(chapter!==m.chapter||page!==m.page){render();return;}
 rewards.open=false;
 selection.id=id;
 for(const node of $('journey-map').querySelectorAll('.journey-node')){
  const selected=Number(node.dataset.level)===id;
  node.classList.toggle('is-selected',selected);
  node.setAttribute('aria-pressed',String(selected));
 }
 showSelection(false);
}

function showSelection(center){
 const {id,m,v}=selection;
 preview.update(id,v,m.current);
 const info=$('journey').querySelector('.map-info');
 info.scrollTop=0;
 revealSelection(center);
}
$('journey-current').addEventListener('click',event=>{
 if(!selection||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 selectStage(selection.m.current);
 revealSelection(true);
});

// On phones the prize list borrows the map's exact rectangle. Both the
// selected stage and its play button stay in the same place, even in landscape.
const rewards=$('journey-region-prize').parentElement;
function paintRewards(){
 const value=readAvatar().value;
 for(const link of rewards.querySelectorAll('.stage-loot')){
  const sample=link.querySelector('.sewn-sample');
  if(sample){releaseAvatar(sample);sample.remove();}
  if(rewards.open&&document.body.dataset.view==='journey'){
   const male=link.dataset.sample.startsWith('m-');
   const model=male===(value.body==='male')?value:otherModel(value);
   dressSample(link,{...model,dyes:undefined});
  }
 }
}
const map=$('journey-map'),prizePanel=$('journey-region-prize');
function fitRewards(){
 const overlay=rewards.open&&document.body.classList.contains('phone')&&!$('journey').hidden;
 map.inert=overlay;
 if(!overlay)return;
 const r=map.getBoundingClientRect();
 for(const key of ['left','top','width','height'])prizePanel.style.setProperty('--map-'+key,r[key]+'px');
}
const rewardSize=new ResizeObserver(fitRewards);
rewards.addEventListener('toggle',()=>{
 paintRewards();
 rewardSize.disconnect();
 if(rewards.open){
  prizePanel.scrollTop=0;
  rewardSize.observe(map);
  rewardSize.observe($('journey'));
 }
 fitRewards();
});
window.addEventListener('resize',fitRewards);
$('journey').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&rewards.open&&!e.target.closest('dialog')){
  rewards.open=false;
  rewards.querySelector('summary').focus({preventScroll:true});
 }
});

function render(){
 const previous=$('journey-map').querySelector('.map-player');
 if(previous)releaseAvatar(previous);
 if(document.body.dataset.view!=='journey'){rewards.open=false;preview.close();selection=null;return;}
 const {value:v,writable}=readJourney();
 const m=journeyMapState(journeyCatalog,v,location.hash.split('?')[1]||'');
 const {chapter,chapterIndex,selected,current}=m;
 if(selection?.m.chapter!==chapter)rewards.open=false;
 const select=$('journey-region-select');
 if(select.options.length!==chapters.length)select.replaceChildren(...chapters.map(c=>{
  const option=document.createElement('option');option.value=c.id;return option;
 }));
 chapters.forEach((c,i)=>{select.options[i].textContent=String(i+1).padStart(2,'0')+'  '+c.name;});
 select.value=chapter.id;
 const stars=chapter.levelIds.reduce((sum,id)=>sum+(v.records[id]?.stars||0),0);
 const progress=$('journey-progress'),longRoute=m.visibleLevels.length>5;
 const first=stageNumber(chapter.firstLevel),last=stageNumber(chapter.lastLevel),max=chapter.levelIds.length*3;
 progress.textContent=longRoute?first+'~'+last+' · ★ '+stars+'/'+max:msg('{0}~{1} 스테이지 · ★ {2}/{3}',first,last,stars,max);
 if(window.runway)progress.textContent=progress.textContent.replace('★',language==='en'?'Stars':'지역 별');
 if(longRoute)progress.append(element('span','map-pan-hint',language==='en'?' ↕ Scroll':' ↕ 위아래'));
 setLink($('journey-region-prev'),chapterIndex>0?mapURL(chapters[chapterIndex-1].id):null);
 setLink($('journey-region-next'),chapterIndex<chapters.length-1?mapURL(chapters[chapterIndex+1].id):null);
 for(const [side,index] of [['prev',chapterIndex-1],['next',chapterIndex+1]]){
  const link=$('journey-region-'+side);
  link.style.setProperty('--region-color',chapters[index]?.color||'#d5bbc5');
 }
 $('journey-current').href=stageMapLink(current);
 selection={id:selected.id,m,v};
 const locate=$('journey-current');
 locate.setAttribute('aria-label',msg('현재 위치')+' · '+stageNumber(current));
 locate.title=locate.getAttribute('aria-label');
 locate.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>';
 if(window.runway)locate.append(language==='en'?'Locate':'현재 위치');
 renderMap(m,v);

 const paging=$('journey-page-nav');
 paging.hidden=m.pageCount<=1;
 $('journey-page-label').textContent=msg('{0} / {1} 구간',m.page+1,m.pageCount);
 setLink($('journey-page-prev'),m.page>0?mapURL(chapter.id,m.page-1):null);
 setLink($('journey-page-next'),m.page<m.pageCount-1?mapURL(chapter.id,m.page+1):null);
 const box=$('journey-region-prize'),gift=regionPrizes.find(p=>p.id===chapter.id);
 box.parentElement.hidden=!gift;
 if(gift){
  const earned=unlockedPrizes(v).includes(gift);
  const keys=Object.keys(prizeLabels(chapter)),prizes=milestones(chapter.id,v);
  box.parentElement.querySelector('summary').textContent=msg('의상 보상 {0}/{1}',keys.filter(k=>prizes[k]).length,keys.length);
  box.replaceChildren(prizeCopy(gift,earned),prizeLinks(gift.id,v,readAvatar().value));
  if(rewards.open)paintRewards();
 }
 showSelection(true);
 $('journey-save-status').textContent=writable?'':msg('저장 기록을 확인해 주세요.');
}
$('journey-region-select').addEventListener('change',e=>navigateTo(mapURL(e.target.value)));
window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target&&document.body.dataset.view==='journey')render();});
for(const type of ['teum-journey-saved','storage','hashchange','pageshow'])window.addEventListener(type,render);
render();
window.addEventListener('teum-local-day',render);
