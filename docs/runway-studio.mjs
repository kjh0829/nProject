import {language} from './locale.mjs';
import {guardDialog} from './dialog-back.mjs';
import {readAvatar,earnStamp} from './avatar-store.mjs';
import {modelOf,dressCode,runwayLooks} from './runway-core.mjs';
import {openMix} from './mix-room.mjs';
import {palette} from './atelier-color.mjs';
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
  setTimeout(()=>{refreshDay();scheduleDay();},86400000-Date.now()%86400000+100);
 }
 scheduleDay();
 daily.onclick=()=>{
  if(challenge.open)return;
  showChallenge();challenge.showModal();
  if(globalThis.runway)guardDialog(challenge,()=>$('rack-studio')?.open?$('rack-daily'):daily.offsetWidth?daily:$('rack-studio-open'));
 };
 window.addEventListener('hashchange',()=>challenge.close());
 window.addEventListener('teum-game-restored',()=>challenge.close());
 window.addEventListener('teum-avatar-art-ready',e=>{
  if(!e.detail?.target&&challenge.open)showChallenge();
 });
 challenge.addEventListener('close',()=>releaseAvatar(challenge));
}
export function updateStudio(v,enabled){
 for(const b of switches){
  b.setAttribute('aria-pressed',String(b.dataset.body===modelOf(v)));
  b.disabled=!enabled;
 }
 updateDay(v);
 daily.disabled=!enabled;
}
// Refresh the badge and an open challenge when the UTC day changes.
let lastDay;
function refreshDay(){
 const value=readAvatar().value;
 if(dressCode(value).day===lastDay)return;
 updateDay(value);
 if(challenge.open&&!$('mix-room').open)showChallenge();
}
function updateDay(v){
 const code=dressCode(v);
 lastDay=code.day;
 daily.textContent=code.complete?'✓ '+title:title;
}
const colors=t(['잉크','코코아','밀크티','진주','벚꽃','체리','라일락','자정','하늘','민트','세이지','꿀'],
 ['Ink','Cocoa','Milk tea','Pearl','Cherry blossom','Cherry','Lilac','Midnight','Sky','Mint','Sage','Honey']);
const slots=t({hair:'머리',top:'상의',bottom:'하의',shoes:'신발',tips:'끝 색',eyes:'눈'}, {hair:'Hair',top:'Top',bottom:'Bottom',shoes:'Shoes',tips:'Tips',eyes:'Eyes'});
function showChallenge(message=''){
 const v=readAvatar().value,code=dressCode(v);
 releaseAvatar(challenge);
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
 foot.append(el('span',t('코디 스탬프 ','Stamps ')+(v.stamps?.total||0)),stamp);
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
