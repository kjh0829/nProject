// Only inserted by the same-origin Node host. The Pages build makes no API requests.
import {language} from './locale.mjs';
import {readSlots,epoch} from './backup-guard.mjs';
import {pack,verify,restore} from './backup-core.mjs';
import {styleCode,decodeStyle} from './style-code.mjs';
import {readAvatar} from './avatar-store.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v11';

const t=(ko,en)=>language==='en'?en:ko;
const menu=document.createElement('details'),summary=document.createElement('summary');
menu.className='device online';summary.textContent=t('계정과 온라인 광장','Account & community');
menu.append(summary);
document.querySelector('.profile-options').prepend(menu);
document.querySelector('#policy li:nth-child(2)').textContent=t(
 '게임은 로그인 없이 이용할 수 있습니다. 로그인 후 선택한 업로드, 코디 공개, 친구, 투표, 점수와 테스트 구매 내역은 서버에 저장됩니다. 설정에서 서버 계정을 삭제할 수 있습니다.',
 'Play without signing in. Optional uploads, shared outfits, friend requests, votes, scores and test purchases are stored on the server. Delete the account in Settings.');
document.querySelector('#policy p').hidden=true;
const panel=document.createElement('div'),note=document.createElement('output');
menu.append(panel,note);
const add=(tag,text,parent=panel)=>{
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
};
const message=msg=>{note.textContent=msg;};
function failed(e){
 message(e.status===409?t('다른 기기의 저장이 있어요. 먼저 비교해 주세요.','Another device saved. Compare before continuing.'):
 t('서버 연결과 로그인 상태를 확인하세요.','Check your connection and sign-in.'));
}
async function api(path,data){
 const options={credentials:'same-origin',cache:'no-store'};
 if(data)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const response=await fetch('/api/'+path,options);
 if(!response.ok)throw Object.assign(Error(),{status:response.status});
 return response.json();
}
function btn(text,fn,parent){
 const el=add('button',text,parent);
 el.onclick=async()=>{
  el.disabled=true;message('');
  try{await fn();}catch(e){failed(e);}finally{el.disabled=false;}
 };
 return el;
}
const syncKey='star-sync-owner',analytics='star-consent',rank='star-rank';
let profile,portrait,changes;
function clear(){
 if(portrait)releaseAvatar(portrait);
 portrait=null;panel.replaceChildren();
}
function preference(k){try{return localStorage.getItem(k);}catch{return null;}}
function set(k,v){if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);}
async function metric(event){
 const id=preference(analytics);
 if(id)await api('metrics',{event,id});
}
async function start(){
 const info=await api('status');profile=info.user;
 document.body.classList.toggle('aurora-frame',!!profile?.frame);
 if(preference(analytics))void metric('visit').catch(()=>{});
 return info;
}
async function show(){
 const {login,user,price}=await start();
 clear();
 add('p',t('선택 통계는 무작위 기기 ID와 UTC 방문·플레이 날짜를 30일간 서버에 보관합니다. 끄면 삭제합니다.',
 'Optional analytics stores a random device ID and UTC visit/play days on this server for 30 days. Turn off to erase.'));
 btn(preference(analytics)?t('통계 끄고 삭제','Remove analytics'):t('서버 통계 동의','Allow analytics'),async()=>{
  if(preference(analytics)){await metric('remove');set(analytics,null);}
  else set(analytics,crypto.randomUUID());
  await show();
 });
 if(!user){
  if(!login.length)add('p',t('로그인 제공자가 설정되지 않았어요.','Sign-in providers are not configured.'));
  for(const name of login)btn((name==='apple'?'Apple':'Google')+t(' 로그인',' sign-in'),()=>location.assign('/api/auth/'+name));
  return;
 }
 add('h3',t('나의 번호 ','Player ')+user.id.slice(0,8));
 add('p',t('기기 기록을 올리면 닉네임, 코디, 게임 기록을 포함한 백업이 서버에 저장됩니다.','Cloud saves include your nickname, outfit and game progress.'));
 btn(t('기록 비교 · 기기 이전','Compare & transfer'),compare);
 if(sync()?.id===user.id)btn(t('자동 업로드 끄기','Stop auto upload'),()=>{set(syncKey,null);return show();});
 add('p',t('광장에는 번호와 선택한 기본 코디만 표시됩니다. 랭킹에 참여하면 오늘의 점수와 수순을 서버에서 검증합니다.',
 'Share only your player number and base outfit. Ranking submissions send daily moves for score verification.'));
 btn(t('코디 공개 · 갱신','Publish outfit'),async()=>{await api('publish',{style:styleCode(readAvatar().value)});await show();});
 if(user.style)btn(t('코디 비공개','Hide outfit'),async()=>{await api('publish',{style:null});await show();});
 btn(t('친구 · 코디 투표 · 랭킹','Friends · Votes · Ranking'),community);
 btn(preference(rank)===user.id?t('다음 점수 공개 중지','Stop score uploads'):t('일일 랭킹 참가','Join daily rankings'),()=>{
  set(rank,preference(rank)===user.id?null:user.id);return show();
 });
 if(user.frame)add('p',t('오로라 프로필 장착됨','Aurora frame active'));
 else if(price)btn(t('테스트 결제 · 오로라 테두리 ','Test checkout · Aurora frame ')+price+' KRW',async()=>{
  const {url}=await api('checkout',{});if(url)location.assign(url);else await show();
 });
 btn(t('구매 복구 확인','Refresh purchases'),async()=>{await show();message(profile?.frame?t('복구 완료','Restored'):t('구매 내역 없음','No purchases'));});
 for(const action of ['logout','delete'])btn(action==='logout'?t('로그아웃','Sign out'):t('서버 계정 삭제','Delete server account'),async()=>{
  if(action==='delete'&&!confirm(t('서버 기록과 계정이 삭제됩니다. 기기 기록은 유지됩니다.','Delete account and cloud progress? Local saves remain.')))return;
  await api(action,{});set(rank,null);set(syncKey,null);await show();
 });
}
function sync(){try{return JSON.parse(preference(syncKey));}catch{return null;}}
async function upload(id,revision,auto){
 const before=readSlots(localStorage),copy=await pack(before);
 const next=await api('save',{id,revision,copy});
 if(auto&&profile?.id===id)set(syncKey,JSON.stringify({id,revision:next.revision}));
 else set(syncKey,null);
 message(t('저장 완료','Saved'));
}
async function compare(){
 const before=readSlots(localStorage),previous=epoch(localStorage),id=profile.id;
 const {revision,copy}=await api('save');
 const here=await verify(await pack(before)),there=copy&&await verify(copy);
 clear();
 const summary=s=>s?t('완료 ','Clears ')+s.clears+' · '+s.points+' P · '+s.owned+t('벌',' items'):t('기록 없음','Empty');
 add('p',t('이 기기 · ','Device · ')+summary(here));
 add('p',t('서버 · ','Cloud · ')+summary(there)+(copy?' · '+new Date(copy.at).toLocaleString():''));
 btn(t('서버에 덮어쓰기','Replace cloud'),async()=>{await upload(id,revision,false);await show();});
 btn(t('기기 기록으로 자동 업로드 시작','Upload device & enable auto upload'),async()=>{await upload(id,revision,true);await show();});
 if(copy)btn(t('기기에 덮어쓰기','Replace device'),async()=>{
  set(syncKey,null);
  const apply=()=>restore(localStorage,{before,epoch:previous,copy});
  await (navigator.locks?.request?navigator.locks.request('teum-game-restore',apply):apply());
  for(const name of ['teum-game-restored','teum-avatar-changed'])window.dispatchEvent(new Event(name));
  await show();
 });
 btn(t('뒤로','Back'),show);
}
async function community(){
 const {list,board}=await api('community');
 clear();btn(t('뒤로','Back'),show);
 add('h3',t('오늘의 퍼즐 · 세계 순위','Daily · Global ranking'));
 board.forEach(({owner,points},i)=>add('p',(i+1)+' · '+owner.slice(0,8)+' · '+points));
 add('h3',t('다른 사람의 코디','Player looks'));
 if(!list.length)add('p',t('공개된 다른 코디가 없어요.','No other public outfits yet.'));
 for(const player of list){
  const box=add('div','');
  btn(player.id.slice(0,8)+' · ♥ '+player.votes,()=>{
   if(portrait){releaseAvatar(portrait);portrait.remove();}
   portrait=add('div','',box);portrait.className='star-model';
   renderAvatar(portrait,decodeStyle(player.style),{decorative:true});
  },box);
  const connect=(kind,on)=>async()=>{await api('connect',{kind,other:player.id,on});await community();};
  btn(player.voted?t('취소','Unvote'):t('투표','Vote'),connect('vote',!player.voted),box);
  btn(player.sent?(player.received?t('친구 해제','Unfriend'):t('요청 취소','Cancel request')):player.received?t('수락','Accept'):t('친구 신청','Add friend'),connect('friend',!player.sent),box);
  btn(t('차단','Block'),connect('block',true),box);
 }
}
menu.ontoggle=()=>{if(menu.open)show().catch(failed);else clear();};
if(preference(syncKey)||preference(rank)||preference(analytics))start().catch(failed);
function schedule(){
 const pref=sync();
 if(!pref||pref.id!==profile?.id)return;
 clearTimeout(changes);
 changes=setTimeout(async()=>{
  if(sync()?.id!==pref.id||profile?.id!==pref.id||sync()?.revision!==pref.revision)return;
  try{await upload(pref.id,pref.revision,true);}
  catch(e){set(syncKey,null);failed(e);}
 },1500);
}
for(const name of ['teum-avatar-changed','teum-journey-saved','teum-run-saved','teum-quest-saved','teum-profile-changed'])window.addEventListener(name,schedule);
window.addEventListener('star-finished',({detail})=>{
 if(detail.mode==='daily'&&profile&&preference(rank)===profile.id)api('score',detail).catch(failed);
 metric('round').catch(failed);
});
window.addEventListener('teum-game-finished',()=>metric('round').catch(failed));
