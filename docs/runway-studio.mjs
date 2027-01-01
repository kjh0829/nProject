import {language} from './locale.mjs';
import {guardDialog} from './dialog-back.mjs';
import {readAvatar,earnStamp} from './avatar-store.mjs';
import {modelOf,dressCode,runwayLooks} from './runway-core.mjs';
import {openMix} from './mix-room.mjs';
import {palette} from './atelier-color.mjs';
import {scenery} from './landscape.mjs';
import {memberNow} from './week-core.mjs';
import {openStylePicks} from './style-picks.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
const t=(ko,en)=>language==='en'?en:ko;
const $=id=>document.getElementById(id);
function el(tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;
 if(tag==='button')node.type='button';
 return node;
}
const label=body=>body==='male'?t('남성','Man'):t('여성','Woman');
const title=t('오늘의 코디','Daily look');
const switches=[];
const daily=el('button',title,'runway-day');
daily.disabled=true;
// Wait for the actual wardrobe preview, even on a slow first load or a
// background tab. Consume the link once so a closed sheet stays closed.
let openLinkedDay=false;
function routeDay(){
 openLinkedDay=!!window.runway&&location.hash==='#avatar?daily=1';
 if(openLinkedDay)requestAnimationFrame(tryLinkedDay);
}
function tryLinkedDay(){
 if(openLinkedDay&&!daily.disabled&&location.hash==='#avatar?daily=1')daily.click();
}
daily.id='runway-day';daily.setAttribute('aria-haspopup','dialog');
const challenge=el('dialog','','action-sheet mix-room runway-day-sheet');
challenge.id='dress-code';challenge.setAttribute('aria-labelledby','dress-name');
document.body.append(challenge);
export function mountStudio(change){
 function picker(){
  const row=el('div','','model-picker');
  for(const body of ['female','male']){
   const b=el('button',label(body));b.dataset.body=body;switches.push(b);
   b.onclick=()=>{if(b.getAttribute('aria-pressed')!=='true')change(body);};
   row.append(b);
  }
  return row;
 }
 $('avatar-title').parentNode.after(picker(),daily);
 const panel=document.querySelector('.avatar-base-look');
 panel.querySelector('summary').after(picker(),el('p',t('헤어와 의상, 저장 코디 6벌은 캐릭터별로 관리해요. 모자·소품과 포인트는 함께 써요.','Each model has its own hairstyles, clothes and six saved looks. Hats, accessories and points are shared.')));
 const link=el('button',title,'runway-day-inline');
 link.onclick=()=>{$('fitting-sheet').close();daily.click();};
 panel.querySelector('#fabric-tools').before(link);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});
 function scheduleDay(){
  setTimeout(()=>{refreshDay();scheduleDay();},86400000-memberNow()%86400000+100);
 }
 scheduleDay();
 window.addEventListener('teum-local-day',refreshDay);
 daily.onclick=()=>{
  openLinkedDay=false;
  if(challenge.open)return;
  showChallenge();challenge.showModal();
  if(globalThis.runway)guardDialog(challenge,()=>$('rack-studio')?.open?$('rack-daily'):daily.offsetWidth?daily:$('rack-studio-open'));
 };
 window.addEventListener('hashchange',()=>{challenge.close();routeDay();});
 routeDay();
 window.addEventListener('teum-game-restored',()=>challenge.close());
 window.addEventListener('teum-avatar-art-ready',e=>{
  if(!e.detail?.target&&challenge.open)showChallenge();
 });
 challenge.addEventListener('close',()=>{weeklyRequest?.abort();releaseAvatar(challenge);});
}
export function updateStudio(v,enabled){
 for(const b of switches){
  b.setAttribute('aria-pressed',String(b.dataset.body===modelOf(v)));
  b.disabled=!enabled;
 }
 updateDay(v);
 daily.disabled=!enabled;
 if(enabled&&openLinkedDay)requestAnimationFrame(tryLinkedDay);
 // A direct link may open while the eighth check-in is still in flight.
 if(challenge.open&&!challenge.classList.contains('day-choice')&&hasChoice(v))showChallenge();
}
// Refresh the badge and an open challenge when the UTC day changes.
let lastDay;
function refreshDay(){
 const value=readAvatar().value;
 if(dressCode(value,memberNow()).day===lastDay)return;
 updateDay(value);
 if(challenge.open&&!$('mix-room').open)showChallenge();
}
function updateDay(v){
 const code=dressCode(v,memberNow());
 lastDay=code.day;
 daily.textContent=code.complete?'✓ '+title:title;
}
const colors=t(['잉크','코코아','밀크티','진주','벚꽃','체리','라일락','자정','하늘','민트','세이지','꿀'],
 ['Ink','Cocoa','Milk tea','Pearl','Cherry blossom','Cherry','Lilac','Midnight','Sky','Mint','Sage','Honey']);
