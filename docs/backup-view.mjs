import {text as t,number} from './profile-core.mjs';
import {journal,equalSlots,readSlots,gameKeys} from './backup-guard.mjs';
import {capture,importFile,inspect,pack,restore,undoCopy,verify,maxBytes} from './backup-core.mjs';
import {readHistory} from './backup-history.mjs';

const invalid=t('백업 파일을 확인해 주세요. 런웨이팝에서 저장한 정상 파일만 열 수 있어요.','Choose an intact backup file saved by Runway Pop.');
const failed=t('저장하지 못했어요. 브라우저 저장 공간과 권한을 확인해 주세요.','Could not save. Check browser storage and permissions.');
function node(tag,copy){
 const el=document.createElement(tag);
 if(copy!=null)el.textContent=copy;
 return el;
}
function summary(data){
 return 'Lv. '+data.level+'  ·  '+t('별 ','Stars ')+number(data.stars)+'  ·  '+number(data.points)+' P';
}
export function mount(dialog,open,stamp,lock){
 // Only static, bilingual copy uses markup. File and save values use text nodes.
 dialog.innerHTML=`
  <div class="backup-heading"><h2 id="backup-heading">${t('데이터 관리','Manage data')}</h2>
   <button type="button" id="backup-close" aria-label="${t('닫기','Close')}">×</button>
  </div>
  <p role="status" id="backup-message" hidden></p>
  <div id="backup-main">
   <div class="backup-status"><strong></strong><span></span><small></small></div>
   <h3>${t('파일로 옮기기','Transfer by file')}</h3>
   <p>${t('기기를 바꾸기 전에 파일을 따로 보관하세요. 브라우저 데이터를 지우면 이곳의 자동 백업도 사라져요.','Keep a file before switching devices. Clearing browser data also erases automatic backups.')}</p>
   <details id="move-guide"><summary>${t('새 주소로 기록 옮기기','Move to a new address')}</summary>
    <ol><li>${t('이전 주소에서 파일 저장을 누르고 파일을 보관하세요.','Save your file at the old address and keep it safe.')}</li>
     <li>${t('새 주소의 프로필 → 설정 → 데이터 관리에서 파일을 불러오세요.','On the new site open Profile → Settings → Manage data and load the file.')}</li>
     <li>${t('별과 포인트를 비교한 뒤 복원하세요. 계정 저장을 쓰려면 로그인 후 기록 비교를 여세요.','Check stars and points, then restore. To use cloud saves, sign in and compare records.')}</li></ol>
   </details>
   <div class="backup-actions">
    <button type="button" id="backup-export">${t('파일 저장','Save file')}</button>
    <button type="button" id="backup-import">${t('파일 불러오기','Load file')}</button>
    <input id="backup-file" type="file" accept=".json,application/json" hidden>
   </div>
   <p class="backup-hint">${t('파일에는 닉네임과 게임·코디 기록이 담겨요. 본인만 보관하세요.','Your file includes your nickname, game and wardrobe records. Keep it private.')}</p>
   <h3>${t('이 기기에서 복구','Recover on this device')}</h3>
   <div id="backup-history"></div>
  </div>
  <div id="backup-review" hidden>
   <h3 tabindex="-1"></h3><p id="backup-time"></p><p id="backup-changes"></p>
   <table><thead><tr><th scope="col">${t('항목','Record')}</th><th scope="col">${t('현재','Now')}</th><th scope="col">${t('복원 후','After')}</th></tr></thead><tbody></tbody></table>
   <p id="backup-warning"></p>
   <div class="backup-actions">
    <button type="button" id="backup-cancel">${t('취소','Cancel')}</button>
    <button type="button" id="backup-confirm">${t('이 기록으로 복원','Restore')}</button>
   </div>
  </div>`;
 const $=selector=>dialog.querySelector(selector);
 const main=$('#backup-main'),review=$('#backup-review'),list=$('#backup-history');
 const message=$('#backup-message'),file=$('#backup-file'),confirm=$('#backup-confirm');
 let sequence=0,preview,busy=false,returnFocus;
 function say(copy=''){
  message.textContent=copy;
  message.hidden=!copy;
  if(copy)dialog.scrollTop=0;
 }
 async function history(){
  const token=++sequence;
  let records,undo,unavailable=false;
  try{records=await readHistory();}catch{unavailable=true;}
  try{undo=await undoCopy(journal(localStorage));}catch{unavailable=true;}
  const buttons=[],seen=[];
  for(const [key,label,copy] of [
   ['undo',t('복원 직전으로 되돌리기','Undo last restore'),undo],
   ['latest',t('최근 자동 백업','Latest auto backup'),records?.latest],
   ['previous',t('이전 자동 백업','Previous auto backup'),records?.previous],
   ['daily',t('지난 날짜의 백업','Earlier day'),records?.daily]
  ]){
   if(!copy)continue;
   try{
    const data=await verify(copy);
    if(equalSlots(copy.slots,readSlots(localStorage))||seen.some(s=>equalSlots(s,copy.slots)))continue;
    seen.push(copy.slots);
    const b=node('button');
    b.type='button';b.dataset.copy=key;
    b.append(node('strong',label),node('small',stamp(copy.at)),node('span',summary(data)));
    b.onclick=()=>compare(copy,label,b);
    buttons.push(b);
   }catch{unavailable=true;}
  }
  if(token!==sequence||!dialog.open)return;
  if(unavailable)buttons.push(node('p',t('일부 백업을 열지 못했어요.','Some local backups are unavailable.')));
  if(!buttons.length)buttons.push(node('p',t('현재와 다른 정상 기록이 생기면 여기에 표시돼요.','Earlier, different saves will appear here.')));
  const focused=document.activeElement?.dataset.copy;
  list.replaceChildren(...buttons);
  if(focused)buttons.find(b=>b.dataset.copy===focused)?.focus({preventScroll:true});
 }
 function status(){
  if(!dialog.open||preview)return;
  const box=$('.backup-status');
  let data;
  try{data=inspect(readSlots(localStorage));}catch{}
  box.dataset.state=open.dataset.state||'pending';
  box.querySelector('strong').textContent=!data||open.dataset.state==='damaged'?t('기록을 확인해 주세요','Check your records'):
   open.dataset.state==='saved'?t('이 브라우저에 저장됨','Saved in this browser'):t('현재 게임 기록','Current game data');
  box.querySelector('span').textContent=data?summary(data):t('손상된 기록은 자동 백업하지 않아요.','Damaged records are never backed up automatically.');
  box.querySelector('small').textContent=open.querySelector('small').textContent;
  $('#backup-export').disabled=!data||open.dataset.state==='damaged';
  void history();
 }
 async function compare(copy,label,trigger){
  ++sequence;
  try{
   const after=await verify(copy);
   if(!dialog.open||preview)return;
   const current=capture(localStorage);
   if(equalSlots(current.before,copy.slots)){say(t('현재 기록과 같아요.','This matches your current save.'));return;}
   let before;
   try{before=inspect(current.before);}catch{}
   preview={...current,copy};
   returnFocus=trigger;
   say();main.hidden=true;review.hidden=false;
   const heading=$('#backup-review h3');
   heading.textContent=label;$('#backup-time').textContent=stamp(copy.at);
   const categories=[t('옷장·포인트·출석','Wardrobe, points & check-ins'),t('스테이지','Stages'),t('자유 플레이','Free play'),t('프로필','Profile'),t('퀘스트','Quests')];
   const changed=gameKeys.filter(k=>current.before[k]!==copy.slots[k]);
   const names=[...new Set(changed.map(k=>categories[Math.min(4,gameKeys.indexOf(k))]))];
   $('#backup-changes').textContent=t('달라지는 기록 · ','Changes · ')+names.join(' / ');
   const body=$('tbody');body.replaceChildren();
   for(const [key,caption] of [
    ['nickname',t('닉네임','Name')],['level',t('레벨','Level')],['points',t('포인트','Points')],
    ['clears',t('클리어','Stages')],['stars',t('별','Stars')],['owned',t('의상','Items')],
    ['quests',t('퀘스트','Quests')],['days',t('출석','Check-ins')],['best',t('자유 최고점','High score')],
    ['achievements',t('업적','Achievements')],['chain',t('최대 연쇄','Chain')]
   ]){
    const format=data=>!data?'—':key==='nickname'?data.nickname||t('기본','Default'):number(data[key]);
    const row=node('tr'),head=node('th',caption);
    head.scope='row';
    row.append(head,node('td',format(before)),node('td',format(after)));
    if(before?.[key]!==after[key])row.className='changed';
    body.append(row);
   }
   $('#backup-warning').textContent=t('현재 진행 중인 판, 포인트, 코디와 프로필을 모두 교체해요. 다른 탭도 새로고침돼요.','This replaces active boards, points, outfits and your profile. Other tabs will reload.')+' '+
    (before?t('직전 기록으로 한 번 되돌릴 수 있어요.','You can return to the previous save.'):t('현재 기록이 손상되어 되돌릴 수 없어요.','Your current save is damaged. Undo will be unavailable.'));
   confirm.disabled=false;
   heading.focus({preventScroll:true});dialog.scrollTop=0;
  }catch{say(invalid);}
 }
 $('#backup-export').onclick=async()=>{
  try{
   const slots=readSlots(localStorage);
   const copy=await pack(slots);
   await verify(copy);
   const blob=new Blob([JSON.stringify(copy)],{type:'application/json'});
   if(blob.size>maxBytes)throw Error();
   const link=node('a');
   link.href=URL.createObjectURL(blob);
   link.download='runway-pop-'+new Date(copy.at).toISOString().replace(/[:.]/g,'-')+'.json';
   dialog.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   say(t('다운로드한 파일을 안전한 곳에 보관해 주세요.','Keep the downloaded file somewhere safe.'));
  }catch{say(failed);}
 };
 $('#backup-import').onclick=()=>{file.value='';file.click();};
 file.onchange=async()=>{
  if(!file.files[0])return;
  try{
   say();
   const copy=await importFile(file.files[0]);
   if(dialog.open)await compare(copy,t('파일 복원 미리보기','Review backup file'),$('#backup-import'));
  }catch(e){say(e.message==='account'?t('현재 회원의 백업 파일만 복원할 수 있어요.','Use a backup from this account.'):invalid);}
 };
 $('#backup-cancel').onclick=()=>{
  preview=null;review.hidden=true;main.hidden=false;say();
  returnFocus?.focus();
 };
 confirm.onclick=async()=>{
  if(busy||!preview)return;
  busy=true;confirm.disabled=true;$('#backup-cancel').disabled=true;$('#backup-close').disabled=true;
  try{
   await lock(()=>restore(localStorage,preview));
   // Keep this document alive. Two successive page reloads during
   // restore and undo could terminate a WebKit page.
   preview=null;busy=false;
   confirm.disabled=false;$('#backup-cancel').disabled=false;$('#backup-close').disabled=false;
   review.hidden=true;main.hidden=false;
   open.dataset.state='pending';
   open.querySelector('small').textContent='';
   window.dispatchEvent(new Event('teum-game-restored'));
   window.dispatchEvent(new Event('teum-avatar-changed'));
   say(t('기록을 복원했어요.','Your save was restored.'));
   status();
   $('#backup-close').focus({preventScroll:true});
  }catch(error){
   const stale=error.message==='stale';
   say(stale?t('비교 중 기록이 바뀌었어요. 취소한 뒤 다시 비교해 주세요.','Your save changed. Cancel and compare again.'):failed);
   busy=false;confirm.disabled=stale;$('#backup-cancel').disabled=false;$('#backup-close').disabled=false;
  }
 };
 $('#backup-close').onclick=()=>dialog.close();
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 dialog.addEventListener('close',()=>{preview=null;sequence++;file.value='';list.replaceChildren();open.focus({preventScroll:true});});
 function show(){
  main.hidden=false;review.hidden=true;dialog.showModal();dialog.scrollTop=0;
  say();
  status();
 }
 return {show,status};
}
