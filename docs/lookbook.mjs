import {guardDialog} from './dialog-back.mjs';
import {openComparison} from './garment-compare.mjs';
import {pageItems} from './pager.mjs';
import {signature} from './showcase-core.mjs';
import {boxState,boxLedger,ribbonPrice} from './theme-boxes.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {albumFor} from './lookbook-core.mjs';
import {avatarSlots,avatarThemes,itemById} from './avatar-data.mjs';
import {salePrice} from './collection-core.mjs';
import {readAvatar} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {designPatch,rewardStatus,collectionMission,wardrobeSummary} from './wardrobe-core.mjs';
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
let filter=0,themed=false;
const stamps=new Map();
const observer=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  const value=stamps.get(target);
  if(!value)continue;
  if(isIntersecting&&dialog.open)renderAvatar(target,value,{mini:true,decorative:true});
  else releaseAvatar(target);
 }
},{root:dialog});
function clearStamps(){
 observer.disconnect();
 for(const el of stamps.keys())releaseAvatar(el);
 stamps.clear();
}
dialog.addEventListener('close',clearStamps);
const compact=!!globalThis.runway;
let selectedSet;
const albumSize=()=>innerHeight>=740?9:6;
function display(){
 clearStamps();
 const wallet=readAvatar().value,journey=readJourney().value;
 const {rows,total,tier,next,season}=albumFor(wallet);
 const model=wallet.body==='male'?t('남성복','Men'):t('여성복','Women');
 const title=make('h2',t('세트 도감','Set album'));
 title.id='album-title';
 const close=make('button','×','album-close');
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const header=make('div',null,'album-head');
 header.append(title,close);
 const summary=make('div',null,'album-progress');
 summary.dataset.tier=tier;
 if(!compact)summary.append(make('b',total+' / '+rows.length),make('strong',tiers[tier]+t(' 프로필 테두리',' profile frame')));
 summary.append(make('small',next?t(next+'세트 완성 시 다음 테두리','Next frame at '+next+(next===1?' set':' sets')):t('모든 테두리 획득','All frames unlocked')));
 const {level,chapter}=signature(wallet);
 const awards=make('details',null,'signature');
 awards.append(make('summary',chapter.name+' · '+(level*25)+t('% 수집 보상','% collection rewards')));
 awards.append(make('p',t('같은 지역의 신발·하의·상의·골드 보상을 모으세요. 남녀 중 하나만 받아도 돼요.','Collect shoes, bottoms, top and gold in one chapter. Either model counts.')));
 [t('별빛 테두리','Star frame'),t('로즈골드 상의 염색','Rose gold top dye'),t('사진 배경 · 오로라','Aurora photo set'),t('런웨이 입장 효과','Runway entrance')].forEach((name,i)=>{
  awards.append(make('div',(level>i?'✓ ':'')+25*(i+1)+'% · '+name));
 });
 summary.append(awards);
 const tabs=make('div',null,'album-tabs');
 const filters=[t('전체','All'),t('지역','Regions'),t('완성','Complete'),t('한 벌 남음','One left')];
 filters.forEach((name,i)=>{
  const b=make('button',name);
  b.setAttribute('aria-pressed',String(i===filter));
  b.onclick=()=>{filter=i;display();dialog.querySelectorAll('.album-tabs:not(.album-designs) button')[i].focus({preventScroll:true});};
  tabs.append(b);
 });
 const list=make('div',null,'album-list');
 const ledger=boxLedger(wallet);
 const sorted=rows.filter(r=>filter===0||(filter===1?!!r.set.chapter:filter===2?r.count===3:r.count===2))
  .sort((a,b)=>Number(b.featured)-Number(a.featured)||((b.count%3)-(a.count%3)));
 const controls=make('div');
 const page=compact?pageItems('album:'+filter,sorted,albumSize(),controls,list,display):sorted;
 const selected=selectedSet&&sorted.find(r=>r.set.id===selectedSet);
 for(const {set,count,cost,featured} of selected?[selected]:page){
  const b=make('button',null,'album-row');
  b.dataset.set=set.id;
  b.style.setProperty('--swatch',set.color);
  const badge=make('span',null,'album-stamp');
  badge.setAttribute('aria-hidden','true');
  // Preserve the player's face and hair. Show the set's own fabric and shoes.
  const {hair,tips,fade,eyes}=wallet.dyes||{};
  stamps.set(badge,{...wallet,dyes:{hair,tips,fade,eyes},fair:undefined,
   equipped:{...wallet.equipped,...designPatch(set.patch,themed),accessory:null,hat:null}});
  observer.observe(badge);
  const copy=make('span'),missing=set.pieces.filter(it=>!wallet.owned.includes(it.id));
  if(featured)copy.append(make('small',seasonNames[season]+t(' 추천',' picks'),'album-season'));
  copy.append(make('strong',set.name));
  const detail=count===3?t('입어보기','Try on'):set.chapter?rewardStatus(missing[0],journey,wallet)?.label:
   cost===null?t('판매 중지 상품 포함','Unavailable item'):t('남은 의상 ','Remaining · ')+cost+' P';
  if(count===2)copy.append(make('small',missing[0].name,'album-missing'));
  copy.append(make('small',detail));
  const progress=make('span',count===3?'✓ 3/3':count+'/3','album-ratio');
  const track=make('span',null,'album-pieces');
  track.setAttribute('aria-hidden','true');
  for(const piece of set.pieces){
   const mark=make('i');
   if(wallet.owned.includes(piece.id))mark.className='owned';
   track.append(mark);
  }
  copy.append(track);
  if(count===3)b.classList.add('complete');
  b.append(badge,copy,progress);
  b.onclick=()=>{
   if(filter===3){
    const route='#avatar?item='+designPatch(set.patch,themed)[missing[0].slot];
    dialog.close();
    if(history.state?.runwayDialog)location.replace(route);else location.hash=route;
    return;
   }
   dialog.close();
   document.getElementById('edition-set').dispatchEvent(new CustomEvent('teum-preview-set',{detail:{themed,setId:set.id}}));
   document.getElementById('avatar-stage').scrollIntoView({block:'center',behavior:'instant'});
  };
  const box=set.chapter&&boxState(wallet,journey,set.id,ledger);
  const counterpart=box&&(missing.find(item=>box.missing.some(i=>i.id===item.id))||
   (count===3&&box.missing.find(item=>item.reward)));
  if(compact){
   if(!selected){
    b.setAttribute('aria-label',set.name+' · '+count+'/3'+(box?.unlocked&&box.free&&box.draw.length?t(' · 무료 상자',' · Free box'):''));
    b.title=set.name;
    copy.replaceChildren(make('strong',set.name));
    if(box?.unlocked&&box.free&&box.draw.length)copy.append(make('em',t('무료','Free')));
    else if(featured)copy.append(make('em',t('추천','Pick')));
    b.onclick=()=>{selectedSet=set.id;display();dialog.querySelector('.album-back').focus();};
    list.append(b);continue;
   }
   const apply=make('button',filter===3?t('마지막 의상 보기','Last piece'):t('세트 입어보기','Try set'),'album-apply');
   apply.onclick=b.onclick;
   const back=make('button',t('‹ 목록','‹ List'),'album-back');
   back.onclick=()=>{
    selectedSet=null;display();
    [...dialog.querySelectorAll('[data-set]')].find(b=>b.dataset.set===set.id)?.focus({preventScroll:true});
   };
   header.prepend(back);
   const card=make('div',null,'album-info');
   progress.textContent=model+' · '+count+'/3';
   if(box)copy.replaceChildren(make('strong',set.name));
   if(counterpart){
    const route=!box.unlocked?t('지역 완주와 무료 개봉 후','Clear region and open free box'):
     box.free?t('무료 상자 개봉 후','After opening the free box'):t('테마 상자에서','In the box');
    copy.append(make('small',route+t(' 리본 '+ribbonPrice+'개로 반대편 의상 선택',' · Pick the other cut for '+ribbonPrice+' ribbons'),'album-route'));
   }
   copy.querySelector('strong').after(progress);
   card.append(badge,copy);
   for(const piece of set.pieces){
    const owns=wallet.owned.includes(piece.id);
    if(!box){
     copy.append(make('small',(owns?'✓ ':'○ ')+piece.name));
     continue;
    }
    const prize=piece.reward&&rewardStatus(piece,{records:window.runway.records},wallet);
    const chosen=piece.body==='male'?'여성복 선택':'남성복 선택';
    const state=owns?t('✓ 보유','✓ Owned'):prize?.claimed?t(chosen+' · 상자','Other cut · Box'):
     prize?.ready?t('선택 가능','Choose'):prize?.label||'○';
    copy.append(make('small',state+' · '+piece.name,'album-piece-status'));
   }
   const compare=make('button',t('내 옷 비교','Compare'),'album-compare');
   compare.type='button';
   compare.setAttribute('aria-haspopup','dialog');
   compare.onclick=()=>openComparison({value:wallet,items:set.pieces,themed,switchModel:true},()=>dialog.querySelector('.album-compare'));
   controls.replaceChildren(apply,compare);controls.hidden=false;controls.className='album-choice';
   const mission=collectionMission(set.id,wallet);
   if(mission&&window.runway){
    const candidates=mission.missing.map(itemById);
    const next=candidates.find(i=>salePrice(i)!==null);
    const extra=make('small',t('남녀 합산 ','Both models ')+mission.n+'/'+mission.goal,'album-route');
    // The three cuts listed above are per model. A six-slot mission
    // counts either model and must not direct a player to an owned slot.
    const action=make('button','','album-mission');
    action.type='button';
    if(next){
     const slot=avatarSlots.find(s=>s.id===next.slot).name;
     extra.append(' ',document.createElement('br'),t('다음 · ','Next · ')+slot+' '+salePrice(next)+' P');
     action.textContent=slot+t(' 보기',' ›');
     action.setAttribute('aria-label',next.name+' · '+salePrice(next)+' P');
    }else{
     extra.append(' ',document.createElement('br'),candidates.length?t('판매 중지','Off sale'):t('수집 완료','Collected'));
     action.textContent=t('보상함','Rewards');
    }
    action.onclick=()=>{
     const route=next?'#avatar?item='+next.id+'&theme='+set.id:'#hub?tab=rewards&view=set';
     dialog.close();
     if(history.state?.runwayDialog)location.replace(route);else location.hash=route;
    };
    copy.replaceChildren(make('strong',set.name),progress);
    for(const piece of set.pieces)copy.append(make('small',(wallet.owned.includes(piece.id)?'✓ ':'○ ')+piece.name));
    copy.append(extra);
    controls.append(action);
   }
   list.append(card);
   if(!box)continue;
  }
  if(!box){list.append(b);continue;}
  const pair=make('div',null,'album-pair');
  const action=make('button',null,'album-box');
  action.type='button';action.dataset.themeBox=set.id;
  if(compact&&counterpart)action.dataset.boxFocus=counterpart.id;
  action.setAttribute('aria-haspopup','dialog');
  const label=!box.unlocked?t('상자 보기','View box'):!box.missing.length?t('상자 보기','View box'):
   box.free?t('무료 상자','Free box'):box.canPick?t('선택 상자','Choose'):t('상자','Box');
  action.append(make('strong',label),make('small',box.have+' / '+box.total));
  action.setAttribute('aria-label',set.name+' · '+label+' '+box.have+'/'+box.total);
  if(compact)controls.append(action);
  else{pair.append(b,action);list.append(pair);}
 }
 if(!sorted.length)list.append(make('p',t('상의·하의·신발을 모아 첫 테두리를 열어 보세요.','Collect a top, bottom and shoes from one set to unlock your first frame.')));
 if(filter===3&&!sorted.length)list.append(make('p',t('두 벌을 모은 세트가 여기에 표시돼요.','Sets with two pieces appear here.')));
 const designs=make('div',null,'album-tabs album-designs');
 for(const mode of [false,true]){
  const button=make('button',mode?t('테마 의상','Theme outfits'):t('일반 의상','Regular outfits'));
  button.setAttribute('aria-pressed',String(mode===themed));
  button.onclick=()=>{
   const scroll=dialog.scrollTop;
   themed=mode;display();dialog.scrollTop=scroll;
   dialog.querySelector('.album-designs [aria-pressed=true]').focus({preventScroll:true});
  };
  designs.append(button);
 }
 const hint=make('p',t('한 부위를 얻으면 일반과 테마 디자인을 함께 입을 수 있어요.','Unlock a piece once to wear both designs.'));
 if(compact){
  hint.textContent=t('도감은 같은 모델의 기본 상의·하의·신발로 완성해요. 지역 수집 보상은 남녀를 합쳐 부위별로 한 번씩 세요.',
   'The album counts a matching base top, bottoms and shoes for one model. Regional rewards count each slot once across both models.');
  const progress=make('details',null,'album-stats');
  const current=wardrobeSummary(wallet,{records:window.runway.records});
  const headline=model+' '+current.owned+'/'+current.total+t(' · 세트 ',' · Sets ')+total+'/'+rows.length;
  summary.prepend(make('strong',tiers[tier]+t(' 테두리 · ',' frame · ')));
  progress.append(make('summary',headline),hint,summary);
  const eligible=avatarThemes.length,parts=avatarSlots.length;
  const link=make('a',t('테마 '+eligible+'종 · '+parts+'부위 수집 보상 ›','Rewards · '+eligible+' themes, '+parts+' pieces each ›'),'collection-rewards-link');
  link.href='#hub?tab=rewards&view=set';
  progress.firstElementChild.after(link);
  const totals=make('div',null,'album-owned');
  const count=make('strong'),both=make('button',t('남녀 합산','Both models'));
  both.type='button';
  function showCounts(combined){
   const data=combined?wardrobeSummary(wallet,{records:window.runway.records},true):current;
   count.textContent=(combined?t('남녀 전체','Both'):model)+t(' 보유 ',' owned ')+data.owned+'/'+data.total;
   both.setAttribute('aria-pressed',String(combined));
   both.textContent=combined?t('현재 모델','Current model'):t('남녀 합산','Both models');
   const note=t('지역 보상 · 이미 선택 ','Regional choices · Claimed ')+data.picked+'/'+data.choices+
    t(' · 선택 가능 ',' · Ready ')+data.ready;
   const line=make(data.ready?'a':'small',note+(data.ready?' ›':''));
   if(data.ready)line.href='#avatar?gifts=1';
   totals.replaceChildren(count,both,line);
  }
  both.onclick=()=>showCounts(both.getAttribute('aria-pressed')!=='true');
  progress.open=dialog.open&&!!dialog.querySelector('.album-stats[open]');
  showCounts(progress.open&&!!dialog.querySelector('.album-owned button[aria-pressed=true]'));
  progress.firstElementChild.after(totals);
  const body=make('div',null,'album-body');
  if(!selected)body.append(progress,designs,tabs);
  else body.append(designs);
  body.append(list);
  dialog.replaceChildren(header,body,controls);
  dialog.classList.toggle('album-detail',!!selected);
  dialog.style.setProperty('--album-rows',albumSize()/3);
 }else dialog.replaceChildren(header,summary,hint,designs,tabs,list);
 dialog.scrollTop=0;
}
if(compact)window.addEventListener('resize',()=>{if(dialog.open)display();});
function openAlbum(setId,body){
 if(!compact||setId)filter=0;
 selectedSet=compact&&setId||null;
 themed=!setId&&document.querySelector('[data-design=theme]')?.getAttribute('aria-pressed')==='true';
 // A shared link may request a model for this comparison only. Never switch
 // the saved model, start a purchase or select a reward from the URL.
 if(selectedSet&&(body==='male'||body==='female')){
  const value=readAvatar().value;
  const row=albumFor(value).rows.find(r=>r.set.id===selectedSet);
  // Open just one dialog on initial navigation. A single system Back
  // action may dismiss every modal opened without an intervening tap.
  if(row)return openComparison({value,items:row.set.pieces,themed,body,switchModel:true},null);
 }
 display();
 dialog.showModal();
 // A shared album link already owns its URL. Only button-opened sheets
 // need a same-page Back entry on top of the active outfit.
 if(compact&&!setId)guardDialog(dialog,button);
}
button.onclick=()=>openAlbum();
button.addEventListener('teum-open-album',({detail})=>openAlbum(detail.id,detail.compare));
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
function decorate(){
 const wallet=readAvatar().value;
 const album=albumFor(wallet);
 document.body.dataset.collectionLevel=signature(wallet).level;
 document.body.dataset.frameTier=album.tier;
 if(dialog.open)display();
}
for(const event of ['teum-avatar-changed','teum-local-day','pageshow'])window.addEventListener(event,decorate);
window.addEventListener('storage',e=>{if(!e.key||e.key==='teum-avatar-v1')decorate();});
decorate();
