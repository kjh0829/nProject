import {language} from './locale.mjs';
import {readAvatar,saveFair} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {currentFair,rewards} from './fair-core.mjs';
import {petArt,propArt} from './fair-art.mjs';
import {grade} from './style-code.mjs';
import {itemById} from './avatar-data.mjs';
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
let pending,old=new Set(readAvatar().value.owned),timer;
function flash(text){
 const el=$('star-banner');
 el.textContent=text;el.hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,2050);
}
function update(announce=false){
 const wallet=readAvatar().value,f=currentFair(wallet);
 f.unlocked=rewards(f,readJourney().value.records);
 $('star-pet').innerHTML=petArt(f.pet);
 $('star-prop').innerHTML=propArt(f.decor);
 $('star-note').textContent=f.returning?t('복귀 선물 +40 P','Welcome gift +40 P'):f.daily?
  t('주간 보스 ','Weekly boss ')+f.damage+'/100':t('오늘의 퍼즐 +20 P','Daily puzzle +20 P');
 if(announce){
  const fresh=wallet.owned.filter(i=>!old.has(i)).map(itemById).sort((a,b)=>grade(b)-grade(a));
  if(fresh.length&&!document.querySelector('dialog[open]')){
   const g=grade(fresh[0]);
   flash(['✦ ','✧✦ ','★✧★ '][g]+fresh[0].name+(fresh.length>1?' +'+(fresh.length-1):'')+t(' 획득',' unlocked'));
  }
 }
 old=new Set(wallet.owned);
}
async function open(page){
 const btn=page==='play'?$('star-open'):$('style-open');
 btn.disabled=true;
 try{
  pending??=import('./fair-view.mjs');
  const view=await pending;
  if(!btn.closest('[hidden]'))view.show(page);
 }catch(e){pending=null;flash(t('다시 열어 주세요.','Please try again.'));}
 finally{btn.disabled=false;}
}
$('star-open').onclick=()=>open('play');
$('style-open').onclick=()=>open('style');
$('star-close').onclick=()=>dialog.close();
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
window.addEventListener('teum-avatar-changed',()=>update(true));
window.addEventListener('storage',e=>{if(!e.key||e.key==='teum-avatar-v1')update();});
window.addEventListener('teum-played-turn',({detail:d})=>{
 if(prefs.buzz&&d.chain>=3&&!motion.matches)navigator.vibrate?.(d.chain>=5?[15,35,28]:16);
});
let today=0;
function visit(){
 const wallet=readAvatar();
 if(!wallet.writable)return;
 const f=currentFair(wallet.value);
 if(f.day===today)return;
 today=f.day;
 if(wallet.value.fair?.day!==today)void saveFair({type:'visit'});
 update();
}
update();
// An empty wallet is initialized by the wardrobe before the first visit write.
// Joining the festival is optional. Legacy users keep unchanged saves until then.
function checkDay(){if(readAvatar().value.fair)visit();else update();}
window.addEventListener('pageshow',checkDay);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay();});
setInterval(()=>{if(!document.hidden)checkDay();},60000);
const hero=document.querySelector('[data-home-avatar]');
const loading=new MutationObserver(()=>{
 if(hero.querySelector('canvas,[data-avatar-render-state=failed]')){
  $('star-loading').hidden=true;loading.disconnect();
 }
});
loading.observe(hero,{childList:true});
if(hero.querySelector('canvas'))$('star-loading').hidden=true;
setTimeout(()=>{$('star-loading').hidden=true;loading.disconnect();},3500);
