import {gameKeys,epochKey,epoch,readSlots,journal,recoverInterrupted,allowSave} from './backup-guard.mjs';
import {inspect} from './backup-core.mjs';
import {checkpoint} from './backup-history.mjs';
import {text as t} from './profile-core.mjs';
import {formatLocale} from './locale.mjs';

const open=document.getElementById('backup-open'),overview=document.getElementById('backup-overview');
const dialog=document.getElementById('backup-dialog');
const date=new Intl.DateTimeFormat(formatLocale,{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const stamp=at=>date.format(at);
const lock=fn=>navigator.locks?.request?navigator.locks.request('teum-game-restore',fn):fn();
const saved=t('마지막 자동 백업','Last auto backup');
const problem=t('기록 확인 필요 · 백업 열기','Check saved data · Open backups');
let timer,generation=0,view;

async function save(){
 clearTimeout(timer);timer=null;
 const token=++generation;
 try{
  const history=await checkpoint(localStorage);
  if(token!==generation)return;
  overview.textContent=saved+' · '+stamp(history.latest.at);
  open.dataset.state='saved';
 }catch(error){
  if(token!==generation)return;
  if(error?.message==='stale'){schedule();return;}
  let broken=error.message==='missing';
  try{inspect(readSlots(localStorage));}catch{broken=true;}
  open.dataset.state=broken?'damaged':'unavailable';
  overview.textContent=broken?problem:t('자동 백업 불가 · 파일 저장 확인','Auto backup unavailable · Check file export');
 }
 if(dialog.open)view?.status();
}
function schedule(){
 clearTimeout(timer);
 timer=setTimeout(save,600);
}
for(const event of ['teum-avatar-changed','teum-journey-saved','teum-run-saved','teum-quest-saved','teum-profile-changed'])window.addEventListener(event,schedule);
window.addEventListener('storage',e=>{if(gameKeys.includes(e.key)||e.key===null)schedule();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)void save();});
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
async function show(restored=false){
 open.disabled=true;
 try{
  const module=await import('./backup-view.mjs');
  view??=module.mount(dialog,open,stamp,lock);
  if(document.getElementById('read').hidden)return;
  view.show(restored);
  void save();
 }catch{overview.textContent=t('데이터 관리를 열 수 없어요. 새로고침해 주세요.','Reload to open data management.');}
 finally{open.disabled=false;}
}
open.onclick=()=>show();

async function start(){
 try{
  if(!allowSave(localStorage)){
   const rolledBack=await lock(()=>recoverInterrupted(localStorage));
   if(rolledBack){location.reload();return;}
   throw Error('storage');
  }
  const entry=journal(localStorage);
  if(entry&&entry.id===epoch(localStorage)){
   const notice=epochKey+'-notice';
   try{
    if(sessionStorage.getItem(notice)===entry.id){
     sessionStorage.removeItem(notice);
     // WebKit can still be navigating when deferred scripts run. Do not
     // offer another restore while the preceding reload is still loading.
     if(document.readyState!=='complete'){
      open.disabled=true;
      await new Promise(done=>window.addEventListener('load',done,{once:true}));
     }
     await show(true);
    }
   }catch{}
  }
  schedule();
 }catch{
  overview.textContent=problem;
  open.dataset.state='damaged';
 }
}
void start();
