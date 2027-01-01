import {prizeLight} from './prize-light.mjs';
import {openEarnings,rememberBox} from './earn.mjs';
import {language} from './locale.mjs';
import {chapters} from './campaign.mjs';
import {boxThemes,boxState,boxLedger,boxGoal,boxOdds,boxPrice,ribbonPrice,ribbonTokenPrice} from './theme-boxes.mjs';
import {readAvatar,openThemeBox,switchModel,toggleFavorite,setAvatarWish} from './avatar-store.mjs';
import {guardDialog} from './dialog-back.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {readJourney} from './journey-saves.mjs';
import {currentModel,otherModel} from './runway-core.mjs';
import {isFor} from './menswear.mjs';
import {prizeLabels} from './stage-prizes.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const t=(ko,en)=>language==='en'?en:ko;
const el=(tag,cls='',copy='')=>{
 const node=document.createElement(tag);
 node.className=cls;node.textContent=copy;
 return node;
};
const button=(cls,label,fn)=>{
 const b=el('button',cls,label);b.type='button';b.onclick=fn;
 return b;
};
const dialog=el('dialog');
dialog.id='theme-box';
dialog.setAttribute('aria-labelledby','box-title');
document.body.append(dialog);
let busy=false,region,selected,returnGoal;
const percent=(n,d)=>Number((100*n/d).toFixed(1))+'%';
const fraction=(n,d)=>!n?'0%':n===d?'100%':n+'/'+d;
const home=document.getElementById('home-box');
function refreshHome(){
 const {value:v,writable}=readAvatar(),journey=readJourney();
 home.hidden=true;
 if(!writable||!journey.writable||!Object.keys(journey.value.records).length)return;
 const ledger=boxLedger(v),offers=boxThemes.map(id=>boxState(v,journey.value,id,ledger)).filter(Boolean);
 const free=offers.filter(s=>s.unlocked&&s.free);
 const pick=offers.find(s=>s.canPick&&s.missing.some(i=>i.id===v.collection?.wish))||offers.find(s=>s.canPick);
 if(!free.length&&!pick)return;
 home.hidden=false;
 home.dataset.themeBox=(free[0]||pick).region;
 home.textContent=free.length?t('무료 상자 ','Free box ×')+free.length:t('선택 상자','Pick a gift');
}
let opening=0;
async function open(regionId,id,from=null){
 if(busy||!boxThemes.includes(regionId))return;
 const ticket=++opening;
 region=regionId;selected=id;returnGoal=from;
 if(!dialog.open)dialog.showModal();
 if(window.runway?.boxPending?.())return checkResult();
 // A return link is a destination, never authority to reuse a previous
 // draw. Reload this member before deriving a new pool and a new quote.
 if(window.runway&&new URLSearchParams(location.hash.split('?')[1]).has('boxReturn')){
  rememberBox(null);
  const message=el('p','bx-note',t('잔액과 후보 확인 중…','Checking balance and items…'));
  const close=button('bx-close',t('닫기','Close'),()=>dialog.close());
  dialog.replaceChildren(message,close);
  const fresh=await window.runway.confirmWallet();
  if(ticket!==opening||!dialog.open)return;
  if(!fresh){
   message.textContent=t('잔액을 확인하지 못했어요.','Could not verify your balance.');
   dialog.prepend(button('bx-back',t('다시 확인','Retry'),()=>open(regionId,id)));
   return;
  }
 }
 display();
}
document.addEventListener('click',event=>{
 const target=event.target.closest('[data-theme-box]');
 if(target)open(target.dataset.themeBox,target.dataset.boxFocus);
});
window.addEventListener('teum-box',e=>open(e.detail.box||e.detail.edition,e.detail.id));
dialog.onclose=()=>{if(!dialog.open)releaseAvatar(dialog);};
dialog.oncancel=e=>{if(busy)e.preventDefault();};
for(const name of ['hashchange','teum-game-restored'])window.addEventListener(name,()=>dialog.close());
for(const name of ['teum-avatar-changed','teum-journey-saved','teum-game-restored','pageshow','storage']){
 window.addEventListener(name,refreshHome);
}
refreshHome();