const slots=t({hair:'머리',top:'상의',bottom:'하의',shoes:'신발',tips:'끝 색',eyes:'눈'}, {hair:'Hair',top:'Top',bottom:'Bottom',shoes:'Shoes',tips:'Tips',eyes:'Eyes'});
const hasChoice=v=>window.runway&&v.routine?.total>=8;
let weeklyRequest;
async function sealHint(host){
 const owner=runway.owner;
 const abort=weeklyRequest=new AbortController();
 const timeout=setTimeout(()=>abort.abort(),5000);
 try{
  const r=await fetch('/api/covers',{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/json'},
   body:JSON.stringify({owner,action:'weekly'})});
  if(!r.ok)return;
  const {played,stamped,kind}=await r.json();
  if(!host.isConnected||owner!==runway.owner||abort.signal.aborted)return;
  const task={'fair-daily':t('오늘의 퍼즐','Daily puzzle'),'fair-boss':t('주간 보스','Weekly boss'),
   score:t('자유 플레이','Free play'),quest:t('시간별 퀘스트','Hourly quest')}[kind];
  host.textContent=played&&stamped?t('✓ 이번 주 도장 완료','✓ Weekly seal earned'):
   played?t('주간 도장까지 코디 한 번','One look to your weekly seal'):
   stamped?t('주간 도장까지 '+task+' 한 번','Weekly seal · '+task):t('주간 도장 · '+task+' + 코디','Seal · '+task+' + look');
 }catch{/* Offline or signed out: the local preview is still useful. */}
 finally{clearTimeout(timeout);}
}
// This handoff never issues a second stamp or changes a model-wide dye.
// Keep the two colors even for first-week players who later changed outfits.
function tryPalette(colors){
 const button=el('button',t('내 옷에 입혀 보기','Try my clothes'),'day-style-picks');
 button.setAttribute('aria-haspopup','dialog');
 button.onclick=()=>{
  const value=readAvatar().value;
  if(!dressCode(value,memberNow()).complete){showChallenge();return;}
  void openStylePicks({value,outfit:value.equipped,paint:colors()},button);
 };
 return button;
}
function choosePalette(v,code,model){
 const pairBox=el('div','','day-pairs');
 pairBox.setAttribute('role','group');pairBox.setAttribute('aria-label',t('배색 선택','Pick a palette'));
 const note=el('p','','day-preview-note');
 note.setAttribute('role','status');
 const line=el('div','','day-choice-title');
 const reset=el('button',t('되돌리기','Undo'),'day-revert');
 line.append(el('strong',t('오늘은 어떤 느낌으로?','Pick a mood')),reset);
 const summary=el('a',t('이번 주 내 목표 ›','My weekly goal ›'),'day-seal');
 summary.href='#play?style=1';
 const claim=el('button','','mix-primary');
 claim.id='claim-stamp';
 const required=code.rules.map(r=>slots[r.slot]).join(' · ');
 const footer=el('small',t('하루 한 번 +10 P · 오전 9시 갱신','+10 P once daily · 9 AM KST'));
 const choices=code.palettes.map((pair,i)=>{
  const btn=el('button','','day-pair');
  btn.dataset.color=i;
  const swatches=el('span','','day-swatches');
  for(const {index} of pair){
   const dot=el('i');dot.style.backgroundColor=palette[index];swatches.append(dot);
  }
  btn.append(swatches,el('span',pair.map(({index})=>colors[index]).join(' · ')));
  btn.onclick=()=>preview(i);
  pairBox.append(btn);return btn;
 });
 let selected,paint,busy=false,done=code.complete;
 const picks=tryPalette(()=>paint);
 const row=el('div','','day-finish');
 row.append(claim);
 function showFinish(){
  if(!done)return;
  if(!picks.parentNode)row.append(picks);
  picks.disabled=selected===null;
  claim.textContent=t('✓ 완료 · 10 P','✓ Done · 10 P');
 }
 function preview(i){
  if(busy)return;
  selected=i;
  paint=i===null?{}:Object.fromEntries(code.palettes[i].map(({slot,index})=>[slot,index]));
  choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  reset.disabled=i===null;
  claim.disabled=done||i===null;
  claim.textContent=done?t('✓ 오늘 완료','✓ Collected today'):t('이 배색으로 코디 완성','Finish with these colors');
  showFinish();
  note.textContent=i===null?t('원래 코디예요. 배색을 골라 보세요.','Original look. Pick a palette.'):
   required+t(' 미리보기 · 기존 염색 유지',' preview · Dyes kept');
  renderAvatar(model,{...v,dyes:{...v.dyes,...paint}},{outfit:v.equipped,pose:'runway',floor:true});
 }
 reset.onclick=()=>preview(null);
 claim.onclick=async()=>{
  if(busy||done||selected===null)return;
  busy=true;
  for(const b of [...choices,reset,claim])b.disabled=true;
  const receipt=await earnStamp({day:code.day,palette:selected,colors:paint});
  if(!claim.isConnected||!challenge.open)return;
  busy=false;
  done=receipt.ok||readAvatar().value.stamps?.last>=code.day;
  for(const b of [...choices,reset])b.disabled=false;
  claim.disabled=!!done;
  if(done){
   showFinish();
   note.textContent=t('스탬프 '+readAvatar().value.stamps.total+'개 · 기존 염색 유지',readAvatar().value.stamps.total+' stamps · Dyes kept');
   weeklyRequest?.abort();sealHint(summary);
  }else if(dressCode(readAvatar().value,memberNow()).day!==code.day)showChallenge();
  else note.textContent=t('연결을 확인하고 다시 시도해 주세요.','Check your connection and retry.');
 };
 challenge.append(line,pairBox,note,summary,row,footer);
 preview(done?v.stamps.palette??0:0);
 sealHint(summary);
}
function showChallenge(message=''){
 const v=readAvatar().value,code=dressCode(v,memberNow());
 weeklyRequest?.abort();
 releaseAvatar(challenge);
 challenge.classList.toggle('day-choice',!!hasChoice(v));
 const head=el('div','','mix-head'),name=el('h2',t(code.ko,code.en));
 name.id='dress-name';
 const close=el('button','×');close.setAttribute('aria-label',t('닫기','Close'));close.onclick=()=>challenge.close();
 head.append(name,close);
 const preview=el('div','','mix-stage'),model=el('div','','mix-model');
 preview.classList.add('catwalk');
 preview.classList.toggle('final-walk',code.complete);
 preview.style.setProperty('--key',palette[code.rules[0].index]);
 preview.style.setProperty('--fill',palette[code.rules[1].index]);
 if(message&&code.complete){
  const burst=el('div','✦     ✧     ✦','flash-stars');
  burst.setAttribute('aria-hidden','true');
  preview.append(burst);
 }
 if(hasChoice(v)){
  const scene=el('div','','day-scene');
  scene.setAttribute('aria-hidden','true');
  const region={cafe:'cocoa-hill',sea:'shell-bay',garden:'glass-garden',library:'starlight-station',
   picnic:'citrus-lane',concert:'aurora',parade:'prism-workshop'}[code.id];
  scene.innerHTML=scenery(region,'daily-look');
  preview.append(scene,model);
  challenge.append(head,preview);
  choosePalette(v,code,model);return;
 }
 preview.append(model,el('span',code.complete?'✦ ENCORE ✦':'RUNWAY  /  '+code.en.toUpperCase(),'marquee'));
 const note=el('p',message||(code.complete?t('오늘의 코디 완료 ✓','Daily look complete ✓'):t('두 색을 맞추면 코디 스탬프와 10 P를 받아요.','Match both colors on your look for a stamp and 10 P.')));
 note.setAttribute('role','status');
 challenge.append(head,preview,note);
 renderAvatar(model,v,{outfit:v.equipped,pose:'runway',floor:true});
 for(const {slot,index,met} of code.rules){
  const b=el('button','','dress-rule');
  const chip=el('i');chip.style.background=palette[index];
  const action=el('b',met?'✓':t('무료 염색 ›','Dye free ›'));
  b.append(chip,el('span',slots[slot]+' · '+colors[index]),action);
  b.onclick=()=>{
   openMix('dye',v.equipped,slot);
   $('mix-room').addEventListener('close',()=>{if(challenge.open)showChallenge();},{once:true});
  };
  challenge.append(b);
 }
 const foot=el('div','','mix-actions');
 const stamp=el('button',code.complete?t('오늘 완료 ✓','Collected ✓'):t('스탬프 받기','Get stamp'),'mix-primary');
 stamp.id='claim-stamp';stamp.disabled=!code.ready||code.complete;
 stamp.onclick=async()=>{
  stamp.disabled=true;
  const r=await earnStamp(code.day);
  if(challenge.open)showChallenge(r.ok?t('오늘의 코디 완성! +10 P','Look complete! +10 P'):t('저장 상태와 오늘의 테마를 확인해 주세요.','Check your save and today’s theme.'));
 };
 if(window.runway&&code.complete){
  stamp.textContent=t('✓ 스탬프 '+v.stamps.total+'개','✓ '+v.stamps.total+' stamps');
  foot.classList.add('day-finish');
  foot.append(stamp,tryPalette(()=>Object.fromEntries(code.rules.map(({slot,index})=>[slot,index]))));
 }else foot.append(el('span',t('코디 스탬프 ','Stamps ')+(v.stamps?.total||0)),stamp);
 const n=v.stamps?.total||0;
 challenge.append(el('small',n>=3?t('✓ 사진 내보내기에서 별밤 배경 사용 가능','✓ Night sky unlocked for photo export'):t('별밤 사진 배경까지 스탬프 '+(3-n)+'개',(3-n)+' more stamps for Night sky')));
 challenge.append(el('small',t('매일 오전 9시 갱신 (한국) · 구매 필요 없음','Daily at 9 AM KST · No purchase needed')),foot);
}

