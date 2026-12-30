import {owns,itemById} from './avatar-data.mjs';
// Only inserted by the same-origin Node host. The Pages build makes no API requests.
import {language} from './locale.mjs';
import {regions} from './regions.mjs';
import {observe} from './online-stats.mjs';
import {readSlots,epoch,equalSlots} from './backup-guard.mjs';
import {pack,verify,restore,deviceSummary} from './backup-core.mjs';
import {styleCode,decodeStyle} from './style-code.mjs';
import {readAvatar} from './avatar-store.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const t=(ko,en)=>language==='en'?en:ko;
const menu=document.createElement('details'),summary=document.createElement('summary');
menu.className='device online';summary.textContent=t('계정과 온라인 광장','Account & community');
if(window.runway)summary.textContent=t('기록 비교와 기기 이전','Compare & transfer');
menu.append(summary);
document.querySelector('.profile-options').prepend(menu);
document.querySelector('#policy li:nth-child(2)').textContent=t(
 '게임은 로그인 없이 이용할 수 있습니다. 로그인 후 선택한 업로드, 코디 공개, 친구, 투표, 점수와 테스트 구매 내역은 서버에 저장됩니다. 설정에서 서버 계정을 삭제할 수 있습니다.',
 'Play without signing in. Optional uploads, shared outfits, friend requests, votes, scores and test purchases are stored on the server. Delete the account in Settings.');