// A check never resends the opening. A receipt from another region can
// arrive after returning to the wardrobe or reopening this tab.
async function checkResult(){
 if(busy||!dialog.open)return;
 busy=true;
 const title=el('h2','',t('개봉 내역 확인','Check opening'));
 title.id='box-title';
 releaseAvatar(dialog);
 dialog.replaceChildren(title,el('p','bx-note',t('받은 옷과 잔액 확인 중…','Checking your item and balance…')));
 const outcome=await window.runway.checkBox();
 busy=false;
 if(!dialog.open)return;
 if(outcome.ok)return reveal(outcome,selected);
 if(!window.runway.boxPending()){
  display(null,t('확인된 개봉이 없어요. 잔액을 확인해 주세요.','No opening found. Review your balance.'));
  return;
 }
 const controls=el('div','bx-actions');
 controls.append(button('bx-back',t('닫기','Close'),()=>dialog.close()),
  button('bx-check',t('결과 확인','Check result'),checkResult));
 dialog.replaceChildren(title,el('p','bx-note',t('연결이 끊겼어요. 결과를 확인한 뒤 다시 열 수 있어요.',
  'Connection lost. Check the previous result before opening again.')),controls);
}
window.addEventListener('online',()=>{if(dialog.querySelector('.bx-check')&&window.runway?.boxPending?.())void checkResult()});
function reveal(outcome,previous){
 region=outcome.item.box||outcome.item.edition;
 selected=outcome.item.id;
 display(outcome,outcome.reconciled?t('개봉 결과와 잔액을 확인했어요.','Opening and balance verified.'):'',previous);
}

