import {guardDialog} from './dialog-back.mjs';
import {joined as ranksEnabled,participate as setRanks} from './member-rank.mjs';
import {language} from './locale.mjs';
import {readJourney} from './journey-saves.mjs';
import {readScore} from './score-saves.mjs';
import {freePlayLink,recalledBox} from './earn.mjs';
import {currentLevel,journeyCatalog,stageNumber} from './campaign.mjs';
import {stageEntry} from './stage-entry.mjs';
import {avatarThemes,avatarSlots,itemById} from './avatar-data.mjs';
import {pager} from './pager.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {currentWeek,period,trialOutfit} from './week-core.mjs';
import {salePrice} from './collection-core.mjs';
import {claimWeek} from './avatar-store.mjs';
import {firstGiftAvailable} from './debut.mjs';
import {availableGifts,collectionMission} from './wardrobe-core.mjs';
import {decodeStyle} from './style-code.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const en=language==='en',t=(ko,eng)=>en?eng:ko;
const $=s=>document.getElementById('hub').querySelector(s),root=$('article'),dialog=$('dialog'),form=$('form');
const time=at=>new Date(at).toLocaleString(en?'en-US':'ko-KR',{dateStyle:'short',timeStyle:'short'});
const num=n=>n.toLocaleString('ko-KR');
const labels={register:'가입',claimAvatarGame:'퍼즐 보상',claimVisit:'출석',claimWeek:t('주간 목표','Weekly goals'),openThemeBox:'테마 상자',boutique:'상점',purchaseAvatar:'구매',purchaseAndWearAvatar:'코디 적용',mission:'미션',points:'포인트 조정',give:'의상 지급',take:'의상 회수',bar:'이용 제한',allow:'제한 해제',mail:'우편',offer:'특가 설정',endoffer:'특가 해제',event:'이벤트 등록',end:'이벤트 마감',answer:'비공개 문의 답변',resolve:'신고 처리',tester:'시험 계정 생성',allitems:'시험 의상',attendance:'출석 시험',unlock:'시험 스테이지',reset:'시험 초기화',saveFirstLook:'첫 코디',claimWardrobeRewards:'의상 보상',saveFair:'이벤트',initial:'기존 보유'};
function node(parent,tag,txt='',cls=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el;
}
const box=(p,c='')=>node(p,'div','',c);
const link=(p,label,href)=>{const a=node(p,'a',label,'button');a.href=href;return a;};
function section(title,fold=false,parent=root){
 const s=node(parent,fold?'details':'section');node(s,fold?'summary':'h2',title);return s;
}
function row(parent,title,sub=''){
 const r=box(parent,'row'),info=box(r);node(info,'b',title);if(sub)node(info,'small',sub);return r;
}
function button(parent,label,fn,solid=false){
 const b=node(parent,'button',label,solid?'solid':'');b.type='button';
 if(!fn)b.disabled=true;
 else b.onclick=async()=>{
  b.disabled=true;
  try{await fn();}catch(e){notice(e.message);}finally{b.disabled=false;}
 };
 return b;
}
function input(parent,placeholder,type='text'){
 const el=node(parent,'input');el.type=type;el.placeholder=placeholder;el.setAttribute('aria-label',placeholder);return el;
}
function select(parent,options,label='선택'){
 const el=node(parent,'select');el.setAttribute('aria-label',label);
 for(const [key,title] of options)el.add(new Option(title,key));
 return el;
}
function bar(parent,n,max,name=''){
 const el=node(parent,'progress');el.max=max||1;el.value=max?Math.min(n,max):1;el.setAttribute('aria-label',name+' '+t('진행도','Progress'));
}
const previews=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!target.isConnected)continue;
  if(isIntersecting)target.drawPreview();
  else releaseAvatar(target);
 }
},{rootMargin:'240px'});
function clearArt(container){
 for(const art of container.querySelectorAll('.art'))previews.unobserve(art);
 releaseAvatar(container);
}
function art(parent,value,options={}){
 const target=box(parent,'art');
 if(value){
  target.drawPreview=()=>renderAvatar(target,value,{decorative:true,mini:true,...options});
  previews.observe(target);
 }
 return target;
}
const member=window.runway;
let data,timer,sequence=0;
const params=()=>new URLSearchParams(location.hash.split('?')[1]);
const page=()=>location.hash.startsWith('#hub?')?params().get('tab'):null;
const view=()=>params().get('view');
const playerName=id=>id===member.owner?'나':id?.slice(0,6);
export function notice(msg,{gift}={}){
 const toast=document.getElementById('rp-notice');
 // Keep the live region inside the runway while on Home. An absolute
 // position follows its size even while the browser toolbar is moving.
 const runway=document.body.dataset.view==='home'&&document.querySelector('#home .catwalk');
 const host=runway||document.body;
 if(toast.parentElement!==host)host.append(toast);
 toast.toggleAttribute('data-gift',!!(runway&&gift));
 toast.textContent=runway&&gift?gift+t(' 받음',' saved'):msg;
 toast.setAttribute('aria-label',msg);
 clearTimeout(timer);toast.hidden=false;
 timer=setTimeout(()=>toast.hidden=true,runway?2400:3500);
}
window.addEventListener('hashchange',()=>{
 clearTimeout(timer);
 document.getElementById('rp-notice').hidden=true;
});
async function api(path,body){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 const opts={cache:'no-store',signal:controller.signal,headers:{'X-Player':member.owner}};
 if(body)Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/json','X-Player':member.owner},body:JSON.stringify({owner:member.owner,...body})});
 let res;
 try{
  res=await fetch('/api/'+path,opts);
  if(res.ok)return await res.json();
 }catch{
  // Only reads may be replayed. A write may have reached the server already.
  if(body)throw Error(t('처리 결과를 확인하지 못했어요. 다시 시도하기 전에 최신 기록을 확인하세요.','Could not confirm the change. Check your latest records before retrying.'));
  throw Object.assign(Error(t('연결이 끊겼어요. 다시 연결되면 불러올게요.','Disconnected. We’ll reload when you reconnect.')),{retryRead:true});
 }finally{
  clearTimeout(timeout);
  // Lost write acknowledgements are also a reason to stop using old totals.
  if(body)invalidateSummary();
 }
 if(res.status===401||(!body&&res.status===403&&path==='club'))location.replace('/');
 throw Error(({400:t('입력 내용을 확인하세요.','Check the fields.'),403:t('비밀번호나 권한을 확인하세요.','Check your password or permissions.'),409:t('이미 처리됐거나 조건이 맞지 않아요. 잔액과 최신 기록을 확인하세요.','Check your balance and latest records.'),429:t('잠시 후 다시 시도해 주세요.','Please try again soon.')})[res.status]||t('연결을 확인하고 다시 시도하세요.','Check your connection and retry.'));
}
function readFailed(region,error,read){
 region.textContent=error.message;
 const retry=button(region,t('다시 시도','Try again'),read);
 if(error.retryRead)retry.dataset.retryRead='';
}
export function retryReads(){
 if(!page())return false;
 const buttons=root.querySelectorAll('button[data-retry-read]:enabled');
 for(const retry of buttons)retry.click();
 return buttons.length>0;
}
async function act(action,fields={},msg=t('저장했어요','Saved'),path='club'){
 const out=await api(path,{...fields,action});
 await load(true);
 // Reuse the contest note so the acknowledgement never covers the pager.
 const status=page()==='social'&&$('.contest-info output');
 if(status){
  status.textContent=msg;
  setTimeout(()=>status.textContent='',3500);
 }else notice(msg);
 return out;
}
// Touch activation on iOS does not necessarily focus the button before it is disabled.
const leavingPage=Symbol('leavingPage');
let opener;
root.addEventListener('click',e=>{opener=e.target.closest('button,[role=button]');},true);
const viewport=window.visualViewport;
function fitInputs(){
 if(!dialog.open||!viewport)return;
 const top=Math.max(0,viewport.offsetTop);
 const bottom=Math.max(0,window.innerHeight-top-viewport.height);
 dialog.style.setProperty('--form-top',top+'px');
 dialog.style.setProperty('--form-bottom',bottom+'px');
 dialog.classList.toggle('short-form',viewport.height<425);
 const area=$('#fields'),focus=document.activeElement;
 if(area.contains(focus)){
  const {top:edge,bottom:end}=area.getBoundingClientRect(),r=focus.getBoundingClientRect();
  if(r.top<edge)area.scrollTop+=r.top-edge-4;
  else if(r.bottom>end)area.scrollTop+=r.bottom-end+4;
 }
}
function open(title,fields,submit,caption=t('확인','Confirm')){
 const region=$('#fields');clearArt(region);region.replaceChildren();$('dialog h2').textContent=title;$('dialog [role=alert]').textContent='';
 const controls={};
 for(const [name,label,type,initial] of fields){
  if(!name){node(region,type||'p',label);continue;}
  const wrap=node(region,'label',label);
  const el=Array.isArray(type)?select(wrap,type,label):type==='note'?node(wrap,'textarea'):input(wrap,label,type);
  if(type==='note'){
   el.rows=4;el.minLength=3;el.maxLength=500;el.autocomplete='off';
   el.setAttribute('aria-label',label);
  }
  if(initial!==undefined)el.value=initial;
  if(type==='password'){
   el.minLength=8;el.maxLength=128;
   el.autocomplete=name==='password'?'current-password':'new-password';
   el.placeholder=name==='next'?t('8자 이상','8+ characters'):'';
  }
  el.required=true;controls[name]=el;
 }
 if(controls.repeat)region.oninput=()=>{
  if(!controls.repeat.hasAttribute('aria-invalid')||controls.repeat.value!==controls.next.value)return;
  controls.repeat.removeAttribute('aria-invalid');
  $('dialog [role=alert]').textContent='';
  fitInputs();
 };
 else region.oninput=null;
 const ok=$('footer .solid'),cancel=$('#cancel'),alert=$('dialog [role=alert]');
 ok.textContent=caption;ok.hidden=!submit;ok.setAttribute('aria-live','polite');
 ok.disabled=cancel.disabled=false;
 cancel.textContent=submit?t('취소','Cancel'):t('닫기','Close');
 form.onsubmit=async function send(e){
  e.preventDefault();if(ok.disabled||!submit)return;
  alert.textContent='';
  ok.disabled=cancel.disabled=true;
  ok.textContent=t('처리 중…','Working…');
  for(const field of Object.values(controls)){
   field.disabled=true;
   field.removeAttribute('aria-invalid');
  }
  let failed;
  try{
   const result=await submit(Object.fromEntries(Object.entries(controls).map(([k,el])=>[k,el.type==='number'?el.valueAsNumber:el.value])));
   if(!dialog.open||form.onsubmit!==send)return;
   // A same-document Back during location.replace would abort signing out.
   if(result===leavingPage)return;
   dialog.close();
   if(result?.code||result?.password)open(t('지금 따로 보관하세요','Save this now'),[[null,t('이 화면을 닫으면 다시 표시되지 않습니다.','This will not be shown again.')],[null,result.code||result.name+' / '+result.password,'code']]);
  }catch(error){
   if(!dialog.open||form.onsubmit!==send)return;
   alert.textContent=error.message;
   if(error.field)failed=controls[error.field];
  }finally{
   if(form.onsubmit===send){
    ok.disabled=cancel.disabled=false;ok.textContent=caption;
    for(const field of Object.values(controls))field.disabled=false;
    if(failed){
     failed.setAttribute('aria-invalid','true');
     failed.focus({preventScroll:true});
     fitInputs();
    }
   }
  }
 };
 region.scrollTop=0;
 if(!dialog.open){
  dialog.showModal();
  // Saving a change refreshes the account panel and replaces the original buttons.
  const trigger=opener,index=Array.from(root.querySelectorAll('.account-grid button')).indexOf(trigger);
  guardDialog(dialog,()=>trigger?.isConnected?trigger:root.querySelectorAll('.account-grid button')[index]);
 }
 if(region.querySelector('input,textarea')){
  fitInputs();
  viewport?.addEventListener('resize',fitInputs);
  viewport?.addEventListener('scroll',fitInputs);
 }
}
$('#cancel').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{
 if(dialog.open)return;
 viewport?.removeEventListener('resize',fitInputs);
 viewport?.removeEventListener('scroll',fitInputs);
 opener=null;
 clearArt($('#fields'));
 $('#fields').replaceChildren();
 $('#fields').oninput=null;
 form.onsubmit=null;
});
dialog.oncancel=e=>{if($('#cancel').disabled)e.preventDefault();};
const confirmAction=(title,note,fn)=>open(title,[[null,note]],fn);
const eligible=q=>q.n>=q.goal&&!q.claimed;
function tabs(options){
 const nav=node(root,'nav');
 if(page()==='social')nav.className='plaza-tabs';
 for(const [key,name] of options){
  const a=node(nav,'a',name);
  a.href='#hub?tab='+page()+'&view='+key;
  if((view()||options[0][0])===key)a.setAttribute('aria-current','page');
 }
}
function group(q){
 if(q.mail)return 'mail';
 if(q.ref.startsWith('set:'))return 'set';
 if(q.ref.startsWith('week:')||q.ref.startsWith('routine:'))return 'week';
 if(q.ref.startsWith('pass:')||q.ref.startsWith('event:'))return 'season';
 return q.ref.startsWith('day:')?'day':'growth';
}
// Match the mission list and the itemized receipt without changing the server's
// IDs or historical names. A personalized mail or event keeps its own text.
function rewardName({ref,name}){
 if(ref.startsWith('day:'))return t('하루에 1판 완료','Finish 1 game in a day');
 if(ref.startsWith('week:'))return t('한 주에 5판 완료','Finish 5 games in a week');
 if(!en||/^(event|mail):/.test(ref))return name;
 const theme=ref.startsWith('set:')&&avatarThemes.find(i=>i.id===ref.slice(4));
 if(theme)return theme.name+' collection';
 return ({'3일 출석':'Visit on 3 days','시간별 퀘스트':'Hourly quests','자유 플레이':'Free play','별 세 개로 첫 클리어':'First 3-star clear'}[name]||
  name.replace(/^레벨 (\d+) 달성$/,'Reach level $1').replace(/^시즌 보상 (\d+)단계$/,'Season tier $1'));
}
// Only show items the server actually credited, including partial claims.
let lastReceipt;
function showReceipt(){
 const {points,stars,received,skipped}=lastReceipt;
 open(t('최근 수령 내역','Last claim'),[],null);
 const fields=$('#fields');
 node(fields,'b',amounts(points,stars));
 for(const {ref,name,amount} of received){
  const mail=ref.startsWith('mail:');
  row(fields,rewardName({ref,name}),'+'+num(amount)+(mail?t(' 토큰',' tokens'):' P'));
 }
 if(skipped)node(fields,'p',t('이미 받았거나 기간이 지난 보상 '+skipped+'개는 제외했어요.',skipped+' expired or already claimed.'));
}
function amounts(points,stars){
 return [points&&'+'+num(points)+' P',stars&&'+'+num(stars)+t(' 토큰',' tokens')].filter(Boolean).join(' · ');
}
let collecting=false;
async function collect(batch,inRound=false){
 if(collecting)return;
 collecting=true;
 const others=root.querySelectorAll('[data-claim]:enabled');
 for(const button of others)button.disabled=true;
 try{
  const receipt=await api('club',{action:'collect',refs:batch.map(q=>q.ref),partial:batch.length>1});
  const {points,stars,skipped}=receipt;
  lastReceipt=receipt.received?.length?receipt:null;
  if(inRound)return receipt;
  await load(true);
  notice(amounts(points,stars)+t(' 받았어요',' claimed')+(skipped?t(' · 목록 갱신',' · List updated'):''));
 }catch(e){if(!inRound)await load(true);throw e;}
 finally{
  collecting=false;
  for(const button of others)button.disabled=false;
 }
}
let rewardTimer,resizeMissions;
const shortMissions=matchMedia('(max-height:669px)'),mediumMissions=matchMedia('(max-height:819px)');
for(const query of [shortMissions,mediumMissions]){
 query.addEventListener('change',()=>resizeMissions?.());
}
function deadline(at,now){
 const min=Math.max(0,Math.ceil((at-now)/60000));
 if(min<=60)return min+t('분 남음',' min left');
 if(min<=1440)return Math.ceil(min/60)+t('시간 남음',' h left');
 const days=Math.floor(min/1440),hours=Math.floor(min%1440/60);
 return days+t('일','d')+(hours?' '+hours+t('시간','h'):'')+t(' 남음',' left');
}
// Bulk claims never pick garments. Link to the same open choices as the wardrobe.
function garmentLink(parent){
 const pieces=availableGifts(member.value,{records:member.records});
 if(!pieces.length){
  link(parent,t('지역 보상 보기','Stage rewards'),'#journey');
  return;
 }
 const [first]=pieces;
 const label=({shoes:t('신발 고르기','Choose shoes'),top:t('상의 고르기','Choose top'),bottom:t('하의 고르기','Choose bottoms')})[first.slot];
 const single=pieces.length===1;
 const choice=link(parent,(single?label:t('의상 '+pieces.length+'개 고르기','Choose '+pieces.length+' items'))+' ›',
  single?'#avatar?item='+first.id+'&choose=1':'#avatar?gifts=1');
 choice.classList.add('pick-garment');
 if(single)choice.setAttribute('aria-label',label+' · '+first.name);
}
function missingPiece(row,q){
 const theme=q.ref.slice(4);
 const progress=collectionMission(theme,member.value);
 if(!progress||progress.n!==q.n)return false;
 const remaining=progress.missing.map(itemById);
 const next=remaining.find(item=>data.pricing.list[item.id]!==null);
 if(!next){
  node(row,'small',t('판매 일시 중지','Off sale'));
  return true;
 }
 const slot=avatarSlots.find(s=>s.id===next.slot).name;
 const name=remaining.length===1?next.name:t('다음 · '+slot,'Next · '+slot);
 const price=salePrice(next);
 const go=link(row,name+' · '+price+' P ›','#avatar?item='+next.id+'&theme='+theme);
 go.classList.add('collection-next');
 go.setAttribute('aria-label',t('미보유 ','Missing ')+slot+' · '+next.name);
 go.setAttribute('aria-description',price+' P · '+remaining.map(i=>i.name).join(', '));
 return true;
}
function rewards(anchorRef){
 // Measure the interval from the response rather than trusting the phone's wall clock.
 const serverTime=data.serverTime??Date.now(),started=summaryAt;
 const clock=()=>serverTime+(performance.now()-started);
 const deadlineAt=Math.min(...data.missions.map(q=>q.ends).filter(x=>x>serverTime));
 function tick(){
  if(page()!=='rewards'||!isFinite(deadlineAt))return;
  if(deadlineAt<=clock()){load(true);return;}
  for(const el of root.querySelectorAll('[data-deadline]'))el.textContent=deadline(Number(el.dataset.deadline),clock());
  rewardTimer=setTimeout(tick,Math.min(60000,deadlineAt-clock()+100));
 }
 tick();
 const ready=data.missions.filter(eligible),gift=firstGiftAvailable(member.value);
 const header=box(root,'reward-top');
 const rewardTitle=node(header,'h1',t('보상함','Rewards'));
 const back=recalledBox();
 if(back){
  rewardTitle.textContent='';
  const target=link(rewardTitle,t('‹ 테마 상자','‹ Theme box'),back.href);
  target.className='reward-box-return';
  target.setAttribute('aria-label',back.item.name+t(' · 상자로 돌아가기',' · Return to box'));
 }
 const claimGift=parent=>{
  const openGift=()=>document.getElementById('first-open').click();
  button(parent,t('첫 코디 받기','First look'),openGift,true).classList.add('debut-gift');
 };
 const receiptButton=parent=>button(parent,t('최근 수령 내역 ›','Last claim ›'),showReceipt).classList.add('recent-claim');
 if(ready.length){
  const all=button(header,'',()=>collect(ready),true);
  all.classList.add('claim-total');
  all.dataset.claim='';
  let points=0,stars=0;
  for(const q of ready)if(q.mail)stars+=q.amount;else points+=q.amount;
  node(all,'small',amounts(points,stars));
  all.append(t('총 '+ready.length+'건 받기','Claim all '+ready.length));
 }else if(gift)claimGift(header);
 else if(lastReceipt)receiptButton(header);
 else node(header,'span',t('받을 포인트·토큰 없음','No points or tokens due'),'payout-empty');
 const moreReceipt=lastReceipt&&(ready.length||gift);
 const names={day:t('일일','Daily'),week:t('주간','Weekly'),season:t('시즌','Season'),set:t('수집','Sets'),growth:t('성장','Growth'),mail:t('선물','Gifts')};
 const filter=view();
 if(!Object.hasOwn(names,filter)){
  const links=box(root,'actions reward-actions');
  garmentLink(links);
  if(gift&&ready.length)claimGift(links);
  if(moreReceipt)receiptButton(links);
  else link(links,t('지급 내역','History'),'#hub?tab=history');
  const cards=node(root,'nav','','reward-grid');
  cards.setAttribute('aria-label',t('미션과 선물','Goals and gifts'));
  for(const [key,name] of Object.entries(names)){
   const batch=data.missions.filter(q=>group(q)===key);
   const claim=batch.filter(eligible).length,done=batch.filter(q=>q.claimed).length;
   const a=node(cards,'a');
   a.href='#hub?tab=rewards&view='+key;
   a.setAttribute('aria-label',name);
   const line=box(a);
   if(!claim)line.insertAdjacentHTML('afterbegin',member.rewardIcon(key));
   node(line,'b',name);
   if(claim)node(line,'em',t(claim+'건 가능',claim+' ready'));
   if(key==='growth'){
    const levels=batch.filter(q=>q.ref.startsWith('level:'));
    const achieved=levels.filter(q=>q.n>=q.goal).at(-1);
    const next=levels.find(q=>q.n<q.goal)?.goal;
    const current=achieved&&'Lv.'+achieved.goal+(achieved.claimed?t(' 수령',' claimed'):t(' 달성',' reached'));
    node(a,'small',[current,next&&t('다음 Lv.'+next,'Next Lv.'+next)].filter(Boolean).join(' · '));
   }else if(key==='mail')node(a,'small',claim?t('새 선물 도착','New gifts'):gift?t('첫 코디와 헤어','First outfit & hair'):t('새 선물 없음','No new gifts'));
   else{
    const unit={day:t('미션','Missions'),week:t('목표','Goals'),season:t('보상','Rewards'),set:t('테마','Themes')}[key];
    node(a,'small',!batch.length?t('진행 중인 미션 없음','No active missions'):
     done===batch.length?t('모두 받았어요','All claimed'):unit+' '+(done+claim)+' / '+batch.length);
   }
   a.setAttribute('aria-description',a.innerText.replace(name,''));
  }
  return;
 }
 const sectionName={day:t('일일 미션','Daily missions'),week:t('주간 목표','Weekly goals'),season:t('기간 미션과 시즌 보상','Events & season'),set:t('수집 보상 · 남녀 합산','Collections · Either model'),growth:t('성장 미션','Level goals'),mail:t('선물함','Gifts')};
 const s=section(sectionName[filter]);s.className='mission-panel';
 const heading=box(s,'mission-heading');heading.append(s.firstElementChild);
 link(heading,t('‹ 전체','‹ All'),'#hub?tab=rewards').setAttribute('aria-label',t('보상함 전체','All rewards'));
 if(filter==='mail'&&gift&&ready.length)claimGift(s);
 if(filter==='week'||filter==='season'){
  const style=link(heading,t('내 목표 ›','My goals ›'),'#play?style=1');
  style.classList.add('weekly-style-link');
  style.setAttribute('aria-label',t('내 목표 · 이번 주 퍼즐과 코디','My goals · This week’s puzzle and outfit'));
  heading.insertBefore(style,heading.children[1]);
 }
 const routine=currentWeek(member.value,clock());
 if(filter==='day'){
  node(s,'small',t('출석 '+routine.total+'일 · 매일 자동 지급 · 7회마다 추가 보너스','Visits '+routine.total+' · Daily gifts and a bonus every 7 visits'));
  node(s,'small',t('한국 0시 · 출석과 미션 / 9시 · 오늘의 퍼즐과 코디','KST · Midnight for visits & goals, 9 AM for puzzle & look.'));
 }
 if(filter==='week')node(s,'small',t('월요일 0시 · 출석과 미션 / 9시 · 5판과 도장 (한국)','Mon midnight KST · 5 games & seal reset at 9 AM.'));
 if(filter==='season'){
  const steps=data.missions.filter(q=>q.step!==undefined);
  node(s,'small',steps.length&&steps.every(q=>q.claimed)?t('시즌 보상 완료 · XP 기록 유지','Season claimed · XP kept'):
   t('시즌 XP · 성공 +3 XP · 실패 +1 XP','Season XP · Win +3 XP · Loss +1 XP'));
  node(s,'small',t('오늘의 퍼즐 · 주간 보스 · 계절 스테이지','Daily puzzle · Weekly boss · Season stages'),'count-rule');
 }
 if(filter==='set'){
  const links=box(s,'actions');
  link(links,t('도감과 상자','Book & boxes'),'#avatar?book=1');
  garmentLink(links);
 }
 const list=data.missions.filter(q=>group(q)===filter);
 if(list.some(q=>/^(week|day|event):/.test(q.ref))){
  node(s,'small',t('여행은 첫 성공과 기록 경신도 집계해요. 경신은 판마다 주 1회예요.','Travel · First clear plus one improved result per stage each week.'),'count-rule');
 }
 const next=data.missions.find(q=>q.step!==undefined&&!q.claimed);
 const progress=readJourney().value;
 if(!list.length){
  if(filter==='mail')node(s,'p',gift?t('첫 코디와 헤어를 무료로 고르세요.','Choose your first outfit and hairstyle for free.'):t('받을 선물이 없어요.','No gifts yet.'));
  else node(s,'p',t('진행 중인 미션이 없어요.','No active missions.'));
 }
 const received=list.filter(q=>q.claimed);
 const pending=box(s,'mission-rows');
 const done=received.length?section(t('받은 보상 · ','Claimed · ')+received.length,true,s):null;
 const rank=q=>eligible(q)?0:q.claimed?2:1;
 for(const q of list.sort((a,b)=>rank(a)-rank(b)||(a.ends||Infinity)-(b.ends||Infinity))){
  const goalName=rewardName(q);
  const r=row(q.claimed?done:pending,goalName,q.mail?t('운영자 선물','Gift'):Math.min(q.n,q.goal)+' / '+q.goal+'  ·  '+q.amount+' P');
  r.dataset.mission=q.ref;
  if(filter==='set')r.querySelector('b').textContent=avatarThemes.find(i=>i.id===q.ref.slice(4))?.name||goalName;
  if(q.held)node(r.firstChild,'small',t('마감 후 보관 · ','Saved · ')+time(q.expires),'expiring');
  else if(q.ends&&!q.claimed){
   const label=node(r.firstChild,'small','','expiring');
   node(label,'span',deadline(q.ends,clock())).dataset.deadline=q.ends;
   if(eligible(q))label.append(t(' · 달성 보관',' · Secured'));
  }
  if(!q.mail&&!q.held)bar(r.firstChild,q.n,q.goal,goalName);
  if(q.claimed)node(r,'small',t('✓ 받음','✓ Claimed'));
  else if(eligible(q)){
   const locked=q.step!==undefined&&q!==next;
   button(r,locked?t('이전 단계부터','Previous first'):t(q.amount+(q.mail?' 토큰':' P')+' 받기','Claim '+q.amount+(q.mail?' tokens':' P')),locked?null:()=>collect([q]),true).dataset.claim='';
  }else{
   if(filter==='set'&&missingPiece(r,q))continue;
   const season=q.ref.startsWith('pass:');
   const target=q.routine==='score'?freePlayLink(readScore().value.run?.state):
    q.routine==='days'?'#home':q.routine==='quest'?'#play?quests=1':season?'#play?xp=1':
    group(q)==='set'?'#avatar?view=shop&theme='+q.ref.slice(4):q.ref==='stars:3'?'#journey':'#play';
   const journey=/^(week|day|event):/.test(q.ref);
   const route=journey?(progress.records[currentLevel(progress)]?'#play':stageEntry(progress,currentLevel(progress)).href):target;
   link(r,season?t('XP 얻기 ›','Earn XP ›'):t('이동 ›','Go ›'),route).setAttribute('aria-label',goalName+(season?t(' XP 얻기',' · Earn XP'):t(' 이동',' · Go')));
  }
 }
 // Keep the first visible mission in view across rotation, without a reload.
 const entries=[...pending.children],tools=box(root,'mission-tools'),controls=box(tools,'mission-pager');
 const pageSize=()=>shortMissions.matches?2:mediumMissions.matches?3:4;
 let anchor=Math.max(0,entries.findIndex(row=>row.dataset.mission===anchorRef));
 const show=()=>{
  const size=pageSize(),index=Math.floor(anchor/size);
  entries.forEach((row,i)=>row.hidden=Math.floor(i/size)!==index);
  pager(controls,pending,{index,total:Math.ceil(entries.length/size)},next=>{
   const focused=controls.contains(document.activeElement);
   anchor=next*size;
   show();
   if(focused){
    const arrow=next>index?controls.lastElementChild:controls.firstElementChild;
    (arrow.disabled?controls.querySelector('button:enabled'):arrow)?.focus({preventScroll:true});
   }
  });
 };
 resizeMissions=show;
 show();
 if(filter==='week'){
  const style=box(tools,'mission-trial');
  const selected=routine.trial?itemById(trialOutfit(routine.week,routine.trialTheme).top).theme:data.pricing.themeId;
  const name=avatarThemes.find(i=>i.id===selected)?.name||data.pricing.theme;
  const trial=button(style,routine.trial?t('무료 체험 종료','End trial'):t('무료 체험','Try free'),async()=>{
   const result=await claimWeek({...period(),key:'trial',enable:!routine.trial});
   if(!result.ok)throw Error('다시 시도해 주세요.');
   await load(true);notice(t('홈과 스테이지에 적용했어요','Updated on Home and in stages.'));
  });
  trial.prepend(node(trial,'small',name));
  trial.setAttribute('aria-label',name+' · '+(routine.trial?t('무료 체험 종료','End trial'):t('이번 주 무료 의상 체험','Try this week’s outfit')));
  const book=link(style,t('도감 ›','Book ›'),'#avatar?book='+selected);
  book.setAttribute('aria-label',name+t(' 도감',' album'));
 }
 if(moreReceipt)receiptButton(tools);
 if(filter==='mail')link(tools,t('선물 수령 내역','Gift history'),'#hub?tab=history&view=stars');
}
// Ignore late searches and detached panels, including after a logout or a new tab.
function records(parent,kind,draw,{search=false,period=false,initial}={}){
 const filters=box(parent,'record-filters');
 const term=search?input(filters,'검색 · 아이디 또는 닉네임','search'):null;
 const days=period?select(filters,[[0,'전체 기간'],[1,'하루'],[7,'7일'],[30,'30일'],[90,'90일']],'조회 기간'):null;
 if(term)term.maxLength=60;
 if(!term&&!days)filters.remove();
 const controls=box(parent),list=box(parent,'record-list');
 let request=0,timer;
 function show(result){
  list.replaceChildren();
  if(!result.rows.length)node(list,'p',t('기록이 없어요.','No records yet.'));
  draw(list,result.rows);
  pager(controls,list,result,index=>fetchPage(index,true));
 }
 async function fetchPage(index=0,scroll=false){
  const ticket=++request;
  const query=new URLSearchParams({kind,page:index,q:term?.value||'',days:days?.value||0});
  try{
   const result=await api('records?'+query);
   if(ticket!==request||!parent.isConnected)return;
   show(result);
   if(scroll)controls.scrollIntoView({block:'nearest'});
  }catch(e){
   if(ticket!==request||!parent.isConnected)return;
   readFailed(list,e,()=>fetchPage(index));
  }
 }
 if(term)term.oninput=()=>{request++;clearTimeout(timer);timer=setTimeout(()=>fetchPage(),200);};
 if(days)days.onchange=()=>fetchPage();
 if(initial)show(initial);
 else if(parent.tagName==='DETAILS')parent.addEventListener('toggle',()=>fetchPage(),{once:true});
 else return fetchPage();
}
function redeemFrame(){
 confirmAction(t('테두리 교환','Redeem frame'),t('별 토큰 5개를 사용해 달빛 테두리를 장착할까요?','Spend 5 star tokens on the moon frame?'),()=>act('exchange',{},t('교환했어요','Redeemed'),'exchange'));
}
function moonFrame(s){
 const panel=box(s,'moon-redeem');
 const sample=art(panel,member.value,{framing:'portrait',mini:false});
 sample.setAttribute('aria-label',t('달빛 테두리 미리보기','Moon frame preview'));
 sample.setAttribute('role','img');
 const info=box(panel);
 node(info,'b',t('달빛 테두리','Moon frame'));
 if(data.frame){
  node(info,'small',t('장착 중','Equipped'));
  link(panel,t('내 프로필','Profile'),'#read?profile=1');
 }else if(data.stars>=5){
  node(info,'small',t('별 토큰 5개','5 star tokens'));
  button(panel,t('교환','Redeem'),redeemFrame,true);
 }else{
  const need=5-data.stars;
  node(info,'small',data.stars+' / 5 · '+t(need+'개 더 필요',need+' more'));
  button(panel,t('모으는 법','How to earn'),()=>{
   open(t('별 토큰 모으기','Earn star tokens'),[],null);
   const area=$('#fields');
   node(area,'p',t('오늘의 퍼즐을 끝내면 하루에 별 토큰 1개를 받아요. 순위 참가는 선택이며 닉네임과 점수가 공개됩니다.','Finish the daily puzzle to earn one star token per day. Joining the rankings is optional and shows your nickname and score.'));
   link(area,t('순위 참가 설정','Ranking settings'),'#hub?tab=social&view=ranks');
   link(area,t('오늘의 퍼즐로 이동','Play daily puzzle'),'#play');
   link(area,t('선물함 확인','Check gifts'),'#hub?tab=rewards&view=mail');
  });
 }
 const ribbon=button(s,t('리본 교환 · 주 1회','Trade for a ribbon · Weekly'),()=>window.dispatchEvent(new Event('teum-ribbon')));
 ribbon.classList.add('weekly-ribbon-link');
 ribbon.setAttribute('aria-haspopup','dialog');
}
const historyModes=[['points',t('포인트','Points')],['stars',t('별 토큰','Tokens')],['closet',t('의상','Outfits')]];
const historyKind=()=>historyModes.find(([key])=>view()===key)?.[0]||'points';
window.addEventListener('teum-ribbon-paid',()=>{if(page()==='history'&&historyKind()==='stars')void load(true);});
function historyPage(initial){
 const kind=historyKind();
 node(root,'h1',t('거래 내역','History'));
 tabs(historyModes);
 const s=section({points:t('포인트 · ','Points · ')+num(avatarBalance(member.value))+' P',stars:t('별 토큰 · ','Star tokens · ')+num(data.stars),closet:t('보유 의상 획득 기록','Closet history')}[kind]);
 s.className='history-panel';
 if(kind==='stars'){
  node(s,'p',t('지역 별은 의상을 열고, 별 토큰은 테두리나 리본으로 교환해요.','Stage stars unlock outfits. Trade tokens for a frame or ribbon.'));
  moonFrame(s);
 }
 return records(s,kind,(list,rows)=>{
  for(const r of rows){
   if(kind==='points')transaction(list,r);
   else if(kind==='stars')row(list,r.ref.startsWith('mail:')?((en?r.giftEn:r.gift)||t('선물','Gift')):r.ref.startsWith('daily:')?t('오늘의 퍼즐','Daily puzzle'):r.ref.startsWith('season:')?t('시즌 보상','Season reward'):r.ref.startsWith('ribbon:')?t('리본 1개 교환','Redeemed 1 ribbon'):t('교환','Exchange'),time(r.at)+' · '+r.delta+t(' 토큰',' tokens'));
   else row(list,itemById(r.sku)?.name||r.sku,(labels[r.source]||r.source)+' · '+time(r.acquired));
  }
 },{initial});
}
const fairLabels={
 'fair:daily':t('오늘의 퍼즐','Daily puzzle'),'fair:boss':t('주간 보스','Weekly boss'),
 'fair:season':t('계절 스테이지','Season stage'),'fair:endless':t('연속 도전','Endless'),
 'fair:pass':t('시즌 패스','Season pass'),'fair:return':t('복귀 보상','Welcome back')
};
function transaction(parent,h,who=''){
 const event=h.action==='saveFair'&&fairLabels[h.detail?.split(', ')[0]];
 const detail=event?h.detail.split(', ').slice(1).join(', '):h.detail||'';
 const title=who+(event||labels[h.action]||h.action),when=time(h.at);
 // Receipts may include a game id before the comma-separated garment ids.
 const parts=detail.split(', '),names=parts.map(id=>itemById(id)?.name);
 const count=names.filter(Boolean).length;
 const labelsOrIds=parts.map((part,i)=>names[i]||part);
 let r;
 if(!who&&count>1){
  r=box(parent,'row');
  const info=box(r),fold=node(info,'details','','receipt'),summary=node(fold,'summary');
  node(summary,'b',title);
  node(summary,'small',when+' · '+t('품목 '+count+'개',count+' items'));
  for(const label of labelsOrIds)node(fold,'small',label);
 }else{
  r=row(parent,title,detail?when+' · '+labelsOrIds.join(', '):when);
 }
 node(r,'b',(h.delta>0?'+':'')+h.delta+' P → '+h.balance+' P');
}
const socialState=new Map();
const largeGallery=matchMedia('(min-height:860px)');
largeGallery.addEventListener('change',()=>{if(page()==='social')load(true);});
function socialQuery(){
 // Keep the original routes and server sections for bookmarks and Back.
 const options=[['looks',t('코디 구경','Looks')],['week',t('패션 대회','Runway')],['ranks',t('순위','Ranks')]];
 const mode=['week','season','looks','friends','ranks'].includes(view())?view():'week';
 const state=socialState.get(mode)||{group:mode==='friends'?'friends':'all',period:'day',page:0};
 socialState.set(mode,state);
 const size=largeGallery.matches?6:4;
 return {options,mode,state,size};
}
function social(token,{options,mode,state,size},d){
 const weekly=mode==='week',seasonal=mode==='season';
 const current=weekly||seasonal?'week':mode==='friends'?'looks':mode;
 const nav=node(root,'nav','','plaza-tabs');
 nav.setAttribute('aria-label',t('광장','Plaza'));
 for(const [key,name] of options){
  const a=node(nav,'a',name);
  a.href='#hub?tab=social&view='+key;
  if(key===current)a.setAttribute('aria-current','page');
 }
 if(member.testing){
  node(section('시험 계정'),'p','시험 계정은 친구, 투표, 대회 및 순위에 참가할 수 없어요.');
  return;
 }
 state.page=d.index;delete state.locate;
 if(d.incoming){
  const tab=nav.querySelector('[href$="view=looks"]');
  tab.dataset.incoming=Math.min(99,d.incoming);
  tab.setAttribute('aria-label',t('코디 구경 · 받은 신청 '+d.incoming+'개','Looks · '+d.incoming+(d.incoming===1?' friend request':' friend requests')));
 }
 function change(fields){
  Object.assign(state,{page:0},fields);
  load();
 }
 function respond(id,send){
  state.locate=id;
  return send().finally(()=>{delete state.locate;});
 }
 const nickOf=r=>en?r.nick.replace(/^모델 ([a-f0-9]{6})$/,'Model $1'):r.nick;
 function voteControl(parent,r,list){
  const votes='♥ '+(r.votes??r.points);
  if(r.owner===member.owner){node(parent,'small',votes+t(' · 내 코디',' · Yours'));return;}
  const submit=()=>respond(r.owner,()=>weekly?
   act(r.voted?'unvote':'vote',{target:r.owner,week:list.week}):
   act(r.voted?'undo':'vote',{season:list.season,other:r.owner},t('반영했어요','Saved'),'season'));
  const vote=button(parent,votes+(r.voted?t(' 취소',' Undo'):t(' 투표',' Vote')),()=>{
   if(dialog.open)dialog.close();
   return !r.voted&&list.voted?
    confirmAction(t('투표 변경','Change vote'),t('기존 한 표를 이 코디로 옮깁니다.','Move your vote to this look?'),submit):submit();
  },!!r.voted);
  vote.setAttribute('aria-pressed',String(!!r.voted));
  vote.setAttribute('aria-label',nickOf(r)+' · '+votes+(r.voted?t(' 투표 취소',' Undo vote'):t(' 투표',' Vote')));
 }
 function enlarge(parent,r,index){
  if(!r.style){
   const icon=box(parent,'art private-look');
   icon.setAttribute('role','img');icon.setAttribute('aria-label',t('비공개 코디','Private look'));
   return;
  }
  const style=decodeStyle(r.style),look=art(parent,style);
  if(!style)return;
  look.tabIndex=0;
  look.setAttribute('role','button');
  look.setAttribute('aria-label',nickOf(r)+t(' 코디 확대',' · Enlarge outfit'));
  look.setAttribute('aria-haspopup','dialog');
  function show(list,i,direction=0){
   const item=list.rows[i],model=item.style&&decodeStyle(item.style);
   if(item.style&&!model)return;
   open(nickOf(item),[],null);
   const fields=$('#fields'),position=list.index*size+i;
   const mannequin=box(fields,'full-look');
   if(model)renderAvatar(mannequin,model,{mini:false,decorative:true});
   else mannequin.classList.add('private-look');
   const info=box(fields,'look-details'),controls=box(info,'look-nav');
   const navigate=async step=>{
    let next=list,j=i+step;
    if(j<0||j>=list.rows.length){
     const params=new URLSearchParams({...state,section:mode,page:list.index+step,size});
     next=await api('community?'+params);
     if(!dialog.open||token!==sequence||!info.isConnected)return;
     if(!next.rows.length||next.week!==list.week||next.season!==list.season){
      dialog.close();return load();
     }
     j=step>0?0:next.rows.length-1;
    }
    show(next,j,step);
   };
   const prev=button(controls,'‹',position>0?()=>navigate(-1):null);
   prev.setAttribute('aria-label',t('이전 코디','Previous outfit'));
   node(controls,'b',(position+1)+' / '+list.count).setAttribute('aria-live','polite');
   const next=button(controls,'›',position+1<list.count?()=>navigate(1):null);
   next.setAttribute('aria-label',t('다음 코디','Next outfit'));
   if(direction){
    const same=direction>0?next:prev,other=direction>0?prev:next;
    (same.disabled?other:same).focus({preventScroll:true});
   }
   if(weekly||seasonal)voteControl(controls,item,list);
   node(info,'p',model?Object.values(model.equipped).map(id=>itemById(id)?.name).filter(Boolean).join(' · '):t('비공개 코디','Private look'));
  }
  look.onclick=()=>{
   show(d,index);
   dialog.addEventListener('close',()=>{if(look.isConnected&&!dialog.open)look.focus({preventScroll:true});},{once:true});
  };
  look.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();look.click();}};
 }
 const published=data.style,worn=data.currentStyle;
 function previewLook(code,label,active=false){
  const group=$('#fields .entry-looks')||box($('#fields'),'entry-looks');
  const card=box(group,active?'entry-selected':'');
  const style=decodeStyle(code);
  art(card,style,{mini:false});
  node(card,'b',label);
 }
 function updatePublic(){
  open(t('코디 공개','Publish'),[],()=>act('publish',{style:worn},t('공개했어요','Published'),'publish'),t('이 코디 공개','Publish look'));
  previewLook(worn,t('현재 착용','Wearing'),true);
  node($('#fields'),'p',t('다른 회원에게 닉네임과 이 코디가 보입니다. 기존 출품작과 득표는 유지돼요.','Others will see your nickname and this look. Existing entries and votes stay unchanged.'));
 }
 function enter(){
  open(weekly?t('주간 출품 확인','Weekly entry'):t('시즌 출품 확인','Season entry'),[],()=>weekly?
   act('entry',{week:d.week,style:published},t('주간 대회에 출품했어요','Entered the weekly contest')):
   act('enter',{season:d.season,style:published},t('시즌 대회에 출품했어요','Entered the season contest'),'season'),
   t('이 코디로 출품','Enter this look'));
  previewLook(published,t('출품할 코디','Your entry'),true);
  if(published!==worn){
   previewLook(worn,t('지금 입은 옷','Wearing'));
   button($('#fields'),t('지금 입은 옷으로 공개본 갱신','Update public look first'),updatePublic);
  }
  node($('#fields'),'p',t('출품 후 옷을 바꿔도 출품작은 그대로예요.','Changing clothes later will not change this entry.'));
 }
 function publish(){
  const line=box(root,'my-style');
  art(line,decodeStyle(published||worn));
  const info=box(line);
  node(info,'b',en&&!data.nick?data.display.replace(/^모델 /,'Model '):data.display);
  let status=data.style?t('대표 코디 공개 중','Published'):t('나만 보기','Private');
  if(mode==='week'){
   if(d.entered)status=t('출품 완료 · 투표 변경 가능','Entered · Change your vote anytime');
   else if(!data.style)status=t('비공개 · 공개 후 출품','Private · Publish to enter');
   else if(data.style!==data.currentStyle)status=t('공개 중 · 갱신 후 출품','Published · Update to enter');
  }
  node(info,'small',status);
  button(line,published?t('갱신','Update'):t('코디 공개','Publish'),updatePublic,true);
  if(data.style)button(line,t('비공개','Hide'),()=>confirmAction(t('공개 중지','Stop sharing'),t('주간·시즌 코디와 득표는 삭제됩니다. 시즌 참가와 퍼즐 순위는 유지돼요.','Removes weekly and season outfits and their votes. Season membership and puzzle ranks remain.'),()=>act('publish',{style:null},t('공개를 중지했어요','Now private'),'publish')));
 }
 function reportMember(id,nick,style,rank=false){
  const reasons=[['nickname',t('부적절한 닉네임','Inappropriate nickname')]];
  if(!rank)reasons.push(['conduct',t('행동','Conduct')],['other',t('기타','Other')]);
  if(style)reasons.unshift(['style',t('코디','Looks')]);
  open(t('신고 사유','Report a member'),[[null,nick],['category',t('사유','Reason'),reasons],
   [null,t('신고 당시 닉네임을 운영자가 확인합니다.','The operator can review the reported nickname.')]],async v=>{
   const result=await api('report',{...v,other:id});
   notice(t('신고 접수 #','Report #')+result.ticket);
  },t('신고 접수','Submit report'));
 }
 if(mode==='ranks'){
  const ranks=section(t('퍼즐 순위','Puzzle ranks'));
  ranks.className='rank-panel';
  const periods=box(ranks,'actions'),board=box(ranks);
  for(const [value,label] of [['day',t('오늘','Today')],['week',t('이번 주','Week')],['season',t('시즌','Season')]]){
   button(periods,label,()=>change({period:value,full:false}),state.period===value);
  }
  const draw=(r,name)=>{
   const entry=row(board,(en?'#':'')+(r.placement||r.rank)+t('위 · ',' · ')+(name||r.nick),num(r.points)+t('점',' pts'));
   if(r.owner!==member.owner)button(entry,t('신고','Report'),()=>reportMember(r.owner,r.nick,false,true))
    .setAttribute('aria-label',r.nick+t(' 닉네임 신고',' · Report nickname'));
  };
  if(!d.count)node(board,'small',t('아직 점수가 없어요.','No scores yet.'));
  const entries=state.full?d.rows:d.rows.slice(0,3);
  for(const r of entries)draw(r,r.owner===member.owner?r.nick+t(' · 나',' · Me'):'');
  if(d.mine&&!entries.some(r=>r.owner===member.owner))draw(d.mine,t('나','Me'));
  if(!d.mine)node(board,'small',t('내 순위 · 기록 없음','No rank yet'));
  if(state.full)pager(box(ranks),board,d,page=>change({page}));
  if(d.count>3)button(ranks,state.full?t('상위 3명만 보기','Show top 3'):t('전체 순위 · '+d.count+'명','All ranks · '+d.count),()=>change({full:!state.full}));
  const join=box(ranks,'rank-actions');
  const joined=ranksEnabled();
  const note=node(join,'small',member.rankNote||'');
  note.dataset.rankNote='';note.setAttribute('role','status');
  if(data.ranksHidden){
   button(join,t('순위 공개 복구','Restore ranking visibility'),()=>confirmAction(t('순위 공개','Restore visibility'),
    t('이전 일일·주간 점수와 닉네임을 다시 공개합니다. 새 점수 제출은 따로 켜 주세요.','Publish existing daily and weekly scores again. New submissions stay off.'),()=>act('restoreRanks')));
   return;
  }
  node(join,'small',t('참여 시 오늘의 퍼즐 점수와 닉네임이 공개돼요. 주간 순위는 일일 최고점 합계입니다.','Joining shares your nickname and daily score. Weekly ranks add daily bests.'));
  button(join,joined?t('이 기기의 점수 제출 중지','Stop submitting scores'):t('이 기기에서 순위 참가','Join on this device'),()=>{
   setRanks(!joined);
   return load(true);
  },!joined);
  if(data.frame)node(join,'p',t('달빛 테두리 장착 중','Moon frame equipped'));
  else if(data.stars>=5)button(join,t('달빛 테두리 교환 · 토큰 5개','Moon frame · 5 tokens'),redeemFrame);
  return;
 }
 if(mode!=='friends')publish();
 const main=section(weekly?t('주간 런웨이 · '+d.theme,'Weekly runway · '+avatarThemes[d.week%avatarThemes.length].name):seasonal?t('시즌 코디 대회','Season runway'):t('코디와 친구','Looks & friends'));
 main.className='showcase';
 const title=main.firstElementChild,head=box(main,'show-head');
 if(weekly||seasonal){
  const periods=node(head,'nav','','runway-period');
  periods.setAttribute('aria-label',t('대회 기간','Contest period'));
  for(const [key,label] of [['week',t('주간','Weekly')],['season',t('시즌','Season')]]){
   const a=node(periods,'a',label);
   a.href='#hub?tab=social&view='+key;
   a.setAttribute('aria-label',label+t(' 대회',' contest'));
   if(key===mode)a.setAttribute('aria-current','page');
  }
 }else head.append(title);
 function contestNote(text){
  const info=box(main,'contest-info');
  const label=box(info,'contest-caption');
  label.append(title);
  node(label,'small',text);
  node(info,'output');
  return label.lastElementChild;
 }
 const participate=(action,other)=>act(action,{season:d.season,other},t('반영했어요','Saved'),'season');
 if(weekly){
  if(d.entered)button(head,t('출품 취소','Withdraw'),()=>confirmAction(t('출품 취소','Withdraw'),t('이번 주 득표도 삭제됩니다.','This also removes votes for this week.'),()=>act('withdraw',{week:d.week})));
  else if(data.style===data.currentStyle&&data.style)button(head,t('대표 코디 출품','Enter look'),enter,true);
  const deadline=new Date(d.ends).toLocaleString(en?'en-US':'ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});
  const note=contestNote(deadline+t(' 마감',' deadline'));
  if(d.rows.some((r,i)=>i&&r.votes===d.rows[i-1].votes)){
   note.append(t(' · 동점은 출품순',' · Ties by entry time'));
  }
 }else if(seasonal){
  if(data.ranksHidden)link(head,t('순위 공개 설정','Ranking privacy'),'#hub?tab=social&view=ranks');
  else if(!d.joined)button(head,t('시즌 참가','Join season'),()=>participate('join'));
  else{
   if(!d.entered&&data.style)button(head,t('고정 코디 출품','Enter saved look'),enter);
   button(head,t('참가 취소','Leave'),()=>confirmAction(t('시즌 취소','Leave season'),t('시즌 점수 순위와 출품, 득표를 삭제합니다.','Removes your season rank, entry and votes.'),()=>participate('withdraw')));
  }
  contestNote(time(d.ends)+t(' 마감 · 1~3위 5·3·1토큰 · 동점은 시즌 참가순 · 0점 제외',' · Top 3 get 5/3/1 tokens · Earlier signup wins ties · Positive scores only'));
 }else{
  const filter=select(head,[['all',t('전체 공개 코디','All public looks')],['friends',t('내 친구','Friends')],['received',t('받은 신청','Received')+(d.incoming?' · '+d.incoming:'')],['sent',t('보낸 신청','Sent')]],t('회원 구분','Filter looks and friends'));
  filter.value=state.group;
  filter.onchange=()=>change({group:filter.value});
  if(state.group!=='received'&&d.incoming){
   button(main,t('받은 신청 '+d.incoming+'개 보기 ›','Review requests · '+d.incoming),()=>change({group:'received'}));
  }
 }
 const cards=box(main,'gallery');
 for(const [i,r] of d.rows.entries()){
  const c=box(cards,'tile');
  const nickname=nickOf(r);
  enlarge(c,r,i);
  if(weekly||seasonal){
   node(c,'span',(en?'#':'')+(r.rank||d.index*size+i+1)+t('위',''),'rank-tag');
   node(c,'b',nickname).title=nickname;
   voteControl(c,r,d);
  }else{
   node(c,'b',nickname);
   const connect=(kind,on,intent)=>act('connect',{kind,other:r.id,on,intent},t('반영했어요','Updated'),'connect');
   const relation=r.sent?(r.received?'remove':'withdraw'):r.received?'accept':'request';
   const friend=async intent=>{
    const current=dialog.open&&form.onsubmit;
    await connect('friend',intent==='request'||intent==='accept',intent);
    if(dialog.open&&current===form.onsubmit)dialog.close();
   };
   const actions=box(c,'actions');
   const incoming=state.group==='received';
   if(incoming){
    c.classList.add('request-tile');
    button(actions,t('수락','Accept'),()=>friend('accept'),true);
    button(actions,t('거절','Decline'),()=>friend('decline'));
   }else if(r.style){
    const like=button(actions,(r.voted?'♥ ':'♡ ')+r.votes,()=>respond(r.id,()=>connect('vote',!r.voted)),!!r.voted);
    like.setAttribute('aria-pressed',String(!!r.voted));
    like.setAttribute('aria-label',nickname+t(' 좋아요 ',' likes ')+r.votes);
   }else node(actions,'small',t('비공개','Private'));
   const more=button(incoming?c:actions,'⋯',()=>{
    open(nickname,[],null);
    const options=box($('#fields'),'member-options');
    if(relation==='remove'){
     button(options,t('친구 해제','Unfriend'),()=>confirmAction(t('친구 해제','Unfriend'),t(nickname+'님과의 친구 관계를 양쪽 목록에서 해제할까요?', 'Remove '+nickname+' from both friend lists?'),()=>friend('remove')));
    }else{
     const label={request:t('친구 신청','Add friend'),withdraw:t('신청 취소','Withdraw'),accept:t('친구 수락','Accept request')};
     button(options,label[relation],()=>friend(relation),!r.sent);
     if(relation==='accept')button(options,t('신청 거절','Decline request'),()=>friend('decline'));
    }
    button(options,t('신고','Report'),()=>reportMember(r.id,nickname,r.style));
    button(options,t('차단','Block'),()=>open(t('회원 차단','Block member'),[[null,t(nickname+'님을 차단할까요? 서로의 코디가 숨겨져요. 친구 관계와 신청, 서로에게 보낸 좋아요와 투표는 삭제되고 차단을 풀어도 복원되지 않아요.','Block '+nickname+'? This hides your outfits from each other and permanently removes your friendship, requests, likes and votes between you.')]],()=>connect('block',true),t('차단','Block')));
   });
   more.setAttribute('aria-label',nickname+t(' 더보기',' · More'));
  }
 }
 if(!d.rows.length&&weekly&&!d.entered){
  const draft=box(main,'contest-draft');
  art(draft,member.value,{mini:false});
  const info=box(draft);
  node(info,'b',t('내 코디 미리보기','Your outfit preview'));
  node(info,'small',t('테마에 맞게 꾸미고 첫 출품에 도전해 보세요.','Style the first entry for this theme.'));
  const actions=box(info,'cover-actions');
  button(actions,t('내 화보 만들기','My covers'),()=>import('./solo-studio.mjs').then(({openAlbum})=>openAlbum()),true);
  link(actions,t('꾸미기','Dress up'),'#avatar');
 }else if(!d.rows.length&&state.group!=='all')node(main,'p',({received:t('받은 신청이 없어요.','No incoming requests.'),sent:t('보낸 신청이 없어요.','No outgoing requests.'),friends:t('코디에서 친구를 찾아보세요.','Find friends in Looks.')})[state.group]);
 else if(!d.rows.length)node(main,'p',weekly||seasonal?t('아직 출품된 코디가 없어요.','No entries yet.'):t('표시할 코디가 없어요.','No outfits yet.'));
 pager(box(main),cards,d,page=>change({page}));
 if(d.blocked?.length){
  const blocked=section(t('차단 관리 · ','Blocked · ')+d.blocked.length,true);
  for(const {other,nick} of d.blocked){
   const name=nick||playerName(other);
   button(blocked,t('차단 해제 · ','Unblock · ')+name,()=>open(t('차단 해제','Unblock'),
    [[null,t(name+'님의 차단을 해제할까요? 이전 친구 관계와 신청, 좋아요와 투표는 복원되지 않아요.','Unblock '+name+'? Friendships, requests, likes and votes will not be restored.')]],
    ()=>act('connect',{kind:'block',other,on:false},t('해제했어요','Unblocked'),'connect'),t('차단 해제','Unblock')));
  }
 }
}
const supportKinds=[
 ['problem',t('게임 오류','Game issue')],['account',t('계정·기록','Account or progress')],
 ['privacy',t('개인정보','Privacy')],['abuse',t('이용자 보호','Player safety')],['appeal',t('이의 신청','Appeal')]
];
const safetyNote=t('비밀번호, 복구 코드, 실명·연락처를 적지 마세요.','Do not include passwords, recovery codes, real names or contact details.');
function noteField(key){
 return [key,t('내용 · 3~500자','Message · 3–500 characters'),'note'];
}
function checkNote(v,field){
 if(v[field].trim().length<3||/[0-9a-f]{36}/i.test(v[field]))throw Object.assign(
  Error(t('3자 이상 적고 복구 코드는 빼 주세요.','Use 3+ characters and remove recovery codes.')),{field});
}
function caseList(list,items,admin=false){
 for(const r of items){
  const state=r.closed?t('답변 완료','Answered'):t('접수','Received');
  const title=supportKinds.find(([key])=>key===r.category)?.[1]||'';
  const ticket=section(state+' · '+title,true,list);
  node(ticket.firstElementChild,'small',r.ref);
  ticket.classList.add('support-case');
  node(ticket,'small',(admin?r.name+' · ':'')+time(r.opened));
  node(ticket,'p',r.question);
  if(r.closed){
   node(ticket,'b',t('답변 · ','Reply · ')+time(r.closed));
   node(ticket,'p',r.answer);
  }else if(admin){
   button(ticket,t('답변 작성','Reply'),()=>open(r.ref,[[null,r.question],noteField('answer'),[null,safetyNote]],async v=>{
    checkNote(v,'answer');
    await act('answer',{...v,target:r.ref,reason:'문의 답변',request:crypto.randomUUID()},t('답변을 등록했습니다.','Reply saved.'));
   },t('답변 등록','Send reply')));
  }
 }
}
async function supportPage(){
 const area=section(t('비공개 문의','Private support'));
 area.classList.add('support-panel');
 const heading=box(area,'account-name');heading.append(area.firstElementChild);
 link(heading,t('‹ 계정','‹ Account'),'#hub?tab=account');
 node(area,'p',t('나와 운영자만 볼 수 있어요. 답변은 아래에서 확인하세요. 추가 문의 시 접수번호를 적어 주세요.','Visible only to you and the operator. Check replies below. Include your case number for follow-up.')).setAttribute('role','status');
 const actions=box(area,'actions');
 button(actions,t('문의하기','New request'),()=>{
  const request=crypto.randomUUID();
  open(t('비공개 문의','Private support'),[['category',t('분류','Topic'),supportKinds],[null,safetyNote],noteField('question'),
   [null,t('24시간에 최대 5건 · 답변 후 90일간 보관','Up to 5 requests per 24 hours · Kept for 90 days after reply')]],async v=>{
    checkNote(v,'question');
    const {ref}=await api('club',{...v,action:'support',request});
    if(!area.isConnected)return;
    await load(true);
    const copy=$('.support-panel p');
    if(copy)copy.textContent=t('접수 완료 · ','Received · ')+ref+t(' · 답변은 문의 내역에서 확인하세요.',' · Check My requests for the reply.');
   },t('접수하기','Submit'));
 },true);
 button(actions,t('새로고침','Refresh'),()=>load(true));
 records(section(t('문의 내역','My requests')),'support',caseList);
 const policy=section(t('약관과 개인정보','Terms and privacy'));
 const content=box(policy);
 const {memberPolicy}=await import('./member-policy.mjs');
 if(content.isConnected)memberPolicy(content,en);
}
function account(){
 if(view()==='support')return supportPage();
 const profile=node(root,'section','','account-panel');
 const head=box(profile,'account-name');
 node(head,'h1',t('내 계정','Account'));
 link(head,t('비공개 문의','Private support'),'#hub?tab=account&view=support');
 node(profile,'h2',en&&!data.nick?data.display.replace(/^모델 /,'Model '):data.display);
 node(profile,'small',t('가입일 ','Joined ')+time(data.joined)+' · '+(member.admin?t('운영자','Admin'):data.testing?t('시험 계정','Test account'):t('일반 회원','Member')));
 const password=['password',t('현재 비밀번호','Current password'),'password'];
 const nick=t('닉네임 변경','Change nickname'),change=t('비밀번호 변경','Change password');
 const actions=box(profile,'account-grid');
 button(actions,nick,()=>open(nick,[['nick',t('공개 닉네임 · 최대 12자','Public name · up to 12 characters'),'text',data.nick||'']],v=>act('nick',v)));
 button(actions,change,()=>open(change,[password,['next',t('새 비밀번호','New password'),'password'],['repeat',t('새 비밀번호 확인','Confirm password'),'password'],[null,t('다른 기기에서 로그아웃되고 이전 복구 코드가 무효화됩니다.','Other sessions will end and your old recovery code will expire.')]],v=>{
  if(v.next!==v.repeat)throw Object.assign(Error(t('새 비밀번호가 일치하지 않아요.','Passwords do not match.')),{field:'repeat'});
  return act('password',v,t('비밀번호를 바꿨어요','Password changed'));
 },change));
 button(actions,data.recovery?t('복구 코드 다시 발급','Replace recovery code'):t('복구 코드 발급','Get recovery code'),()=>open(t('일회용 복구 코드','One-time recovery code'),[password,[null,t('아이디와 함께 안전하게 보관하세요. 재발급하면 이전 코드는 만료됩니다.','Store it safely with your ID. A new code replaces the old one.')]],async v=>{
  const result=await api('club',{action:'recovery',...v});await load(true);return result;
 }));
 button(actions,t('기기 이전','Transfer'),()=>open(t('기기 변경과 진행 기록','Switching devices'),[
  [null,t('완주 기록·포인트·의상은 계정에 저장됩니다. 진행 중인 판은 이 기기에 남습니다.','Cleared stages, points and outfits follow your account. Unfinished boards stay on this device.')],
  [null,t('원래 기기에서 기록을 올린 뒤 새 기기에서 두 기록을 비교하세요. 미지급 보상을 먼저 확인하세요.','Upload from your old device, then compare on your new device. Check for pending rewards first.')]],
  ()=>{location.replace('#read?transfer=1');},t('기록 비교','Compare saves')));
 if(!data.recovery)node(profile,'small',t('비밀번호 분실에 대비해 복구 코드를 미리 보관하세요.','Keep a recovery code in case you forget your password.'));
 const log=section(t('최근 로그인','Recent logins'),true);
 records(log,'logins',(list,items)=>{
  for(const l of items){
   const device=en?l.device.replace('기타','Other').replace('브라우저','Browser').replace('기존 로그인','Previous session'):l.device;
   const r=row(list,device+(l.current?t(' · 현재 기기',' · This device'):''),time(l.at)+(l.expires?t(' · 활성',' · Active'):t(' · 종료',' · Ended')));
   if(l.expires&&!l.current)button(r,t('종료','Sign out'),()=>act('revoke',{target:l.id}));
  }
 });
 button(log,t('다른 기기 모두 로그아웃','Sign out other devices'),()=>act('others'));
 const tickets=section(t('내 신고 내역','My reports'),true);
 records(tickets,'tickets',(list,items)=>{
  for(const r of items)row(list,'#'+r.id+' · '+(r.resolved?t('처리 완료','Resolved'):t('접수','Received')),time(r.closed||r.at));
 });
 const signout=async action=>{
  await api('club',typeof action==='object'?action:{action});
  member.signOut();
  return leavingPage;
 };
 const bottom=box(root,'account-grid');
 const logout=t('전체 로그아웃','Sign out everywhere');
 button(bottom,logout,()=>confirmAction(logout,t('현재 기기도 로그아웃됩니다.','This includes the current device.'),()=>signout('logoutall')));
 if(!member.admin)button(bottom,t('회원 탈퇴 예약','Schedule deletion'),()=>open(t('회원 탈퇴','Delete account'),[password,[null,t('코디와 출품은 삭제되고 순위는 숨겨집니다. 7일 안에 로그인하여 취소를 확인해야 계정이 유지됩니다. 기기 및 기존 DB 백업은 남을 수 있어요.','Outfits and entries are unpublished and ranks hidden. Sign in and confirm cancellation within 7 days to keep your account. Ranks remain hidden. Existing backups may remain.')]],async v=>{await signout({...v,action:'leave'});setRanks(false);return leavingPage;}));
}
async function manage(token){
 if(!member.admin)return;
 const noStaff=params().get('staff')==='0';
 const d=await api('manage?staff='+(noStaff?'0':'1'));
 if(page()!=='manage'||token!==sequence)return;
 const people=new Map(d.members.map(m=>[m.owner,m]));
 const who=id=>people.get(id)?.name||id;
 const dash=section('운영 대시보드');
 const stats=box(dash,'grid');
 for(const [label,value] of [['가입 회원',d.totals.members],['활성 세션',d.totals.sessions],['미처리 신고',d.totals.reports],['잔액 불일치',d.failures.length]]){
  const t=box(stats,'tile');node(t,'small',label);node(t,'h2',String(value));
 }
 link(dash,'DB 백업과 거래 내역','/admin');
 const team=section('회원 관리');

 const items=d.items.map(i=>[i.id,i.name+' · '+i.id]);
 const reason=['reason','작업 사유 · 필수','text'];
 function command(parent,label,action,fields=[],target,extra={}){
  const verify=member.production&&['points','give','take','bar','allow','mail','offer','endoffer','event','end'].includes(action)?
   [['password','운영자 비밀번호 재확인','password']]:[];
  button(parent,label,()=>open(label,[[null,target?'대상 · '+who(target):'운영자 작업 기록에 저장됩니다.'],...fields,reason,...verify],async values=>{
   if(action==='offer')values.enabled=values.enabled==='yes';
   const result=await api('club',{action,target,rev:people.get(target)?.rev,request:crypto.randomUUID(),...extra,...values});
   await load(true);notice('처리했어요');return result;
  },'실행'));
 }
 function draw(list,members){
  people.clear();
  for(const m of members){
   people.set(m.owner,m);
   const card=section(m.name+(m.test?' · 시험':'')+(m.blocked?' · 제한':'')+' / '+m.points+' P',true,list);
   node(card,'p',(m.nick||'닉네임 미설정')+' · 의상 '+m.owned.length+'개 · 최근 로그인 '+(m.last?time(m.last):'이전 기록 없음'));
   if(m.leaveAt)node(card,'p','탈퇴 예정 '+time(m.leaveAt));
   const inventory=section('보유 의상',true,card);
   node(inventory,'p',m.owned.map(s=>itemById(s)?.name||s).join(' · '));
   const buttons=box(card,'actions');
   command(buttons,'포인트 조정','points',[['amount','지급은 양수, 회수는 음수 · 최대 10,000 P','number']],m.owner);
   command(buttons,'의상 지급','give',[['sku',t('의상','Outfits'),items]],m.owner);
   if(m.gifts.length)command(buttons,'의상 회수','take',[['sku','운영자가 지급한 미착용 의상',items.filter(([id])=>m.gifts.includes(id))]],m.owner);
   command(buttons,'선물 발송','mail',mailFields,m.owner);
   if(!m.admin)command(buttons,m.blocked?'이용 제한 해제':'이용 제한',m.blocked?'allow':'bar',[],m.owner);
   if(m.test&&!member.production){
    command(buttons,'일반 상점 의상 전체 지급','allitems',[],m.owner);
    command(buttons,'7일 출석 시험','attendance',[[null,'출석 0~1일인 시험 계정에 오늘까지 7일의 출석과 보너스를 반영합니다.']],m.owner);
    command(buttons,'스테이지 이동','unlock',[['amount','스테이지 번호 · 1~'+d.max,'number']],m.owner);
    command(buttons,'시험 진행 초기화','reset',[[null,'이 시험 계정의 기록·보상·친구와 저장 코디를 초기화하고 세션을 종료합니다.']],m.owner);
   }
  }
 }
 const mailFields=[['message','선물 메시지','text'],['amount','별 1~10개','number',1]];
 records(team,'members',draw,{search:true,initial:{rows:d.members,index:0,total:Math.max(1,Math.ceil(d.totals.members/5))}});
 if(!member.production)command(team,'시험 계정 생성','tester',[[null,'임시 비밀번호를 한 번 표시합니다. 대회와 순위에는 참가할 수 없습니다.']]);
 const offers=section('상점 · 이벤트',true);
 command(offers,'가격·판매 설정','offer',[['sku','상품',items],['amount','특가 P · 정가 이하','number'],['days','기간 · 1~90일','number',7],['enabled','판매',[['yes','판매'],['no','중지']]]]);
 for(const o of d.offers)command(row(offers,itemById(o.sku)?.name,o.enabled?o.price+' P':'판매 중지'),'설정 해제','endoffer',[],null,{sku:o.sku});
 command(offers,'기간 한정 미션','event',[['message','미션명 · 등록 이후 퍼즐 1판 완주','text'],['amount','보상 · 1~1000 P','number',30],['days','기간 · 1~90일','number',7]]);
 for(const f of d.events.filter(e=>e.ends>Date.now()))command(row(offers,f.label,f.points+' P · '+time(f.ends)),'마감','end',[],f.id);
 command(offers,'전체 회원 선물','mail',mailFields,'all');
 const inbox=section('비공개 문의 · '+d.totals.inbox,true);
 records(inbox,'inbox',(list,items)=>caseList(list,items,true));
 records(section('답변 완료 내역',true),'answered',(list,items)=>caseList(list,items,true));
 const reports=section('신고 처리 · '+d.totals.reports,true);
 records(reports,'reports',(list,items)=>{
  for(const r of items)command(row(list,'#'+r.id+' · '+r.name,(r.nick?'접수 닉네임 '+r.nick+' · ':'')+r.category+' · '+time(r.at)),'처리 완료','resolve',[],String(r.id));
 });
 const history=section('처리한 신고',true);
 records(history,'resolved',(list,items)=>{
  for(const r of items)row(list,'#'+r.id+' · '+r.name,(r.nick?'접수 닉네임 '+r.nick+' · ':'')+r.category+' · '+time(r.closed||r.at));
 });
 const filters=section('플레이·경제 분석');
 node(filters,'small',noStaff?'시험 계정과 운영자 제외':'시험 계정 제외 · 운영자 포함');
 link(filters,noStaff?'운영자 포함하기':'운영자 제외하기','#hub?tab=manage'+(noStaff?'':'&staff=0'));
 const economy=section('시즌 속도와 최근 7일 포인트',true);
 node(economy,'p','시즌 참여 '+d.pace.users+'명 · 최종 단계 도달 '+d.pace.completed+'명');
 if(d.pace.since)node(economy,'small',time(d.pace.since)+' 관측 시작 · 50차 이후 기록');
 if(d.pace.hours!=null)node(economy,'p','최종 단계까지 평균 '+d.pace.hours+'시간 · 첫 관측부터 경과 시간');
 for(const m of d.modes)row(economy,({daily:'오늘의 퍼즐',boss:'주간 보스',season:'계절 스테이지',endless:'무한'})[m.mode],m.users+'명 · '+m.plays+'판');
 node(economy,'p','7일 적립 '+num(d.economy.income||0)+' P · 사용 '+num(d.economy.spend||0)+' P');
 node(economy,'small','가입·운영 조정 포함 · 별 토큰 제외');
 node(economy,'p','이 중 보상함 지급 '+num(d.economy.claims||0)+'건 · '+num(d.economy.missionPoints||0)+' P');
 const stages=section('첫 클리어와 확인된 실패',true);
 node(stages,'p','스테이지별 첫 클리어와 확인된 실패를 집계합니다. 반복 보상 요청은 제외합니다.');
 const chapters=journeyCatalog.chapters;
 const flow=section('첫 도전과 재도전',true);
 node(flow,'p','34차 이후 관측된 도전별 기록입니다. 성공 수 / 시작 수로 표시하며, 진행 중이거나 결과가 도착하지 않은 판도 분모에 포함합니다.');
 node(flow,'p','시작 후 24시간 이상 결과가 없는 판은 미완료로 표시합니다. 실패 후 한 수를 바꿔 성공하면 같은 도전으로 집계합니다.');
 node(flow,'p','의상 미리보기 '+d.play.style.previews+'명 · 착용 변경 '+d.play.style.wears+'명');
 const pick=select(flow,chapters.map((c,i)=>[i,c.name]),'플레이 지역');
 const attempts=box(flow);
 pick.onchange=()=>{
  attempts.replaceChildren();
  for(const level of chapters[pick.value].levelIds.map(stageNumber)){
   const a=d.play.runs.find(r=>r.level===level);
   if(!a)continue;
   const line=row(attempts,'스테이지 '+level,'첫 도전 '+a.firstWins+'/'+a.firsts+' · 재도전 '+a.retryWins+'/'+a.retries+' · 미완료 '+a.idle);
   node(line.firstChild,'small','완료 '+a.completed+'판 중 '+a.wins+'승'+(a.completed?' · 승률 '+Math.round(100*a.wins/a.completed)+'%':'')+' · 시작 '+a.starts+'판 · '+time(a.since)+'부터');
   if(a.early+a.late)node(line,'small','1단계 실패 '+a.early+' · 2단계 실패 '+a.late);
  }
  if(!attempts.childElementCount)node(attempts,'p',t('기록이 없어요.','No records yet.'));
 };
 pick.onchange();
 const region=select(stages,chapters.map((c,i)=>[i,c.name]),'지역');
 const counts=box(stages);
 region.onchange=()=>{
  counts.replaceChildren();
  const levels=new Set(chapters[region.value].levelIds.map(stageNumber));
  for(const r of d.stages.filter(r=>levels.has(r.level)).sort((a,b)=>a.level-b.level))
   row(counts,'스테이지 '+r.level,'첫 완주 '+r.wins+'건 · 실패 '+(r.attempts-r.wins)+'건');
  if(!counts.childElementCount)node(counts,'p',t('기록이 없어요.','No records yet.'));
 };
 region.onchange();
 const logs=section('회원별 거래 검색',true);
 records(logs,'transactions',(list,rows)=>{
  for(const h of rows)transaction(list,h,h.name+' · ');
 },{search:true,period:true});
 const audit=section('운영자 작업 기록',true);
 records(audit,'audit',(list,rows)=>{
 for(const a of rows){
  let note=a.reason;
  try{
   const {reason,sku,amount,days,message}=JSON.parse(note);
   if(reason)note=[reason,sku,amount,days&&days+'일',message].filter(x=>x!=null).join(' · ');
  }catch{}
  row(list,(a.actorName||a.actor)+' · '+(labels[a.action]||a.action)+' · '+(a.targetName||a.target||'전체'),time(a.at)+' · '+note);
 }
 },{search:true,period:true});
}
// One in-memory snapshot per document. Never persist it or reuse it across
// wallet revisions, calendar boundaries or a write with a missing response.
let pendingSummary,summaryKey,summaryAt=0,validUntil=0;
const snapshotKey=()=>[member.owner,member.testEpoch,member.rev,period().day].join('/');
function invalidateSummary(){
 validUntil=0;
 pendingSummary=null;
}
function summary(reuse=false){
 const key=snapshotKey();
 if(pendingSummary?.key===key)return pendingSummary.promise;
 if(reuse&&navigator.onLine&&key===summaryKey&&performance.now()<validUntil)return Promise.resolve(true);
 validUntil=0;
 const ticket=pendingSummary={key};
 ticket.promise=readSummary(ticket).finally(()=>{
  if(ticket===pendingSummary)pendingSummary=null;
 });
 return ticket.promise;
}
async function readSummary(ticket){
 const info=await api('club');
 if(ticket!==pendingSummary)return summary(true);
 const received=performance.now();
 if(info.owner!==member.owner){location.replace('/');return;}
 if(info.rev>member.rev){
  const {member:fresh}=await api('profile');
  if(ticket!==pendingSummary)return summary(true);
  if(fresh?.owner!==member.owner||fresh.testEpoch!==member.testEpoch){location.replace('/');return;}
  if(fresh.rev>member.rev){
   Object.assign(member,fresh);
   try{localStorage.setItem('teum-avatar-v1',JSON.stringify(member.value));}catch{}
   window.dispatchEvent(new CustomEvent('teum-avatar-changed',{detail:{club:true}}));
  }
 }
 // The wallet can advance while either GET is in flight. Never let an
 // older response overwrite it, or have a request wait for its own promise.
 if(ticket.key!==snapshotKey()&&info.rev!==member.rev)return summary();
 if(info.rev!==member.rev){location.replace('/');return;}
 summaryAt=received;
 summaryKey=snapshotKey();
 const beforeReset=info.missions.filter(m=>m.ends>info.serverTime).map(m=>m.ends-info.serverTime);
 validUntil=received+Math.min(5000,...beforeReset);
 data=info;member.ranksHidden=info.ranksHidden;
 if(info.ranksHidden)setRanks(false);
 member.pricing=info.pricing;member.summary=info.summary;
 member.tokenSummary={rev:info.rev,stars:info.stars,frame:info.frame,week:info.week};
 member.replayWeek=info.replayWeek;
 member.nick=info.nick;member.title=info.title;
 document.body.classList.toggle('moon-frame',info.frame);
 const tokens=document.getElementById('rp-stars');
 tokens.textContent=num(info.stars);
 tokens.setAttribute('aria-label',t('별 토큰 ','Star tokens ')+num(info.stars)+t(' · 사용처와 내역',' · Uses and history'));
 document.getElementById('rp-level').title=info.display+' · '+num(info.summary.xp)+' XP';
 const count=info.missions.filter(eligible).length;
 for(const badge of document.querySelectorAll('[data-ready]')){
  badge.hidden=!count;badge.textContent=count||'';
 }
 document.getElementById('rp-gift').setAttribute('aria-label',t('보상함 · '+count+'개','Rewards · '+count));
 window.dispatchEvent(new Event('runway-profile'));
 return true;
}
// Only the existing collection action credits the wallet. Keep the exact
// point-only batch shown to the player, excluding token mail and future goals.
export async function readyMissions(){
 if(!navigator.onLine||!await summary(true)||summaryKey!==snapshotKey()||validUntil<=performance.now())return null;
 const batch=data.missions.filter(q=>!q.mail&&eligible(q));
 const key=summaryKey;
 return {count:batch.length,points:batch.reduce((sum,q)=>sum+q.amount,0),
  claim:()=>batch.length&&key===snapshotKey()?collect(batch,true):null};
}
export async function readyPoints(){
 return (await readyMissions())?.points??null;
}
// A gift can arrive without changing the wallet revision. Refresh the open
// reward panel from the same response as the badge, retaining its navigation.
export async function refresh(){
 const token=sequence;
 const before=data;
 if(!await summary()||token!==sequence||page()!=='rewards'||collecting||!$('.reward-top'))return;
 if(before?.rev===data.rev&&JSON.stringify(before.missions)===JSON.stringify(data.missions))return;
 const old=scrollY,open=!!$('.mission-panel details[open]');
 const anchor=$('.mission-rows .row:not([hidden])')?.dataset.mission;
 const focus=root.contains(document.activeElement)?document.activeElement:null;
 const ref=focus?.closest('[data-mission]')?.dataset.mission;
 const arrow=focus?.matches(':first-child')?'first':'last';
 clearTimeout(rewardTimer);
 root.replaceChildren();
 rewards(ref||anchor);
 const fold=$('.mission-panel details');
 if(fold&&open)fold.open=true;
 if(focus){
  const choices=[...root.querySelectorAll('a,button:enabled,summary')].filter(el=>!el.closest('[hidden]'));
  let target;
  if(ref)target=choices.find(el=>el.closest('[data-mission]')?.dataset.mission===ref);
  else if(focus.href)target=choices.find(el=>el.href===focus.href);
  else if(focus.closest('.mission-pager'))target=$('.mission-pager button:'+arrow+'-child:enabled')||$('.mission-pager button:enabled');
  else if(focus.matches('summary'))target=$('summary');
  else target=choices.find(el=>el.className===focus.className&&el.textContent===focus.textContent);
  (target||$('.mission-heading a')||$('.reward-grid a'))?.focus({preventScroll:true});
 }
 scrollTo(0,old);
}
let previousTab;
export async function load(keep=false){
 clearTimeout(rewardTimer);
 resizeMissions=null;
 const token=++sequence,tab=page();
 const reuse=!keep&&previousTab===tab&&['social','history'].includes(tab);
 previousTab=tab;
 if(!keep)dialog.close();
 const old=scrollY;
 clearArt(root);
 if(!tab){
  if(['home','avatar','read','play','journey'].includes(document.body.dataset.view))await summary(!keep);
  return;
 }
 node(root,'p',t('회원 기록을 불러오는 중…','Loading…'));
 try{
  // Start independent queries together. Only the active route may render them.
  const gallery=tab==='social'&&!member.testing?socialQuery():null;
  const path=gallery?'community?'+new URLSearchParams({...gallery.state,section:gallery.mode,size:gallery.size}):
   tab==='history'?'records?'+new URLSearchParams({kind:historyKind(),page:0,q:'',days:0}):null;
  const [ok,initial]=await Promise.all([summary(reuse),path&&api(path)]);
  if(token!==sequence||!ok)return;
  root.replaceChildren();
  const title={rewards:t('보상함','Rewards'),social:t('광장','Plaza'),account:t('내 계정','Account'),history:t('내역','History'),manage:t('운영실','Admin')}[tab];
  if(title){
   document.title=title+t(' · 런웨이팝',' · Runway Pop');
   const live=document.getElementById('view-announcement');
   if(live)live.textContent=title+t(' 화면',' screen');
  }
  const pages={rewards:()=>rewards(),social:()=>social(token,gallery||socialQuery(),initial),account,history:()=>historyPage(initial)};
  if(member.admin)pages.manage=()=>manage(token);
  await (Object.hasOwn(pages,tab)?pages[tab]:rewards)();
  if(token===sequence)scrollTo(0,keep?old:0);
 }catch(e){
  if(token!==sequence)return;
  readFailed(root,e,()=>load(true));
 }
}