const intro=document.querySelector('#policy p');
const about=document.createElement('a');
about.href='./about/?lang='+language;
about.textContent=t('서비스 소개 · 문의','About & help');
intro.replaceChildren(about);
document.querySelector('.record-storage p').textContent=t('이 기기에서 플레이하고 파일로 옮길 수 있습니다. 로그인 후 선택한 기록만 서버에 업로드됩니다.','Play on this device or transfer a file. Only saves you choose to upload after signing in go to the server.');
const panel=document.createElement('div'),note=document.createElement('output');
menu.append(note,panel);
function reveal(){
 requestAnimationFrame(()=>{if(menu.open&&menu.getClientRects().length)
  menu.scrollIntoView({block:'start',behavior:'instant'});});
}
const painted=new Set();
const thumbnails=new IntersectionObserver(items=>{
 for(const {target,isIntersecting} of items){
  if(!painted.has(target))continue;
  if(isIntersecting)renderAvatar(target,decodeStyle(target.dataset.look),{decorative:true,thumbnail:true});
  else releaseAvatar(target);
 }
});
function modelButton(parent,code,label){
 const b=btn(label,()=>inspectLook(parent,code),parent);
 b.className='look-visit';
 const art=document.createElement('span');
 art.dataset.look=code;art.setAttribute('aria-hidden','true');
 b.prepend(art);painted.add(art);thumbnails.observe(art);
 return b;
}
const add=(tag,text,parent=panel)=>{
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
};
const message=msg=>{note.textContent=msg;};
function failed(e){
 if(e.status===401){profile=null;stopSync();message(t('로그인이 만료됐어요. 다시 로그인해 주세요.','Session expired. Sign in again.'));return;}
 if(e.status===503){message(t('서버 점검 중이에요. 잠시 후 다시 시도해 주세요.','Maintenance in progress. Please try later.'));return;}
 if(!navigator.onLine){message(t('오프라인이에요. 기기 기록은 유지됩니다.','Offline. Your device keeps its save.'));return;}
 message(e.status===409?t('다른 기기의 저장이 있어요. 먼저 비교해 주세요.','Another device saved. Compare before continuing.'):
 t('서버 연결과 로그인 상태를 확인하세요.','Check your connection and sign-in.'));
}
async function api(path,data){
 const options={credentials:'same-origin',cache:'no-store'};
 if(data)Object.assign(options,{keepalive:path==='metrics',method:'POST',headers:{'Content-Type':'application/json',...(window.runway?{'X-Player':window.runway.owner}:{})},body:JSON.stringify(data)});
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
const syncKey='star-sync-owner',analytics='star-consent-v3',rank='star-rank';
let profile,portrait,changes,allowStats=false;
note.setAttribute('role','status');
const resetStats=observe(data=>{
 const id=preference(analytics);
 if(id&&allowStats)api('metrics',{id,...data}).catch(()=>{});
},()=>Boolean(allowStats&&preference(analytics)));
function clear(){
 thumbnails.disconnect();
 for(const art of painted)releaseAvatar(art);
 painted.clear();
 reveal();
 if(portrait)releaseAvatar(portrait);
 portrait=null;panel.replaceChildren();
}
function preference(k){try{return localStorage.getItem(k);}catch{return null;}}
function set(k,v){if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);}
async function metric(event){
 const id=preference(analytics);
 if(id&&(allowStats||event==='remove'))await api('metrics',{event,id});
}
function pulse(){
 const id=preference(analytics);
 if(!id||!allowStats||document.hidden)return;
 api('metrics',{event:'pulse',id,region:preference('star-region')||''}).catch(()=>{});
}
setInterval(pulse,60000);
document.addEventListener('visibilitychange',pulse);
async function start(){
 const info=await api('status');profile=info.user;
 allowStats=info.analytics;
 document.body.classList.toggle('moon-frame',profile?.items.includes('moon-frame')||false);
 document.body.classList.toggle('aurora-frame',!!profile?.frame);
 pulse();
 return info;
}
async function show(){
 const {login,user,price,community:communityEnabled,notices}=await start();
 if(!menu.open)return;
 clear();
 const trial=login.includes('triala');
 if(trial)add('p',t('A·B는 시험 계정입니다. 개인정보는 입력하지 마세요.','Trial · sample accounts only · no personal information')).className='trial-note';
 for(const n of notices)add('p',n[language==='en'?'en':'ko']+(n.bonus&&communityEnabled?t(' · 오늘의 퍼즐 완주 시 +',' · Finish a ranked daily puzzle for +')+n.bonus+' ★':'')).className='cloud-card';
 if(!user){
  if(!login.length)add('p',t('로그인 제공자가 설정되지 않았어요.','Sign-in providers are not configured.'));
  for(const name of login){
   const label=name.startsWith('trial')?t('시험 계정 ','Test player ')+name.slice(-1).toUpperCase():name==='apple'?'Apple':'Google';
   btn(label+t(' 로그인',' sign-in'),()=>location.assign('/api/auth/'+name));
  }
 }else{
  add('h3',t('나의 번호 ','Player ')+user.id.slice(0,8));
  if(!user.suspended){
   btn(t('기록 비교 · 기기 이전','Compare & transfer'),compare).className='cloud-main';
   if(!window.runway)btn(t('선물함','Inbox')+' · '+user.unread,()=>mailbox()).className='cloud-mail';
   if(sync()?.id===user.id)btn(t('자동 업로드 끄기','Stop auto upload'),()=>{stopSync();return show();});
   add('p',t('선택한 백업에 닉네임·코디·진행 기록이 포함됩니다.','Backups include nickname, outfit and progress.'));
  }
 }
 if(preference('star-consent'))btn(t('이전 방문 통계 삭제','Delete old visit history'),async()=>{
  await api('metrics',{id:preference('star-consent'),event:'remove'});set('star-consent',null);await show();
 });
 if(preference('star-consent-v2'))btn(t('이전 플레이 통계 삭제','Delete previous game analytics'),async()=>{
  await api('metrics',{id:preference('star-consent-v2'),event:'remove'});set('star-consent-v2',null);await show();
 });
 if(!user){statistics();return;}
 if(user.suspended){
  stopSync();set(rank,null);
  add('p',t('온라인 기능 이용이 제한됐어요. 기기 기록은 유지됩니다.','Online features are restricted. Device saves are unaffected.'));
 }else{
 if(communityEnabled&&!window.runway){
  add('p',t('일일 랭킹에 참여해 완주하면 하루에 한 번 별 1개를 받아요. 기기 포인트와 따로 모아요.','Finish a ranked daily game for one star per day. Stars are separate from device points.'));
  add('strong',user.stars+' ★');
  if(user.items.includes('moon-frame'))add('p',t('달빛 테두리 장착 중','Moon frame equipped'));
  else if(user.stars>=5)btn(t('달빛 테두리 교환 · 5★','Get moon frame · 5★'),async()=>{
   if(confirm(t('별 5개를 사용할까요?','Spend 5 stars?'))){await api('exchange',{});await show();}
  });
 add('p',t('광장에 번호와 현재 외모·의상·염색·원단을 공개합니다. 랭킹에 참여하면 오늘의 점수와 수순을 서버에서 검증합니다.',
 'Publish your player number, look, dyes and fabric. Ranking submissions send daily moves for score verification.'));
 btn(t('코디 공개 · 갱신','Publish outfit'),async()=>{await api('publish',{style:styleCode(readAvatar().value)});await show();});
 if(user.style)btn(t('코디 비공개','Hide outfit'),async()=>{if(!confirm(t('출품한 코디가 있으면 시즌 참가와 득표도 삭제됩니다. 계속할까요?','Hiding a contest entry also withdraws it and removes votes. Continue?')))return;await api('publish',{style:null});await show();});
 btn(t('시즌 순위 · 코디 대회','Season · Style contest'),()=>seasonDesk());
 btn(t('친구 · 코디 투표 · 랭킹','Friends · Votes · Ranking'),community);
 btn(preference(rank)===user.id?t('다음 점수 공개 중지','Stop score uploads'):t('일일 랭킹 참가','Join daily rankings'),()=>{
  set(rank,preference(rank)===user.id?null:user.id);return show();
 });
 }
 if(user.frame)add('p',t('오로라 프로필 장착됨','Aurora frame active'));
 else if(price)btn(t('테스트 결제 · 오로라 테두리 ','Test checkout · Aurora frame ')+price+' KRW',async()=>{
  const {url}=await api('checkout',{});if(url)location.assign(url);else await show();
 });
 if(price)btn(t('구매 복구 확인','Refresh purchases'),async()=>{await show();message(profile?.frame?t('복구 완료','Restored'):t('구매 내역 없음','No purchases'));});
 }
 statistics();
 for(const action of (window.runway?[]:['logout','delete']))btn(action==='logout'?t('로그아웃','Sign out'):t('서버 계정 삭제','Delete server account'),async()=>{
  if(action==='delete'&&!confirm(t('서버 기록과 계정이 삭제됩니다. 기기 기록은 유지됩니다.','Delete account and cloud progress? Local saves remain.')))return;
  stopSync();await api(action,{});set(rank,null);if(window.runway)return window.runway.signOut();await show();
 });
}
function statistics(){
 if(allowStats||preference(analytics)){
  add('p',t('동의하면 화면을 보고 있는 동안 1분마다 접속을 확인해요. UTC 시간대와 선택한 국가를 30일 보관합니다.','With consent, a visible tab reports presence each minute. UTC hours and optional region are kept for 30 days.'));
  if(!preference(analytics)){
   const label=add('label',t('국가 · 선택 사항 ','Region · optional '));
   const select=add('select','',label);select.id='star-region';
   select.add(new Option(t('선택 안 함','Skip'),''));
   const names=new Intl.DisplayNames([language],{type:'region'});
   for(const [code,name] of regions.map(c=>[c,names.of(c)]).sort((a,b)=>a[1].localeCompare(b[1],language)))select.add(new Option(name,code));
  }
  add('p',t('선택 통계는 무작위 기기 ID와 UTC 방문일을 최대 31일, 플레이 시간·스테이지 결과·이탈·포인트·옷 구매와 착용·오류 기기 유형을 30일 보관합니다. 언제든 끄고 삭제할 수 있어요.',
   'Optional statistics keep a random device ID and UTC visits for up to 31 days. Play time, results, exits, points, outfit actions and device types on error stay for 30 days. Turn off to delete.'));
  btn(preference(analytics)?t('통계 끄고 삭제','Remove analytics'):t('서버 통계 동의','Allow analytics'),async()=>{
   if(preference(analytics)){await metric('remove');set(analytics,null);set('star-region',null);set('star-since',null);}
   else{set('star-region',document.getElementById('star-region').value);set(analytics,crypto.randomUUID());set('star-since',String(Date.now()));}
   resetStats();await show();
  });
 }
}
function sync(){try{return JSON.parse(preference(syncKey));}catch{return null;}}
let uploading=false,syncVersion=0;
function stopSync(){
 clearTimeout(changes);syncVersion++;set(syncKey,null);
}
function stale(){return Object.assign(Error(),{status:409});}
function conflict(){
 stopSync();message('');
 if(!menu.open){message(t('자동 저장이 멈췄어요. 기록을 다시 비교하세요.','Sync stopped. Compare again.'));return;}
 clear();
 add('p',t('기록이 바뀌어 저장을 멈췄어요. 양쪽 기록을 다시 확인하세요.','Save paused. Compare the latest records before continuing.')).className='cloud-card';
 btn(t('최신 기록 다시 비교','Compare latest saves'),compare).className='cloud-main';
 btn(t('뒤로','Back'),show);
}
async function upload(id,revision,auto){
 if(uploading)throw stale();
 uploading=true;
 const version=syncVersion;
 try{
  const before=readSlots(localStorage),copy=await pack(before);
  if(version!==syncVersion||profile?.id!==id)throw stale();
  message(t('서버 저장 중…','Saving…'));
  const next=await api('save',{id,revision,copy});
  if(version!==syncVersion||profile?.id!==id)return;
  if(auto)set(syncKey,JSON.stringify({id,revision:next.revision}));
  else stopSync();
  message(t('저장 완료','Saved'));
  if(auto&&!equalSlots(before,readSlots(localStorage)))schedule();
 }finally{uploading=false;}
}
async function compare(){
 const before=readSlots(localStorage),previous=epoch(localStorage),id=profile.id;
 const {id:owner,revision,copy}=await api('save');
 if(owner!==id){stopSync();await show();message(t('계정이 바뀌었어요.','Account changed.'));return;}
 const fresh=()=>{if(epoch(localStorage)!==previous||!equalSlots(before,readSlots(localStorage))||profile?.id!==id)throw stale();};
 const legacy=window.runway&&copy&&!copy.owner;
 const here=await verify(await pack(before)),there=copy&&!legacy&&await verify(copy);
 if(!menu.open)return;
 clear();
 function summary(s,slots){
  if(!s)return t('기록 없음','Empty');
  if(!window.runway)return t('완료 ','Clears ')+s.clears+' · '+s.points+' P · '+s.owned+t('벌',' items');
  const {stages,best}=deviceSummary(slots);
  return t('스테이지 저장판 ','Stage saves ')+stages+t(' · 자유 최고 ',' · Best ')+best;
 }
 add('p',t('이 기기 · ','Device · ')+summary(here,before)).className='cloud-card';
 add('p',t('서버 · ','Cloud · ')+summary(there,copy?.slots)+(copy?' · '+new Date(copy.at).toLocaleString():'')).className='cloud-card';
 if(window.runway)add('p',t('기기 플레이 기록만 옮겨요. 포인트와 보유 의상, 염색과 저장 코디는 계정에 유지돼요.','Only device game saves transfer. Points, items, dyes and saved outfits stay with your account.'));
 let working=false;
 const transfer=mode=>async()=>{
  if(working)return;
  const download=mode==='device',auto=mode==='auto';
  if(copy&&!confirm(download&&window.runway?t('이 기기의 플레이 기록을 교체할까요? 계정 기록은 유지돼요.','Replace device game saves? Your account stays unchanged.'):download?t('서버 기록으로 이 기기의 진행과 코디를 바꿀까요?','Replace this device’s progress and outfit with the cloud save?'):
   auto?t('기기 기록으로 서버 기록을 바꾼 뒤 자동 업로드할까요?','Replace the cloud save and turn on automatic uploads?'):
   t('기기 기록으로 서버 기록을 바꿀까요?','Replace the cloud save with this device’s progress?')))return;
  working=true;
  try{
   fresh();
   if(download){
    const latest=await api('save');
    if(latest.id!==id||latest.revision!==revision||latest.copy?.checksum!==copy.checksum)throw stale();
    fresh();stopSync();
    const apply=()=>restore(localStorage,{before,epoch:previous,copy});
    await (navigator.locks?.request?navigator.locks.request('teum-game-restore',apply):apply());
    for(const name of ['teum-game-restored','teum-avatar-changed'])window.dispatchEvent(new Event(name));
    message(t('기기 복원 완료','Restored on this device'));
   }else await upload(id,revision,auto);
   await show();
  }catch(e){if(e.status===409)conflict();else throw e;}
  finally{working=false;}
 };
 btn(t('기기 → 서버에 덮어쓰기','Replace cloud'),transfer('cloud')).className='cloud-main';
 btn(t('기기 → 서버 자동 업로드 시작','Upload device & enable auto upload'),transfer('auto'));
 if(legacy)add('p',t('회원 표시가 없는 이전 백업은 복원할 수 없어요.','Older backups without a member ID cannot be restored.'));
 if(copy&&!legacy)btn(t('서버 → 기기에 덮어쓰기','Replace device'),transfer('device'));
 btn(t('뒤로','Back'),show);
}
async function mailbox(id){
 let data;
 try{data=await api('mail',id?{id,owner:profile.id}:undefined);}
 catch(e){if(e.status!==409)throw e;data=await api('mail');}
 clear();btn(t('뒤로','Back'),show);
 add('h3',t('선물함 · 서버 별 ','Inbox · Server stars ')+data.stars+' ★');
 if(!data.letters.length)add('p',t('아직 받은 선물이 없어요.','No gifts yet.'));
 for(const letter of data.letters){
  const row=add('div','');row.className='cloud-card';
  add('p',letter[language==='en'?'en':'ko'],row);
  if(letter.claimed)add('strong',t('받음','Claimed')+' · +'+letter.stars+' ★',row);
  else btn(t('받기','Claim')+' · +'+letter.stars+' ★',()=>mailbox(letter.id),row);
 }
}
async function seasonDesk(request){
 let data;
 try{data=await api('season',request);}
 catch(error){
  if(error.status!==409)throw error;
  message(t('시즌이나 참가 상태가 바뀌어 새로 불러왔어요.','Season or entry changed. Standings refreshed.'));
  data=await api('season');
 }
 clear();btn(t('뒤로','Back'),show);
 const action=(action,other)=>()=>seasonDesk({action,other,season:data.season});
 const label=s=>Math.floor(s/4)+' · '+[t('겨울','Winter'),t('봄','Spring'),t('여름','Summer'),t('가을','Autumn')][s%4];
 add('h3',label(data.season)+' · '+t('시즌 런웨이','Season runway'));
 add('p',t('마감 ','Ends ')+new Date(data.ends).toISOString().slice(0,10)+' 00:00 UTC');
 add('p',t('시즌별 일일 최고점 합계와 코디 득표를 따로 겨뤄요. 각 부문 1~3위는 마감 후 서버 별 5·3·1개를 받아요. 동점은 먼저 참가한 순입니다.','Daily best scores add up this season. Scores and outfits rank separately. Top three in each earn 5, 3, 1 server stars after closing. Earlier entry wins ties.'));
 if(!data.joined){
  add('p',t('참가하면 계정 번호와 이번 시즌 점수가 공개돼요. 코디 출품은 별도입니다.','Joining publishes your player number and season total. Enter a look separately.'));
  btn(t('시즌 참가','Join season'),action('join'));
 }else{
  if(preference(rank)!==profile.id){
   add('p',t('오늘의 퍼즐 점수를 보내려면 일일 랭킹에도 참가하세요.','Join daily rankings to submit scores from the festival daily puzzle.'));
   btn(t('일일 랭킹 참가','Join daily rankings'),()=>{set(rank,profile.id);return seasonDesk();});
  }
  if(!data.entered&&profile.style)btn(t('공개한 코디로 출품 · 이번 시즌 고정','Enter public look · locked this season'),action('enter'));
  if(!profile.style)add('p',t('코디를 공개한 뒤 출품할 수 있어요.','Publish a look before entering it.'));
  btn(t('참가 취소 · 득표 삭제','Withdraw and delete votes'),action('withdraw'));
 }
 for(const kind of ['score','style']){
  add('h3',kind==='score'?t('누적 점수','Total score'):t('코디 투표 · 한 표, 변경 가능','Outfit vote · one, changeable'));
  if(!data[kind].length)add('p',t('아직 순위가 없어요.','No entries yet.'));
  for(const row of data[kind]){
   const box=add('div',''),mine=row.owner===profile.id;
   const name=row.rank+' · '+(mine?t('나','You'):row.nick||row.owner.slice(0,8))+' · '+(row.style?'♥ ':'')+row.points;
   if(!row.style){add('p',name,box);continue;}
   modelButton(box,row.style,name+' ▾');
   if(!mine)btn(row.voted?t('투표 취소','Undo vote'):t('투표','Vote'),action(row.voted?'undo':'vote',row.owner),box);
  }
 }
 for(const reward of data.rewards){
  const [,s,kind]=reward.ref.split(':');
  add('p',label(+s)+' · '+(kind==='style'?t('코디','Style'):t('점수','Score'))+' +'+reward.delta+' ★');
 }
}
// Inspect published pieces without saving the other player's look or granting ownership.
function inspectLook(box,code){
 const outfit=decodeStyle(code);
 if(!outfit)return;
 if(portrait){releaseAvatar(portrait);portrait.remove();}
 portrait=add('div','',box);
 const model=add('div','',portrait);model.className='star-model';
 renderAvatar(model,outfit,{decorative:true});
 requestAnimationFrame(()=>{if(portrait?.contains(model))model.scrollIntoView({block:'nearest',behavior:'instant'});});
 const owned=readAvatar().value.owned;
 const details=add('details','',portrait);
 add('summary',t('착용 아이템 보기','View pieces'),details);
 for(const id of Object.values(outfit.equipped).filter(Boolean)){
  add('p',itemById(id).name+(owns(owned,id)?t(' · 보유',' · Owned'):''),details);
 }
 const codeField=add('input','',details);
 codeField.readOnly=true;codeField.value=code;codeField.setAttribute('aria-label',t('공개 코디 코드','Public outfit code'));
 codeField.onclick=()=>codeField.select();
}
async function community(){
 const {list,board,blocked,week}=await api('community');
 clear();btn(t('뒤로','Back'),show);
 const ranks=add('div','');
 const daily=btn(t('오늘','Daily'),()=>ranking(false),ranks);
 const weekly=btn(t('주간 순위','Weekly'),()=>ranking(true),ranks);
 const standings=add('div','');standings.className='cloud-card rank-table';
 function ranking(byWeek){
  daily.setAttribute('aria-pressed',String(!byWeek));weekly.setAttribute('aria-pressed',String(byWeek));
  standings.replaceChildren();
  add('b',byWeek?t('일별 최고점 합계 · 월요일 00시 UTC 갱신','Daily bests · resets Mon 00:00 UTC'):t('오늘의 퍼즐 · 세계 순위','Daily · Global ranking'),standings);
  const rows=byWeek?week.rows:board;
  if(!rows.length)add('p',t('아직 순위가 없어요.','No scores yet.'),standings);
  rows.forEach(({owner,points,placement,nick},i)=>add('p',(placement||i+1)+' · '+(owner===profile.id?t('나','You'):nick||owner.slice(0,8))+' · '+points,standings));
 }
 ranking(true);
 add('h3',t('코디 광장','Outfit gallery'));
 btn(t('인기순','Most votes'),()=>display(true));
 btn(t('친구 우선','Friends first'),()=>display(false));
 const gallery=add('div','');
 function display(popular){
  if(portrait){releaseAvatar(portrait);portrait=null;}
  gallery.replaceChildren();
  for(const art of painted)if(!art.isConnected){thumbnails.unobserve(art);releaseAvatar(art);painted.delete(art);}
  const ordered=popular?[...list].sort((a,b)=>b.votes-a.votes):list;
  for(const player of ordered)card(player);
 }
 display(true);

 if(!list.length)add('p',t('공개된 다른 코디가 없어요.','No other public outfits yet.'));
 function card(player){
  const box=add('div','',gallery);box.className='cloud-card';
  modelButton(box,player.style,(player.nick||player.id.slice(0,8))+' · ♥ '+player.votes+' ▾');
  const connect=(kind,on)=>async()=>{await api('connect',{kind,other:player.id,on});await community();};
  btn(player.voted?t('취소','Unvote'):t('투표','Vote'),connect('vote',!player.voted),box);
  btn(player.sent?(player.received?t('친구 해제','Unfriend'):t('요청 취소','Cancel request')):player.received?t('수락','Accept'):t('친구 신청','Add friend'),connect('friend',!player.sent),box);
  btn(t('신고','Report'),async()=>{
   if(confirm(t('이 코디를 신고할까요?','Report this outfit?'))){await api('report',{category:'style',other:player.id});message(t('신고를 접수했어요.','Report submitted.'));}
  },box);
  btn(t('차단','Block'),connect('block',true),box);
 }
 for(const {other} of blocked)btn(t('차단 해제 · ','Unblock · ')+other.slice(0,8),async()=>{
  await api('connect',{kind:'block',other,on:false});await community();
 });
}
window.addEventListener('offline',()=>failed({}));
window.addEventListener('online',()=>{if(menu.open)show().catch(failed);});
menu.ontoggle=()=>{if(menu.open)show().catch(failed);else clear();};
if(new URLSearchParams(location.search).get('account')==='1'&&location.hash==='#read')menu.open=true;
if(preference(syncKey)||preference(rank)||preference(analytics))start().then(()=>{
 resetStats();
 if(sync()&&!profile)failed({status:401});
}).catch(failed);
function schedule(){
 const pref=sync();
 if(!pref||!profile||pref.id!==profile.id)return;
 clearTimeout(changes);
 changes=setTimeout(async()=>{
  if(sync()?.id!==pref.id||profile?.id!==pref.id||sync()?.revision!==pref.revision)return;
  try{await upload(pref.id,pref.revision,true);}
  catch(e){if(e.status===409)conflict();else{stopSync();failed(e);}}
 },1500);
}
for(const name of ['teum-avatar-changed','teum-journey-saved','teum-run-saved','teum-quest-saved','teum-profile-changed'])window.addEventListener(name,schedule);
window.addEventListener('star-finished',({detail})=>{
 if(!window.runway&&detail.mode==='daily'&&profile&&preference(rank)===profile.id)api('score',detail).catch(failed);
 metric('round').catch(failed);
});
window.addEventListener('teum-game-finished',()=>metric('round').catch(failed));