export function mountDuo(sheet){
 const host=$('duo-studio');
 releaseAvatar(host);
 const looks=runwayLooks(readAvatar().value);
 const toggle=el('button',t('두 명 함께 촬영','Duo photo'),'duo-toggle');
 toggle.id='duo-toggle';toggle.setAttribute('aria-pressed','false');
 const settings=el('div','','duo-settings');settings.hidden=true;
 const figures=el('div','','duo-figures'),pickers=el('div','','duo-pickers');
 const people=[];
 function draw(){
  releaseAvatar(figures);
  for(const picker of people){
   const v=looks[picker.selectedIndex],target=el('div');
   figures.append(target);
   renderAvatar(target,{...v,fair:{style:v.fabric}},{framing:'portrait',thumbnail:true,outfit:v.equipped});
  }
 }
 for(const side of [0,1]){
  const sel=el('select');
  sel.setAttribute('aria-label',side?t('오른쪽 인물','Right model'):t('왼쪽 인물','Left model'));
  for(const [i,v] of looks.entries()){
   const txt=label(v.body)+' · '+(v.slot?v.name:t('현재','Now'));
   sel.add(new Option(txt,String(i)));
  }
  sel.selectedIndex=side?looks.findIndex(v=>v.body!==looks[0].body):0;
  sel.onchange=draw;people.push(sel);pickers.append(sel);
 }
 settings.append(figures,pickers);
 host.append(toggle,settings);
 toggle.onclick=()=>{
  settings.hidden=!settings.hidden;
  toggle.setAttribute('aria-pressed',String(!settings.hidden));
  if(settings.hidden)releaseAvatar(figures);else draw();
 };
 const resume=e=>{if(!e.detail?.target&&!settings.hidden)draw();};
 window.addEventListener('teum-avatar-art-ready',resume);
 sheet.addEventListener('close',()=>{
  window.removeEventListener('teum-avatar-art-ready',resume);
  releaseAvatar(host);
 },{once:true});
 host.getPair=()=>settings.hidden?null:people.map(sel=>{
  const v=looks[sel.selectedIndex];return {...v,fair:{style:v.fabric}};
 });
}
