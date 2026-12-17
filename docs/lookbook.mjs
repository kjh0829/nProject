import {albumFor} from './lookbook-core.mjs';
import {readAvatar} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {rewardStatus} from './wardrobe-core.mjs';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;
const seasonNames=[t('겨울','Winter'),t('봄','Spring'),t('여름','Summer'),t('가을','Autumn')];
const tiers=[t('기본','Classic'),t('라일락','Lilac'),t('민트','Mint'),t('노을','Sunset'),t('오로라','Aurora')];
const dialog=document.getElementById('lookbook');
const button=document.getElementById('lookbook-open');
const make=(tag,text,cls)=>{
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text)el.textContent=text;
 return el;
};
let filter=0;
function display(){
 const wallet=readAvatar().value,journey=readJourney().value;
 const {rows,total,tier,next,season,seasonal}=albumFor(wallet);
 const title=make('h2',t('세트 도감','Set album'));
 title.id='album-title';
 const close=make('button','×','album-close');
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const header=make('div',null,'album-head');
 header.append(title,close);
 const summary=make('div',null,'album-progress');
 summary.dataset.tier=tier;
 summary.append(make('b',total+' / '+rows.length),make('strong',tiers[tier]+t(' 프로필 테두리',' profile frame')),
  make('small',next?t(next+'세트 완성 시 다음 테두리','Next frame at '+next+' sets'):t('모든 테두리 획득','All frames unlocked')));
 const tabs=make('div',null,'album-tabs');
 const filters=[t('전체','All'),t('지역','Regions'),t('완성','Complete'),t('한 벌 남음','One left')];
 filters.forEach((name,i)=>{
  const b=make('button',name);
  b.setAttribute('aria-pressed',String(i===filter));
  b.onclick=()=>{filter=i;display();dialog.querySelectorAll('.album-tabs button')[i].focus({preventScroll:true});};
  tabs.append(b);
 });
 const list=make('div',null,'album-list');
 const sorted=rows.filter(r=>filter===0||(filter===1?!!r.set.chapter:filter===2?r.count===3:r.count===2))
  .sort((a,b)=>Number(b.featured)-Number(a.featured)||((b.count%3)-(a.count%3)));
 for(const {set,count,cost,featured} of sorted){
  const b=make('button',null,'album-row');
  b.dataset.set=set.id;
  b.style.setProperty('--swatch',set.color);
  const badge=make('span',null,'album-stamp');
  badge.setAttribute('aria-hidden','true');
  badge.innerHTML='<svg viewBox="0 0 50 52"><path d="M16 6 6 11 1 22l9 5 3-5v23h24V22l3 5 9-5-5-11-10-5Q25 16 16 6Z" fill="var(--swatch)" stroke="#483650" stroke-width="2" stroke-linejoin="round"/><path d="M15 6Q25 23 35 6M14 41H36" fill="none" stroke="#fff5da" stroke-width="3"/><path fill="#fff6d9" d="m25 19 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></svg>';
  const copy=make('span'),missing=set.pieces.filter(it=>!wallet.owned.includes(it.id));
  if(featured)copy.append(make('small',seasonNames[season]+t(' 한정 · 홈 장식',' · Home charm'),'album-season'));
  copy.append(make('strong',set.name));
  const detail=count===3?t('입어보기','Try on'):set.chapter?rewardStatus(missing[0],journey)?.label:
   t('남은 의상 ','Remaining · ')+cost+' P';
  if(count===2)copy.append(make('small',missing[0].name,'album-missing'));
  copy.append(make('small',detail));
  const progress=make('span',count===3?'✓ 3/3':count+'/3','album-ratio');
  if(count===3)b.classList.add('complete');
  b.append(badge,copy,progress);
  b.onclick=()=>{
   if(filter===3){
    dialog.close();location.hash='avatar?item='+missing[0].id;return;
   }
   const picker=document.getElementById('edition-picker');
   dialog.close();picker.value=set.id;
   picker.dispatchEvent(new Event('change'));
   document.getElementById('edition-set').click();
   document.getElementById('avatar-stage').scrollIntoView({block:'center',behavior:'instant'});
  };
  list.append(b);
 }
 if(!sorted.length)list.append(make('p',t('상의·하의·신발을 모아 첫 테두리를 열어 보세요.','Collect a top, bottom and shoes from one set to unlock your first frame.')));
 if(filter===3&&!sorted.length)list.append(make('p',t('두 벌을 모은 세트가 여기에 표시돼요.','Sets with two pieces appear here.')));
 const hint=make('p',seasonal?t('이번 계절의 홈 장식을 획득했어요.','Seasonal home charm unlocked.'):
  t('계절 세트를 모으면 이번 계절 동안 홈에 장식이 생겨요. 세트를 눌러 미리 입어 보세요.','Collect the seasonal set for a home charm this season. Tap a set to preview it.'));
 dialog.replaceChildren(header,summary,hint,tabs,list);dialog.scrollTop=0;
}
button.onclick=()=>{filter=0;display();dialog.showModal();};
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
function decorate(){
 const album=albumFor(readAvatar().value);
 document.body.dataset.frameTier=album.tier;
 const charm=document.getElementById('season-charm');
 charm.hidden=!album.seasonal;
 charm.textContent=['❄','✿','☀','❧'][album.season];
 if(dialog.open)display();
}
for(const event of ['teum-avatar-changed','teum-local-day','pageshow'])window.addEventListener(event,decorate);
window.addEventListener('storage',e=>{if(!e.key||e.key==='teum-avatar-v1')decorate();});
decorate();
