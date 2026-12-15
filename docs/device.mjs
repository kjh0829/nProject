import {language,formatLocale} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;
let installPrompt;
window.addEventListener('beforeinstallprompt',event=>{
 installPrompt=event;
 const button=document.getElementById('install-app');
 if(button)button.hidden=false;
});
const offline=document.getElementById('offline');
offline.addEventListener('toggle',()=>{
 if(!offline.open||offline.querySelector('output'))return;
 const add=(tag,text,id)=>{
  const el=document.createElement(tag);
  if(id)el.id=id;
  el.textContent=text;
  offline.append(el);
  return el;
 };
 add('p',t('iPhone은 Safari 공유 → 홈 화면에 추가, Android는 Chrome 메뉴 → 앱 설치를 선택하세요. 앱에서 기록이 보이지 않으면 기존 브라우저에서 백업 파일을 만들어 옮기세요.',
 'On iPhone use Safari → Share → Add to Home Screen. On Android open Chrome → Install app. If progress is missing in the app, transfer a backup from your browser.'));
 const install=add('button',t('앱 설치','Install app'),'install-app');
 install.hidden=!installPrompt;
 install.onclick=()=>{installPrompt?.prompt();installPrompt=null;install.hidden=true;};
 add('p',t('오프라인으로 쓸 앱에서 한 번 저장하세요. 홈·스테이지·꾸미기 파일만 받습니다. 새 버전은 다시 저장해 주세요.',
 'Download in the app you’ll use offline. Includes Home, Stages and Dress up. Refresh for new releases.'));
 const status=add('output','','pack-status');
 const save=add('button','','pack-save');
 const remove=add('button',t('파일 삭제','Remove files'),'pack-remove');
 remove.className='secondary';
 let at=0;
 const sw=navigator.serviceWorker;
 function show(){
  save.textContent=at?t('다시 저장','Refresh files'):t('오프라인 저장 · 약 6.4 MB','Download · ~6.4 MB');
  remove.hidden=!at;
  status.textContent=at?t('저장 완료 · ','Saved · ')+new Date(at).toLocaleString(formatLocale):'';
 }
 async function send(action){
  save.disabled=remove.disabled=true;
  status.textContent=action==='download'?t('파일 받는 중…','Downloading…'):t('확인 중…','Checking…');
  try{
   if(action==='download'&&!navigator.onLine)throw Error('Offline');
   const scope=new URL('./',location.href).href;
   let reg=await sw.getRegistration(scope);
   if(reg?.scope!==scope)reg=null;
   if(action==='download'&&!reg){
    await sw.register('./sw.js',{scope});
    reg=await sw.ready;
   }
   if(reg?.active&&reg.scope===scope){
    at=await new Promise((resolve,reject)=>{
     const {port1,port2}=new MessageChannel();
     const timeout=setTimeout(()=>{port1.close();reject();},120000);
     port1.onmessage=({data})=>{
      if(data.progress!==undefined){status.textContent=t('저장 중 ','Saving ')+data.progress+'%';return;}
      clearTimeout(timeout);port1.close();
      if(data.error)reject();else resolve(data.at);
     };
     reg.active.postMessage(action,[port2]);
    });
   }else if(action==='download')throw Error();
   else at=0;
   show();
  }catch{
   show();
   status.textContent=t('연결과 저장 공간을 확인한 뒤 다시 시도하세요.','Check your connection and storage, then retry.');
  }finally{save.disabled=remove.disabled=false;}
 }
 if(!sw||!window.caches){
  save.hidden=remove.hidden=true;
  status.textContent=t('이 환경에서는 오프라인 저장을 지원하지 않아요.','Offline downloads are unavailable in this browser.');
  return;
 }
 save.onclick=()=>send('download');
 remove.onclick=()=>send('remove');
 void send('status');
});
const stats=document.getElementById('playtest');
let tracker;
function loadStats(){
 tracker??=import('./play-stats.mjs');
 return tracker;
}
stats.addEventListener('toggle',async()=>{
 if(!stats.open)return;
 try{(await loadStats()).display(stats);}
 catch{
  tracker=null;
  const note=document.createElement('p');
  note.textContent=t('통계를 열지 못했어요. 다시 시도하세요.','Unable to open stats. Try again.');
  stats.replaceChildren(stats.firstElementChild,note);
 }
});
window.addEventListener('teum-played-turn',async event=>{
 try{
  if(localStorage.getItem('teum-playtest-v1'))(await loadStats()).record(event.detail);
 }catch{}
});
