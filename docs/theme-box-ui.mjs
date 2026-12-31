import {prizeLight} from './prize-light.mjs';
import {openEarnings} from './earn.mjs';
import {language} from './locale.mjs';
import {chapters} from './campaign.mjs';
import {boxThemes,boxState,boxLedger,boxPrice,ribbonPrice} from './theme-boxes.mjs';
import {readAvatar,openThemeBox,switchModel,toggleFavorite} from './avatar-store.mjs';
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
let busy=false,region,selected;
const home=document.getElementById('home-box');
function refreshHome(){
 const {value:v,writable}=readAvatar(),journey=readJourney();
 home.hidden=true;
 if(!writable||!journey.writable||!Object.keys(journey.value.records).length)return;
 const ledger=boxLedger(v),offers=boxThemes.map(id=>boxState(v,journey.value,id,ledger)).filter(Boolean);
 const free=offers.filter(s=>s.unlocked&&s.free);
 const pick=offers.find(s=>s.canPick);
 if(!free.length&&!pick)return;
 home.hidden=false;
 home.dataset.themeBox=(free[0]||pick).region;
 home.textContent=free.length?t('무료 상자 ','Free box ×')+free.length:t('선택 상자','Pick a gift');
}
function open(regionId,id){
 if(busy||!boxThemes.includes(regionId))return;
 region=regionId;selected=id;
 if(!dialog.open)dialog.showModal();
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

function display(result=null,message=''){
 const {value:v,writable}=readAvatar(),journey=readJourney();
 const state=boxState(v,journey.value,region);
 if(!state){dialog.close();return;}
 const {free,unlocked,pool,missing,pending,draw,have,total,ribbons,canPick}=state;
 const chapter=chapters.find(c=>c.id===region);
 const favorites=v.collection?.favorites||[];
 const item=pool.find(i=>i.id===selected)||missing.find(i=>favorites.includes(i.id))||missing[0]||pool[0];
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
  label.append(button('bx-try',opposite?t('모델 전환 후 입어보기','Switch & try on'):t('입어보기','Try on'),async()=>{
   if(opposite&&!(await switchModel(item.body||'female')).ok){
    status.textContent=t('모델을 바꿀 수 없어요.','Could not switch model.');return;
   }
   dialog.close();document.getElementById('lookbook').close();
   const dest='#avatar?item='+item.id;
   if(location.hash===dest)window.dispatchEvent(new Event('hashchange'));
   else location.hash=dest;
  }));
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
 const list=el('div','bx-list');
 const thumbnails=[];
 for(const it of pool){
  const picked=v.owned.includes(it.id),chance=draw.includes(it)?'1/'+draw.length:'—';
  const b=button('bx-item','',()=>{selected=it.id;display();});
  b.dataset.boxItem=it.id;
  b.setAttribute('aria-pressed',String(it.id===item.id));
  const art=el('span','bx-thumb');art.setAttribute('aria-hidden','true');
  thumbnails.push([art,it]);
  b.title=it.name;
  b.append(art,el('span','bx-name',(favorites.includes(it.id)?'♥ ':'')+it.name),
   el('small','',(picked?'✓ ':it.box?'✦ ':'')+(chance==='1/1'?'100%':chance)));
  list.append(b);
 }
 const info=el('div','bx-info');
 info.append(el('strong','',t('상자 수집 ','Collection ')+have+'/'+total),el('small','',t('✦ 전용　✓ 보유　·　개봉 확률','✦ Exclusive　✓ Owned · Odds')));
 const note=el('p','bx-rule',t('새 옷은 리본 1개, 중복은 리본 3개를 받아요. 리본 5개로 미보유 의상 하나를 고르세요.','New items give 1 ribbon, duplicates give 3. Pick an unowned piece for 5 ribbons.'));
 if(!unlocked)note.textContent=t('지역을 완주하면 첫 상자는 무료예요.','Complete this region for your free first box.');
 else if(!missing.length)note.textContent=pending.length?t('남은 클리어 보상을 선택하면 반대편 의상이 추가돼요.','Claim the remaining stage prizes to add their other styles.'):t('이 테마의 모든 아이템을 모았어요!','Collection complete!');
 else if(free)note.textContent=item.reward?t('전용 3종 중 무작위 1개 + 리본 1개. 이 옷은 개봉 후 리본 5개로 선택해요.','1 random exclusive + 1 ribbon. Pick this cut for 5 ribbons after opening.'):
  t('전용 3종 중 무작위 1개 + 리본 1개','1 of 3 exclusives at random + 1 ribbon');
 else if(missing.length===1)note.textContent=t('마지막 한 벌은 확정으로 받아요.','Your last available item is guaranteed.');
 const bottom=el('div','bx-actions');
 const main=button('bx-open',free?t('무료로 열기','Open free'):t(boxPrice+'P로 열기','Open · '+boxPrice+' P'),()=>free?commit('free'):confirm('points'));
 main.disabled=!safe||!canPay;
 const pick=button('bx-pick',t('리본 5개로 선택','Pick · 5 ribbons'),()=>confirm('pick'));
 pick.disabled=!safe||owns;
 const back=button('bx-back',t('도감 보기','View collection'),()=>{selected=null;display();});
 main.classList.add('panel-icon');back.classList.add('panel-icon');
 if(result)bottom.append(back);
 else if(!unlocked){
  const route=el('a','bx-route',t('스테이지로 이동','Go to region'));
  route.href='#journey?region='+region;
  route.onclick=()=>dialog.close();
  bottom.append(route);
 }else if(draw.length){
  if(canPick)bottom.append(pick);
  if(!canPay&&safe){
   note.textContent+=' '+t('개봉 비용은 '+boxPrice+'P예요.','Opening costs '+boxPrice+' P.');
   main.disabled=false;
   const need=boxPrice-avatarBalance(v);
   main.textContent=t(need+'P 더 모으기','Earn '+need+' P more');
   main.onclick=()=>{dialog.close();document.getElementById('lookbook').close();openEarnings();};
  }
  bottom.append(main);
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
  const question=choice?t('‘'+item.name+'’ 선택에 리본 5개를 쓸까요?', 'Spend 5 ribbons on '+item.name+'?'):
    draw.length===1?t('‘'+draw[0].name+'’ 확정 획득에 '+boxPrice+'P를 쓸까요?', 'Spend '+boxPrice+' P for '+draw[0].name+'?'):
    t(boxPrice+'P로 무작위 아이템 1개를 받을까요?', 'Spend '+boxPrice+' P for one random item?');
  status.textContent=question;
  bottom.replaceChildren(button('bx-back',t('취소','Cancel'),()=>display()),
    button('bx-confirm',t('확인','Confirm'),()=>commit(kind)));
  dialog.scrollTop=0;
 }
 async function commit(kind){
  if(busy)return;
  busy=true;
  for(const b of dialog.querySelectorAll('button'))b.disabled=true;
  const outcome=await openThemeBox({region,key:state.key,kind,id:item.id});
  busy=false;
  if(!dialog.open)return;
  if(!outcome.ok){
   display(null,outcome.reason==='stale'?t('보상 목록이 변경됐어요. 다시 확인해 주세요.','Rewards changed. Please review again.'):t('저장하지 못했어요. 차감된 재화는 없어요.','Could not save. Nothing spent.'));return;
  }
  selected=outcome.item.id;
  display(outcome);
 }
}
