import {prizeLinks,prizeLabels,milestones} from './stage-prizes.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v11';
import {msg,formatLocale} from './locale.mjs';
import {journeyCatalog,stageNumber,previousLevel} from './campaign.mjs';
import {journeyMapState,MAP_PAGE_SIZE} from './journey-catalog.mjs';
import {readJourney} from './journey-saves.mjs';
import {readAvatar} from './avatar-store.mjs';
import {regionPrizes,unlockedPrizes} from './collection-core.mjs';
import {prizeCopy} from './collection-ui.mjs?canvas=studio-wrap-v11';
import {journeyLevels as designs} from './campaign.mjs';
import {trailFor,terrainScene,boardPreview,pinPlacement} from './journey-routes.mjs';
import {pieces,configFor} from './puzzle-core.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {stageEntry} from './stage-entry.mjs';
import {scenery} from './landscape.mjs';
import {navigateTo} from './navigation.mjs';

const $=id=>document.getElementById(id), {chapters,levels}=journeyCatalog;
const mapURL=(region,page,level)=>'#journey?'+new URLSearchParams({region,...(page!==undefined?{page:String(page+1)}:{}),...(level?{level:String(level)}:{})});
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
 const track=element('div','journey-path');
 const long=n>5;
 region.classList.toggle('extended',long);
 if(long)region.style.height=n*78+'px';
 for(const [index,level] of visibleLevels.entries()){
  const record=v.records[level.id], locked=stageNumber(level.id)>stageNumber(current), active=level.id===current&&!m.complete;
  const el=element('button','journey-node'+(record?' completed':'')+(active?' current':'')+(level.id===selected.id?' is-selected':''));
  el.type='button';
  const boss=designs[level.id-1]?.layout?.boss;
  if(boss){
   el.classList.add('boss-node');
   const crown=element('span','guardian-crown');
   crown.setAttribute('aria-hidden','true');
   crown.innerHTML='<svg viewBox="0 0 40 23"><path d="M6 21L2 4L13 10L20 1L27 10L38 4L34 21Z" fill="#ffce51" stroke="#834240" stroke-width="2"/><path d="M20 7l4 6-4 5-4-5Z" fill="#e04b71"/></svg>';
   el.append(crown);
  }
  el.dataset.level=level.id;
  el.disabled=locked;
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
   pin.append(portrait,element('span','',msg('현재')));
   el.append(pin);
  }
  el.addEventListener('click',()=>{
   // A selection is not another visit to the map. Back returns to the previous view.
   history.replaceState(null,'',mapURL(chapter.id,m.page,level.id));
   for(const node of track.children){
    node.classList.toggle('is-selected',el===node);
    node.setAttribute('aria-pressed',String(el===node));
   }
   preview(level,v,current);
  });
  track.append(el);
 }
 region.append(track);
 $('journey-map').replaceChildren(region);
 const portrait=track.querySelector('.map-player');
 if(portrait)renderAvatar(portrait,readAvatar().value,{decorative:true,framing:'portrait',mini:true});
 if(long) {
  const map=$('journey-map'), selectedNode=track.querySelector('.is-selected');
  map.scrollTop=selectedNode.offsetTop-map.clientHeight/2;
 }
}