function display(result=null,message='',returnTo=null){
 if(window.runway?.boxPending?.())return checkResult();
 const shownRev=window.runway?.rev;
 const {value:v,writable}=readAvatar(),journey=readJourney();
 const progress=window.runway?{records:window.runway.records}:journey.value;
 const state=boxState(v,progress,region);
 if(!state){dialog.close();return;}
 const {free,unlocked,pool,missing,pending,draw,have,total,ribbons,canPick,choose,boost}=state;
 const chapter=chapters.find(c=>c.id===region);
 const favorites=v.collection?.favorites||[];
 const item=pool.find(i=>i.id===selected)||missing.find(i=>i.id===v.collection?.wish)||missing.find(i=>favorites.includes(i.id))||missing[0]||pool[0];
 selected=item.id;
 const owns=v.owned.includes(item.id);
 const safe=writable&&journey.writable;
 const canPay=free||avatarBalance(v)>=boxPrice;
 releaseAvatar(dialog);
 const head=el('div','bx-head');
 const title=el('h2','',chapter.name);title.id='box-title';
 const close=button('bx-close','×',()=>dialog.close());
 close.setAttribute('aria-label',t('닫기','Close'));
 head.append(title,el('span','bx-balance',avatarBalance(v)+' P'),close);
 dialog.style.setProperty('--box-ink',chapter.color);
 const stage=el('div','bx-stage'),model=el('div','bx-model'),label=el('div','bx-caption');
 const who=isFor(item,v.body)?currentModel(v):otherModel(v);
 const outfit={...who.equipped,hat:null,accessory:null,[item.slot]:item.id};
 const role=item.slot==='accessory'?t('공용','Shared'):item.body==='male'?t('남성복','Men'):t('여성복','Women');
 const frame=item.slot==='accessory'?[340,120,380,540]:item.slot==='top'?[195,-78,653,910]:undefined;
 const box=el('div','bx-parcel');box.setAttribute('aria-hidden','true');
 box.append(el('i'),el('b'),el('em'));
 const eye=result?result.duplicate?t('중복 · 리본 +3','Duplicate · +3 ribbons'):
  result.delta<0?t('선택 완료 · 리본 −5','Claimed · −5 ribbons'):t('새 아이템 · 리본 +1','New · +1 ribbon'):
  role+' · '+(item.box?t('상자 전용','Exclusive'):t('반대편 보상','Other style'));
 label.append(el('small','',eye),el('strong','',item.name));
 const status=el('p','bx-note',message);status.setAttribute('role','status');
 const star=button('bx-star',favorites.includes(item.id)?t('♥ 찜 해제','♥ Unsave'):t('♡ 찜하기','♡ Save'),async()=>{
  const saved=await toggleFavorite(item.id);
  if(dialog.open&&selected===item.id)display(null,saved.ok?'':t('찜을 저장하지 못했어요.','Could not save.'));
 });
 star.disabled=!safe;
 if(owns){
  const opposite=!isFor(item,v.body);
  const fitting=opposite&&!!globalThis.runway;
  label.append(button('bx-try',opposite?t('다른 모델로 시착','Try on other model'):t('입어보기','Try on'),async()=>{
   if(opposite&&!fitting&&!(await switchModel(item.body||'female')).ok){
    status.textContent=t('모델을 바꿀 수 없어요.','Could not switch model.');return;
   }
   dialog.close();document.getElementById('lookbook').close();
   const dest='#avatar?item='+item.id+(fitting?'&fitting=1':'');
   if(location.hash===dest)window.dispatchEvent(new Event('hashchange'));
   else location.hash=dest;
  }));
 }else if(window.runway&&!result){
  const buttons=el('div','bx-intent'),wished=v.collection?.wish===item.id;
  const pin=button('bx-goal',wished?t('목표 해제','Unpin'):t('내 목표','Set goal'),async()=>{
   if(busy)return;
   busy=true;
   for(const b of dialog.querySelectorAll('button'))b.disabled=true;
   const saved=await setAvatarWish(wished?null:item.id);
   busy=false;
   if(dialog.open)display(null,saved.ok?'':t('목표를 저장하지 못했어요.','Could not save your goal.'));
  });
  pin.disabled=!safe;
  pin.setAttribute('aria-pressed',String(wished));
  pin.setAttribute('aria-label',item.name+' · '+pin.textContent);
  star.setAttribute('aria-label',star.textContent);star.textContent=favorites.includes(item.id)?'♥':'♡';
  buttons.append(pin,star);label.append(buttons);
 }else label.append(star);
 stage.append(model,label);
 if(result)stage.append(box);
 dialog.classList.toggle('revealed',!!result);
 stage.classList.toggle('new-piece',!!result&&!result.duplicate);
 const meter=el('div','bx-meter');
 const dots=el('span','bx-dots');
 for(let n=0;n<ribbonPrice;n++)dots.append(el('i',n<ribbons?'lit':''));
 meter.append(el('b','',t('리본 ','Ribbons ')+ribbons),dots,
  el('span','',!unlocked?t('완주 후 개봉','Clear region first'):free?t('무료 개봉부터','Open free first'):
    !missing.length?t('남은 의상 없음','None left'):canPick?t('선택 가능','Pick ready'):t('선택까지 '+(ribbonPrice-ribbons)+'개',(ribbonPrice-ribbons)+' to pick')));
 const goal=window.runway&&!result&&boxGoal(v,progress,item.id);
 if(window.runway&&!result&&missing.length){
  const ways=button('bx-ways',t('리본 '+ribbons+' · 얻는 법 ›','Ribbons '+ribbons+' · Ways ›'),
   ()=>showRoutes(goal));
  ways.setAttribute('aria-haspopup','dialog');
  meter.firstElementChild.replaceWith(ways);
 }
 const list=el('div','bx-list');
 const thumbnails=[];
 for(const it of pool){
  const picked=v.owned.includes(it.id),odds=boxOdds(state,it.id);
  const chance=!odds.weight?'—':choose?t('선택','Pick'):fraction(odds.weight,odds.total);
  const b=button('bx-item','',()=>{selected=it.id;display();});
  b.dataset.boxItem=it.id;
  b.setAttribute('aria-pressed',String(it.id===item.id));
  const art=el('span','bx-thumb');art.setAttribute('aria-hidden','true');
  thumbnails.push([art,it]);
  b.title=it.name;
  b.append(art,el('span','bx-name',(favorites.includes(it.id)?'♥ ':'')+it.name),
   el('small','',(picked?'✓ ':it.id===boost?'★ ':it.box?'✦ ':'')+chance));
  b.setAttribute('aria-label',it.name+' · '+(picked?t('보유 ','Owned '):'')+chance);
  list.append(b);
 }
 const info=el('div','bx-info');
 info.append(el('strong','',t('상자 수집 ','Collection ')+have+'/'+total),el('small','',boost?t('★ 목표 가중치 2배 · ✓ 보유','★ 2× weight · ✓ Owned'):
  choose?t('미보유 두 벌 중 선택','Choose one of two'):t('✦ 전용　✓ 보유　·　개봉 확률','✦ Exclusive　✓ Owned · Odds')));
 const note=el('p','bx-rule',t('새 옷은 리본 1개, 중복은 리본 3개를 받아요. 리본 5개로 미보유 의상 하나를 고르세요.','New items give 1 ribbon, duplicates give 3. Pick an unowned piece for 5 ribbons.'));
 if(!unlocked)note.textContent=t('지역을 완주하면 첫 상자는 무료예요.','Complete this region for your free first box.');
 else if(!missing.length)note.textContent=pending.length?t('남은 클리어 보상을 선택하면 반대편 의상이 추가돼요.','Claim the remaining stage prizes to add their other styles.'):t('이 테마의 모든 아이템을 모았어요!','Collection complete!');
 else if(free)note.textContent=item.reward?t('전용 3종 중 무작위 1개 + 리본 1개. 이 옷은 개봉 후 리본 5개로 선택해요.','1 random exclusive + 1 ribbon. Pick this cut for 5 ribbons after opening.'):
  t('전용 3종 중 무작위 1개 + 리본 1개','1 of 3 exclusives at random + 1 ribbon');
 else if(choose)note.textContent=t('남은 두 벌 중 선택한 한 벌을 확정으로 받아요.','Choose one of the two remaining pieces.');
 else if(missing.length===1)note.textContent=t('마지막 한 벌은 확정으로 받아요.','Your last available item is guaranteed.');
 if(goal&&unlocked){
  const {target,other,duplicate,total:den,maxCost}=goal.odds;
  const compare=button('bx-costs','',()=>showRoutes(goal,2));
  compare.setAttribute('aria-haspopup','dialog');
  function entry(title,value){
   const cell=el('span');
   cell.append(el('span','',title),el('b','',value));
   compare.append(cell);
  }
  entry(t('선택한 옷','This piece')+(target===0||target===den?'':' '+fraction(target,den)),percent(target,den));
  entry(t('다른 새 옷','Other new'),percent(other,den));
  entry(t('보유 중복 ›','Repeat ›'),percent(duplicate,den));
  const rate=fraction(target,den);
  const advice=free?(target?t('첫 무료 '+rate+' · 새 옷과 리본 +1','First free '+rate+' · New +1 ribbon'):
    t('이 옷은 무료 개봉 후부터 나와요','This cut is available after the free draw')):
   choose?t('두 벌 중 직접 선택 · 새 옷 +1 리본','Choose 1 of 2 · +1 ribbon'):
   target===den?t('마지막 한 벌 확정 · 리본 +1','Guaranteed last piece · +1 ribbon'):
   t('신규 +1 · 중복 +3 · 5리본 선택 시 최대 ','New +1 · Repeat +3 · Pick at 5 · Max ')+maxCost+' P';
  note.replaceChildren(compare,el('span','bx-advice',advice));
  if(!free&&target!==den){
   const bar=el('span','bx-strip');
   bar.setAttribute('aria-hidden','true');
   for(const weight of [target,other,duplicate]){
    const part=el('i');part.style.flex=String(weight);part.hidden=!weight;bar.append(part);
   }
   note.prepend(bar);
  }
 }
 const bottom=el('div','bx-actions');
 const main=button('bx-open',free?t('무료로 열기','Open free'):choose||draw.length===1?
  t(boxPrice+'P 확정 선택','Pick · '+boxPrice+' P'):t(boxPrice+'P로 열기','Open · '+boxPrice+' P'),()=>free?commit('free'):confirm('points'));
 main.disabled=!safe||!canPay;
 const pick=button('bx-pick',t('리본 5개로 선택','Pick · 5 ribbons'),()=>confirm('pick'));
 pick.disabled=!safe||owns;
 const back=button('bx-back',t('도감 보기','View collection'),()=>{
  selected=missing.some(i=>i.id===returnTo)?returnTo:null;
  display();
 });
 main.classList.add('panel-icon');back.classList.add('panel-icon');
 if(result&&returnGoal&&region!==returnGoal.region){
  const dest=returnGoal;
  const home=button('bx-return',t(dest.item.name+' · 목표로 돌아가기','Back to '+dest.item.name),()=>open(dest.region,dest.item.id));
  bottom.append(home);
 }else if(result)bottom.append(back);
 else if(!unlocked){
  const route=el('a','bx-route',t('스테이지로 이동','Go to region'));
  route.href='#journey?region='+region;
  route.onclick=()=>dialog.close();
  bottom.append(route);
 }else if(draw.length&&(window.runway||choose||draw.length===1)&&owns){
  // A different device may have obtained the requested cut while the
  // player was earning points. Never quote a different item in its place.
  note.textContent=t('이미 보유한 의상이에요.','Already in your closet.');
  bottom.append(button('bx-back',t('남은 의상 보기','View remaining items'),()=>{selected=null;display();}));
 }else if(draw.length){
  if(canPick&&!owns)bottom.append(pick);
  else if(goal&&!free&&goal.freeReady>=goal.need){
   const next=chapters.find(c=>c.id===goal.freeRegion);
   const route=button('bx-free',t('무료 '+goal.need+'곳 → 선택','Pick after '+goal.need+' free'),()=>open(next.id,null,goal));
   route.disabled=!safe;
   route.setAttribute('aria-label',route.textContent+' · '+next.name+' · 0 P');
   bottom.append(route);
   note.querySelector('.bx-advice').textContent=t(next.name+'부터 무료 · 목표까지 0 P','Free at '+next.name+' · 0 P to pick');
  }else if(goal&&!free&&!window.runway.testing&&goal.need===1){
   // Do not substitute a new action under a finger while a quote loads.
   const trade=button('bx-trade',t('리본 1개 더','1 more ribbon'),()=>showRoutes(goal));
   bottom.append(trade);
   ribbonRequest().then(q=>{
    if(!trade.isConnected||q.rev!==shownRev||q.used||q.stars<ribbonTokenPrice)return;
    trade.textContent=t('토큰으로 선택','Trade & pick');
    trade.classList.add('ready');
   }).catch(()=>{});
  }
  if(!canPay&&safe){
   main.disabled=false;
   const need=boxPrice-avatarBalance(v);
   main.textContent=t(need+'P 더 모으기','Earn '+need+' P more');
   main.onclick=()=>{
    dialog.close();document.getElementById('lookbook').close();
    openEarnings(null,window.runway?item.id:null);
   };
  }
  bottom.append(main);
  if(bottom.childElementCount>1)main.classList.add('bx-secondary');
 }else bottom.append(button('bx-back',t('닫기','Close'),()=>dialog.close()));
 if(!safe)status.textContent=t('저장 상태를 확인해 주세요.','Check your save first.');
 const more=el('details','bx-more');
 if(pending.length){
  more.append(el('summary','',t('추가 보상 조건 ','More rewards ')+pending.length));
  for(const {item:prize,ready} of pending){
   const a=el('a','',prizeLabels(chapter)[prize.reward]+' · '+(ready?t('보상 선택','Choose reward'):t('지도 보기','View map')));
   a.href=ready?'#avatar?item='+prize.id+'&choose=1':'#journey?region='+region;
   a.onclick=()=>{dialog.close();document.getElementById('lookbook').close();};
   more.append(a);
  }
 }
 dialog.append(head,stage,meter,status);
 if(!result){
  const contents=el('div','bx-contents');
  contents.append(info,list);
  if(pending.length)contents.append(more);
  dialog.append(contents,note);
 }else dialog.append(el('p','bx-rule',result.duplicate?t('이미 가진 아이템이에요. 리본으로 바꾸어 담았어요.','You own this piece. It became ribbons.'):t('옷장에 담았어요. 지금 입은 옷은 그대로예요.','In your closet. Your current look is unchanged.')));
 dialog.append(bottom);dialog.scrollTop=0;
 renderAvatar(model,{...who,face:result&&!result.duplicate?'surprise':who.face,equipped:outfit,dyes:undefined},{frame,
  pose:result&&!result.duplicate&&!frame?'wave':'idle',decorative:true,onReady(){
  if(result&&!result.duplicate)prizeLight(model,[item.slot],880);
 }});
 if(!result)for(const [target,piece] of thumbnails){
  const wearer=isFor(piece,v.body)?currentModel(v):otherModel(v);
  renderAvatar(target,{...wearer,dyes:undefined},{outfit:{...wearer.equipped,hat:null,accessory:null,[piece.slot]:piece.id},
   thumbnail:true,decorative:true,framing:'slot',focusSlot:piece.slot});
 }
 function confirm(kind){
  const choice=kind==='pick';
  const question=choice?t(item.name+' 선택 · 리본 '+ribbons+' → '+(ribbons-ribbonPrice)+'개','Pick '+item.name+' · Ribbons '+ribbons+' → '+(ribbons-ribbonPrice)):
    choose||draw.length===1?t(item.name+' 확정 · '+boxPrice+' P · 리본 +1',item.name+' guaranteed · '+boxPrice+' P · +1 ribbon'):
    t('무작위 1회 · '+boxPrice+' P 사용','Random draw · Spend '+boxPrice+' P');
  status.textContent=question+' · '+(choice?'0 P':avatarBalance(v)+' → '+(avatarBalance(v)-boxPrice)+' P');
  bottom.replaceChildren(button('bx-back',t('취소','Cancel'),()=>display()),
    button('bx-confirm',t('확인','Confirm'),()=>commit(kind)));
  dialog.scrollTop=0;
 }
 async function commit(kind){
  if(busy)return;
  busy=true;
  for(const b of dialog.querySelectorAll('button'))b.disabled=true;
  const outcome=await openThemeBox({region,key:state.key,kind,id:item.id},shownRev);
  busy=false;
  if(!dialog.open)return;
  if(!outcome.ok){
   if(outcome.reason==='checking')return checkResult();
   if(outcome.reason==='unconfirmed')return display(null,t('확인된 개봉이 없어요. 잔액을 확인해 주세요.','No opening found. Review your balance.'));
   display(null,outcome.reason==='stale'?t('보상 목록이 변경됐어요. 다시 확인해 주세요.','Rewards changed. Please review again.'):t('개봉 내역을 다시 확인해 주세요.','Please check your box history.'));return;
  }
  reveal(outcome,item.id);
 }
}

