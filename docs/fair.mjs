import {language} from './locale.mjs';
import {readAvatar,claimVisit} from './avatar-store.mjs';
import {currentFair,targets} from './fair-core.mjs';
import {period,currentWeek,goals,memberNow} from './week-core.mjs';
import {itemById,starterOutfit,maleStarter} from './avatar-data.mjs';
export const t=(ko,en)=>language==='en'?en:ko;
const $=id=>document.getElementById(id);
const dialog=$('star-fair');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const defaults={symbols:false,gentle:false,buzz:false};
let prefs=defaults;
try{prefs={...defaults,...JSON.parse(localStorage.getItem('teum-motion-v1'))};}catch{}
function access(){
 document.body.classList.toggle('tile-symbols',!!prefs.symbols);
 document.body.classList.toggle('gentle',!!prefs.gentle);
}
access();
const options=$('star-options');
for(const [id,ko,en]of [['symbols','조각 구분 기호','Tile symbols'],['gentle','연출 줄이기','Reduce effects'],['buzz','진동 (지원 기기)','Vibration (if available)']]){
 const label=document.createElement('label'),input=document.createElement('input');
 input.type='checkbox';input.checked=!!prefs[id];
 input.onchange=()=>{
  prefs[id]=input.checked;
  access();
  if(input.checked&&id==='buzz')navigator.vibrate?.(24);
  try{localStorage.setItem('teum-motion-v1',JSON.stringify(prefs));}catch{}
 };
 label.append(input,t(ko,en));options.append(label);
}
const included=new Set([...Object.values(starterOutfit),...Object.values(maleStarter)]);
let pending,old=new Set(readAvatar().value.owned),timer;
function flash(text){
 const el=$('star-banner');
 if(document.body.dataset.view==='avatar'){
  // Keep the alert below the mirror as the rails and safe area resize.
  $('avatar-stage').parentElement.append(el);
 }else if(el.parentElement!==document.body)document.body.append(el);
 el.textContent=text;el.hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,2050);
}
function update(announce=false){
 const wallet=readAvatar().value,f=currentFair(wallet);
 const r=currentWeek(wallet);
 const ready=goals.filter(({target},i)=>r.counts[i]===target&&!(r.paid&(1<<i))).length+Number(f.xp>=targets[f.pass]);
 $('star-open').dataset.tab=ready?'pass':'play';
 $('star-note').textContent=ready?t('보상 받기','Claim rewards')+' · '+ready:
  !f.daily?t('오늘의 퍼즐 +20 P','Daily puzzle +20 P'):f.damage<100?t('주간 보스 ','Weekly boss ')+f.damage+'/100':t('시즌 진행 ','Season ')+f.stages+'/4';
 if(announce){
  const fresh=wallet.owned.filter(i=>!old.has(i)&&!included.has(i)).map(itemById);
  if(fresh.length&&!$('avatar').dataset.purchasing&&!document.querySelector('dialog[open]')){
   flash('✦ '+fresh[0].name+(fresh.length>1?' +'+(fresh.length-1):'')+t(' 획득',' unlocked'));
  }
 }
 old=new Set(wallet.owned);
}
async function open(page){
 const btn=$('star-open');
 btn.disabled=true;
 try{
  pending??=import('./fair-view.mjs');
  const view=await pending;
  if(window.runway?['home','play'].includes(document.body.dataset.view):!btn.closest('[hidden]'))view.show(page);
 }catch(e){pending=null;flash(t('다시 열어 주세요.','Please try again.'));}
 finally{btn.disabled=false;}
}
$('star-open').onclick=()=>open($('star-open').dataset.tab);
if(window.runway)window.runway.openEvent=open;

window.addEventListener('hashchange',()=>{$('star-banner').hidden=true;if(dialog.open)dialog.close();});
window.addEventListener('teum-avatar-changed',e=>update(!(e.detail?.purchase&&document.body.dataset.view==='avatar')));
window.addEventListener('storage',e=>{if(!e.key||e.key==='teum-avatar-v1')update();});
window.addEventListener('teum-played-turn',({detail:d})=>{
 if(prefs.buzz&&d.chain>=3&&!motion.matches)navigator.vibrate?.(d.chain>=5?[15,35,28]:16);
});
let paying=false;
async function visit(event){
 if(paying||document.hidden||(!window.runway&&document.body.dataset.view!=='home'))return;
 const {writable,value}=readAvatar(),f=currentFair(value,memberNow());
 if(!writable)return;
 const resume=window.runway&&(event?.type==='visibilitychange'||event?.type==='online'||event?.persisted);
 if(!resume&&value.routine?.last===period().day&&value.fair?.day===f.day&&!f.returning){update();return;}
 paying=true;
 try{
  const r=await claimVisit();
  if(!r.ok||document.body.dataset.view!=='home')return;
  const parts=[];
  if(r.attendance)parts.push(t('자동 출석','Check-in')+' +'+r.attendance+' P');
  if(r.returnBonus)parts.push(t('복귀 선물','Welcome back')+' +'+r.returnBonus+' P');
  if(parts.length){
   const note=$('star-note');
   note.textContent=parts.join(' · ');
   setTimeout(()=>update(),2500);
  }
 }finally{paying=false;}
}
update();
for(const event of ['pageshow','hashchange','teum-local-day','online'])window.addEventListener(event,visit);
document.addEventListener('visibilitychange',visit);
setInterval(visit,60000);
void visit();
const hero=document.querySelector('[data-home-avatar]');
const loading=new MutationObserver(()=>{
 if(hero.querySelector('canvas,[data-avatar-render-state=failed]')){
  $('star-loading').hidden=true;loading.disconnect();
 }
});
loading.observe(hero,{childList:true});
if(hero.querySelector('canvas'))$('star-loading').hidden=true;
setTimeout(()=>{$('star-loading').hidden=true;loading.disconnect();},3500);