function preview(level,v,current){
 const run=v.slots[level.id]?.state;
 const state=run?.status==='playing'?run:null;
 level=state?configFor(state):designs[level.id-1];
 const {id,color,target,moves,mission,ice}=level,record=v.records[id],entry=stageEntry(v,id);
 const info=element('div','journey-preview-info');
 const header=element('div','preview-heading');
 header.append(element('h2','',msg('스테이지 {0}',stageNumber(id))));
 const wallet=readAvatar();
 if(record)header.append(element('small','',msg('★ {0} / 3 · 내 최고 {1}점',record.stars,record.score.toLocaleString(formatLocale))));
 else if(stageNumber(id)<=stageNumber(current)&&wallet.writable&&!wallet.value.claims['journey:'+id])header.append(element('small','',msg('첫 클리어 +80 P')));
 const goals=element('div','stage-targets');
 const piece=element('span','');
 piece.innerHTML=pieceArt(color);
 piece.append(msg('{0} {1}개',pieces[color].name,target));
 goals.append(piece);
 if(ice.length)goals.append(element('span','',msg('얼음 {0}칸',ice.length)));
 goals.append(element('span','',entry.remaining===null?msg('{0}수',moves):msg('{0}수 남음',entry.remaining)));
 if(mission)goals.append(element('span','mission-goal',mission.kind==='boss'?
  msg('수호자 체력 {0}',mission.target-(state?.missionCount||0)):msg('{0} {1}회',mission.label,mission.target)));
 if(level.layout?.boss)header.querySelector('h2').append(element('span','boss-label',msg('보스전')));
 info.append(header,goals);
 if(level.layout&&level.subtitle)info.append(element('small','terrain-tip',level.subtitle));
 const panel=$('journey-level-preview');
 const overview=element('div','journey-overview');
 overview.append(boardPreview(level,state),info);
 panel.replaceChildren(overview);
 if(stageNumber(id)>stageNumber(current))panel.append(element('p','journey-locked-note',msg('{0}번 스테이지를 통과하면 열려요.',stageNumber(previousLevel(id)))));
 else{
  const play=element('a','journey-play',entry.label+' →');
  play.href=entry.href;
  play.id='journey-continue';
  panel.append(play);
 }
}

function render(){
 const previous=$('journey-map').querySelector('.map-player');
 if(previous)releaseAvatar(previous);
 if(document.body.dataset.view!=='journey')return;
 const {value:v,writable}=readJourney();
 const m=journeyMapState(journeyCatalog,v,location.hash.split('?')[1]||'');
 const {chapter,chapterIndex,selected,current}=m;
 const select=$('journey-region-select');
 if(select.options.length!==chapters.length)select.replaceChildren(...chapters.map(c=>{
  const option=document.createElement('option');option.value=c.id;return option;
 }));
 chapters.forEach((c,i)=>{select.options[i].textContent=String(i+1).padStart(2,'0')+'  '+c.name;});
 select.value=chapter.id;
 const stars=chapter.levelIds.reduce((sum,id)=>sum+(v.records[id]?.stars||0),0);
 $('journey-progress').textContent=msg('{0}~{1} 스테이지 · ★ {2}/{3}',stageNumber(chapter.firstLevel),stageNumber(chapter.lastLevel),stars,chapter.levelIds.length*3);
 setLink($('journey-region-prev'),chapterIndex>0?mapURL(chapters[chapterIndex-1].id):null);
 setLink($('journey-region-next'),chapterIndex<chapters.length-1?mapURL(chapters[chapterIndex+1].id):null);
 const here=chapters[levels[current-1].chapter];
 $('journey-current').href=mapURL(here.id,Math.floor(here.levelIds.indexOf(current)/MAP_PAGE_SIZE),current);
 $('journey-current').hidden=m.visibleLevels.some(l=>l.id===current);
 renderMap(m,v);
 preview(selected,v,current);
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
  box.parentElement.querySelector('summary').textContent=msg('별 보상 · 의상 {0}/{1}',keys.filter(k=>prizes[k]).length,keys.length)+' · '+gift.background;
  box.replaceChildren(prizeCopy(gift,earned),prizeLinks(gift.id,v));
 }
 $('journey-save-status').textContent=writable?'':msg('저장 기록을 확인해 주세요.');
}
$('journey-region-select').addEventListener('change',e=>navigateTo(mapURL(e.target.value)));
window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target&&document.body.dataset.view==='journey')render();});
for(const type of ['teum-journey-saved','storage','hashchange','pageshow'])window.addEventListener(type,render);
render();
window.addEventListener('teum-local-day',render);