// This sheet is mounted only on the member client. It never sends a spend
// request on open, recovery, navigation or while changing a tab.
const routes=el('dialog');
routes.id='ribbon-routes';
routes.setAttribute('aria-labelledby','ribbon-title');
if(window.runway){
 document.body.append(routes);
 window.addEventListener('teum-ribbon',()=>showRoutes());
 window.addEventListener('hashchange',()=>routes.close());
}
async function ribbonRequest(quote){
 const {owner}=window.runway;
 const body=quote?{owner,action:'exchange',week:quote.week,rev:quote.rev,stars:quote.stars}:{owner,action:'quote'};
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),9000);
 try{
  const r=await fetch('/api/ribbon',{method:'POST',signal:controller.signal,
   headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(r.status===401)window.runway.signOut();
  if(!r.ok)throw Error('ribbon');
  return await r.json();
 }finally{clearTimeout(timer)}
}
function showRoutes(goal,initial=goal?.free?1:0){
 const member=window.runway;
 if(!member||routes.open||busy)return;
 const opener=document.activeElement;
 let spending=false,paid=false,serial=0,refresh=false;
 const head=el('div','bx-head');
 const title=el('h2','',goal?.item.name||t('리본 교환','Ribbon exchange'));
 title.id='ribbon-title';
 const close=button('bx-close','×',()=>routes.close());
 close.setAttribute('aria-label',t('닫기','Close'));
 head.append(title,close);
 const tabs=el('div','ribbon-tabs'),content=el('div','ribbon-body');
 content.setAttribute('aria-live','polite');
 const names=[t('토큰 교환','Trade'),t('무료 상자','Free boxes'),t('추첨 확률','Odds')];
 if(goal)names.forEach((name,i)=>tabs.append(button('',name,()=>select(i))));
 routes.replaceChildren(head,tabs,content);
 routes.showModal();
 guardDialog(routes,opener);
 routes.oncancel=e=>{if(spending)e.preventDefault();};
 routes.onclose=()=>{
  serial++;
  if(refresh&&dialog.open)display();
  if(paid)window.dispatchEvent(new Event('teum-ribbon-paid'));
 };
 const line=text=>el('p','',text);
 const strong=text=>el('strong','',text);
 const action=(name,fn)=>button('ribbon-action',name,fn);
 function select(i){
  if(spending)return;
  const key=++serial;
  [...tabs.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  if(!i){
   if(member.testing){
    content.replaceChildren(line(t('시험용 계정은 토큰을 교환할 수 없어요.','Test profiles cannot trade tokens.')));
    return;
   }
   content.replaceChildren(line(t('잔액을 확인하고 있어요.','Checking balance…')));
   ribbonRequest().then(q=>{
    if(key===serial&&routes.open)showQuote(q);
   }).catch(()=>{if(key===serial&&routes.open)recover()});
   return;
  }
  const state=boxGoal(member.value,{records:member.records},goal.item.id);
  if(!state){
   content.replaceChildren(line(t('보유 내역을 다시 확인해 주세요.','Check your collection again.')));
   return;
  }
  const {unlocked,free,ribbons,need,freeReady,freeLeft}=state;
  const rule=line(t('리본은 모든 지역이 함께 써요. 개봉 시 새 옷 +1개, 중복 +3개예요.',
   'Ribbons work across regions. A new draw gives 1 ribbon, a duplicate gives 3.'));
  if(i===1){
   const count=freeReady+Number(free&&unlocked);
   const available=freeLeft+Number(free);
   content.replaceChildren(strong(t('지금 무료 '+count+'곳 · 미개봉 '+available+'곳',
    count+' free now · '+available+' unopened')),rule);
   const info=need>available?t('무료 상자만으로는 리본 '+(need-available)+'개가 더 필요해요.',
    'After all free draws, ribbons still needed · '+(need-available)):
    need?t('지역별 첫 무료 상자 '+need+'개로 리본 5개를 모을 수 있어요.',
     need===1?'Open 1 free box to reach 5 ribbons.':'Open '+need+' free boxes to reach 5 ribbons.'):t('선택에 필요한 리본을 모았어요.','You have enough ribbons to pick.');
   content.append(line(t('보유 리본 '+ribbons+'개 · ','Ribbons '+ribbons+' · ')+info));
   const next=free&&unlocked?state.region:state.freeRegion||state.nextRegion;
   if(next){
    const name=chapters.find(c=>c.id===next).name;
    const ready=!!state.freeRegion||free&&unlocked;
    const label=ready?t(name+' 무료 상자 보기','See '+name+' free box'):t(name+' 개봉 조건 보기','How to unlock '+name);
    content.append(action(label,()=>{
     routes.close();
     if(next===state.region)open(next,state.item.id);
     else open(next,null,returnGoal||state);
    }));
   }
  }else{
   const {target,total,maxCost,duplicate}=state.odds;
   const odds=fraction(target,total);
   content.replaceChildren(strong(!unlocked?t('지역 완주 후 열려요.','Clear this region first.'):
    (free?t('첫 무료','First free draw'):boxPrice+' P')+' · '+odds),rule);
   if(!unlocked)return;
   const {draw,missing}=boxState(member.value,{records:member.records},state.region);
   const own=state.choose?Number(isFor(state.item,member.value.body)):
    draw.filter(i=>missing.includes(i)&&isFor(i,member.value.body)).length;
   content.append(line(t('내 모델 새 옷 ','New for my model ')+percent(own,total)+
    t(' · 다른 모델 ',' · Other model ')+percent(total-duplicate-own,total)+
    t(' · 중복 ',' · Repeat ')+percent(duplicate,total)));
   if(free)content.append(line(t('첫 무료 상자는 전용품 3종 중 하나예요. 반대 모델 보상은 다음부터 나와요.',
    'Your first free box contains one of 3 exclusives. The other model’s prize can only appear later.')));
   else if(state.choose)content.append(line(t('두 벌 중 고른 옷을 확정으로 받아요.','Choose either of the remaining pieces.')));
   else if(target===total)content.append(line(t('미보유 마지막 한 벌은 확정이에요.','The last missing piece is guaranteed.')));
   else if(state.boost)content.append(line(t('내 목표 한 벌의 추첨 가중치가 2배예요.','Your pinned goal has double weight.')));
   else if(!state.boost&&missing.length>=3)content.append(line(t('지역 보상을 모두 받고 목표를 지정하면 그 옷의 가중치가 2배예요.',
    'Claim every regional reward and pin a goal to give it double weight.')));
   content.append(line(t('이 상자에서 리본 5개가 모이면 바로 고를 때 최대 '+maxCost+' P',
    'Same pool · Pick at 5 ribbons · Max '+maxCost+' P')));
  }
 }
 function recover(){
  content.replaceChildren(line(t('교환 결과를 확인하려면 잔액을 다시 불러오세요.','Reload your balance to check the result.')),
   action(t('잔액 확인','Check balance'),()=>select(0)));
 }
 function showQuote(q){
  const ledger=boxLedger(member.value);
  const allOwned=!!ledger&&boxThemes.every(id=>{
   const state=boxState(member.value,{records:member.records},id,ledger);
   return state&&state.have===state.total;
  });
  const price=ribbonTokenPrice,can=!allOwned&&!q.used&&q.stars>=price;
  if(q.rev>member.rev){
   refresh=true;
   void member.confirmWallet();
  }
  const label=t('별 토큰 '+price+'개로 리본 1개',price+' tokens for 1 ribbon');
  const status=allOwned?t('상자 수집 완료 · 별 토큰을 보관해요','All box items owned · Keep your tokens'):
   q.used?t('이번 주 교환 완료','Already traded this week'):
   can?label:t('별 토큰 '+(price-q.stars)+'개 더 필요','More tokens needed · '+(price-q.stars));
  const money=el('div','ribbon-money');
  money.append(el('b','',t('별 토큰 ','Tokens ')+q.stars+(can?' → '+(q.stars-price):'')),
   el('b','',t('리본 ','Ribbons ')+q.ribbons+(can?' → '+(q.ribbons+1):'')));
  const timing=t('주 1회 · 월요일 오전 9시 갱신 (한국)','Once a week · Mon 9 AM KST');
  content.replaceChildren(strong(status),money,line(timing));
  if(goal)content.append(line(q.ribbons>=ribbonPrice?t('리본 5개로 선택 가능','Ready to pick for 5 ribbons'):
   t('선택까지 리본 '+(ribbonPrice-q.ribbons)+'개 더 · 선택 시 −5',
    (ribbonPrice-q.ribbons)+' more ribbons · Pick costs 5')));
  if(can)content.append(line(t('별 토큰은 달빛 테두리에도 쓸 수 있어요.','Tokens can also buy the moonlit frame.')));
  if(!can){
   if(!q.used&&!allOwned)content.append(line(label+' · '+t('오늘의 퍼즐 하루 1개','1 token per daily puzzle')));
   content.append(action(t('확인','Done'),()=>routes.close()));
   return;
  }
  const confirm=action(t('교환 내용 확인','Review trade'),()=>{
   content.replaceChildren(strong(t('리본 1개로 교환할까요?','Trade for 1 ribbon?')),money,line(timing));
   const choices=el('div','ribbon-confirm');
   choices.append(button('',t('취소','Cancel'),()=>showQuote(q)),
    action(t('토큰 5개 사용','Spend 5 tokens'),()=>commitTrade(q)));
   content.append(choices);
  });
  content.append(confirm);
 }
 async function commitTrade(q){
  if(spending)return;
  spending=true;
  for(const b of routes.querySelectorAll('button'))b.disabled=true;
  const key=++serial;
  let result;
  try{
   try{result=await ribbonRequest(q);}
   catch{
    // Never repeat a debit on a timeout. Reconcile only via a fresh read.
    result=await ribbonRequest();
   }
   const synced=await member.confirmWallet();
   if(key!==serial||!routes.open)return;
   refresh=true;
   if(!synced||member.rev<result.rev){recover();return;}
   paid=result.used&&result.week===q.week;
   if(!paid){
    content.replaceChildren(line(t('잔액이나 주차가 바뀌었어요. 다시 확인해 주세요.',
     'Balance or week changed. Please review again.')),action(t('잔액 확인','Check balance'),()=>select(0)));
   }else showQuote(result);
  }catch{if(key===serial&&routes.open)recover();}
  finally{
   spending=false;
   if(key===serial)for(const b of routes.querySelectorAll('button'))b.disabled=false;
  }
 }
 select(initial);
}
