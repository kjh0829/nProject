// Member storage is scoped to both owner and test reset epoch by member-init.js.
// A score can outlive its result dialog. Never depend on opening the online menu.
import {language} from './locale.mjs';
const m=window.runway, key='star-rank', prefix='pending-rank:';
const t=(ko,en)=>language==='en'?en:ko;
let timer,running,latest='',delay=3000;
const transient=new Map();
function consent(){
 try{return !m.ranksHidden&&localStorage.getItem(key)===m.owner;}
 catch{return null;} // Unreadable opt-in is not consent or a request to delete the queue.
}
export const joined=()=>consent()===true;
function queue(){
 return [...new Set([...localStorage.keys().filter(k=>k.startsWith(prefix)),...transient.keys()])];
}
function announce(text,id){
 if(!id||!latest||id===latest){
  m.rankNote=text;
  for(const el of document.querySelectorAll('[data-rank-note]'))el.textContent=text;
 }
 window.dispatchEvent(new Event('runway-pending'));
}
function discard(k){
 transient.delete(k);
 try{localStorage.removeItem(k);}catch{}
}
function stop(){
 clearTimeout(timer);timer=null;
 running?.abort();
 for(const k of queue())discard(k);
 announce('');
}
export function participate(on){
 if(on)localStorage.setItem(key,m.owner);
 else{
  // Server-enforced privacy must also work when device preferences are locked.
  try{localStorage.removeItem(key);}catch(error){if(!m.ranksHidden)throw error;}
  stop();
 }
}
function schedule(){
 if(!timer&&joined()&&navigator.onLine){
  timer=setTimeout(()=>{timer=null;flushScores();},delay);
  delay=Math.min(60000,delay*2);
 }
}
export async function flushScores(){
 const enabled=consent();
 if(!enabled){if(enabled===false)stop();return;}
 if(running||!navigator.onLine)return;
 for(const k of queue()){
  if(!joined())return;
  let entry;
  try{entry=transient.get(k)||JSON.parse(localStorage.getItem(k));}catch{}
  if(!entry||entry.owner!==m.owner){discard(k);continue;}
  const controller=new AbortController();
  running=controller;
  const timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const res=await fetch('/api/score',{method:'POST',headers:{'Content-Type':'application/json','X-Player':m.owner},
    body:JSON.stringify(entry),signal:controller.signal});
   if(!joined())return;
   if(res.status===401){announce(t('재로그인 후 순위 제출','Sign in again to submit'),k);return;}
   if(res.status===400||res.status===403){
    discard(k);
    announce(res.status===400?t('마감 또는 기록 불일치','Expired or invalid round'):t('순위 공개 설정 확인','Check ranking privacy'),k);
    continue;
   }
   if(!res.ok)throw Error('Submission pending');
   const result=await res.json();
   if(!result.ok)throw Error('No acknowledgement');
   discard(k);delay=3000;
   announce(t('순위 등록 완료','Ranked')+(result.added?t(' · 토큰 +',' · Tokens +')+result.added:''),k);
   window.dispatchEvent(new Event('rank-confirmed'));
  }catch{
   if(joined()){
    announce(transient.has(k)?t('순위 대기 · 창 유지','Pending · keep open'):t('순위 전송 대기','Ranking pending'),k);
    schedule();
   }
   return;
  }finally{clearTimeout(timeout);running=null;}
 }
 if(queue().length)schedule();
}
export function queueScore({key:day,path}){
 if(!joined())return;
 const k=prefix+crypto.randomUUID(),entry={owner:m.owner,key:day,path};
 latest=k;
 try{localStorage.setItem(k,JSON.stringify(entry));}catch{transient.set(k,entry);}
 announce(transient.has(k)?t('순위 대기 · 창 유지','Pending · keep open'):t('순위 전송 대기','Ranking pending'));
 void flushScores();
}
window.addEventListener('online',flushScores);
window.addEventListener('pageshow',flushScores);
window.addEventListener('storage',e=>{if(e.key===key&&consent()===false)stop();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)flushScores();});
if(m.ranksHidden)participate(false);
if(queue().length)announce(t('순위 전송 대기','Ranking pending'));
void flushScores();
