import {language} from './locale.mjs';
import {puzzleObjectives} from './puzzle-objectives.mjs';
const t=(ko,en)=>language==='en'?en:ko;
let assist,losses={},button,notice;
try{losses=JSON.parse(sessionStorage.getItem('star-practice')||'{}')||{};}catch{}
function keyOf(s){return s.mode==='journey'?'j'+s.level:s.mode==='quest'?s.seed:null;}
export function trackResult(s){
 const key=keyOf(s);
 if(!key||s.status==='playing')return;
 if(s.status==='lost')losses[key]=(Number(losses[key])||0)+1;
 else{delete losses[key];if(key===assist)assist=null;}
 try{sessionStorage.setItem('star-practice',JSON.stringify(losses));}catch{}
}
export function helping(s){return assist&&keyOf(s)===assist;}
export function offerHelp(s,config,retry){
 if(!button){
  notice=document.createElement('strong');notice.className='near-miss';
  document.getElementById('puzzle-result-title').after(notice);
  button=document.createElement('button');button.className='star-help';
  document.getElementById('puzzle-result-objectives').after(button);
 }
 button.hidden=true;notice.hidden=true;
 if(s.status!=='lost'||!keyOf(s))return;
 const missing=puzzleObjectives(s,config).filter(g=>!g.complete);
 if(missing.length===1&&missing[0].remaining===1){
  notice.hidden=false;notice.textContent=t('딱 하나 남았어요!','Just one short!');
 }
 if(losses[keyOf(s)]<2||!losses[keyOf(s)])return;
 button.hidden=false;
 button.textContent=helping(s)?t('힌트 없이 재도전','Retry without hints'):(s.mode==='journey'&&config.chapter>0?t('매 수 힌트로 재도전 · 최대 ★2','Retry with hints · up to ★2'):t('매 수 힌트로 재도전','Retry with hints each turn'));
 button.onclick=()=>{assist=helping(s)?null:keyOf(s);retry();};
}
