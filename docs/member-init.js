// Run before game modules. Never mix member saves or the previous A/B trial.
(()=>{
 const m=window.runway,prefix='rp:'+m.owner+':'+(m.testEpoch?'trial-'+m.testEpoch+':':'');
 // Account controls must survive both quota errors and a denied Storage getter.
 let limited=false,warn;
 function unavailable(){
  if(limited)return;
  limited=true;
  warn?.();
 }
 window.addEventListener('DOMContentLoaded',mountAccount);
 function access(name){
  try{return window[name];}catch{unavailable();return null;}
 }
 const storage=access('localStorage');
 if(new URLSearchParams(location.search).has('club')){
  const aliases={growth:'#hub?tab=rewards',shop:'#avatar?view=shop',social:'#hub?tab=social',account:'#hub?tab=account',manage:'#hub?tab=manage'};
  history.replaceState(null,'','/'+(aliases[location.hash.slice(1)]||'#hub?tab=rewards'));
 }
 // A missing local mirror of server data is recoverable in this tab. A failed
 // game save or reward queue write must still throw so callers can warn/retry.
 const mirrors=new Map();
 function scope(area,cache){
  function call(fn){
   try{
    if(!area)throw new DOMException('Storage unavailable','SecurityError');
    return fn();
   }catch(error){unavailable();throw error;}
  }
  return {
   getItem:key=>{
    if(cache?.has(key))return key==='teum-avatar-v1'?JSON.stringify(m.value):cache.get(key);
    return call(()=>area.getItem(prefix+key));
   },
   setItem:(key,value)=>{call(()=>area.setItem(prefix+key,value));cache?.delete(key);},
   removeItem:key=>{call(()=>area.removeItem(prefix+key));cache?.delete(key);},
   keys:()=>{
    try{return call(()=>Object.keys(area).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length)));}
    catch{return [];}
   }
  };
 }
 const proxy=scope(storage,mirrors);
 // Consume the guest preview before session keys acquire the member prefix.
 // It is a suggestion for this account's first gift, never a wallet update.
 const session=access('sessionStorage');
 try{
  const raw=session?.getItem('rp-trial-look-v1');
  if(raw){
   session.removeItem('rp-trial-look-v1');
   const trial=JSON.parse(raw);
   if(trial?.name===m.name.toLowerCase()&&m.value?.welcomeLook===true&&
      ['female','male'].includes(trial.body)&&['lagoon','dusk'].includes(trial.set))
    m.trialLook={body:trial.body,set:trial.set};
  }
 }catch{/* Storage is optional for a guest preference. */}
 Object.defineProperty(window,'sessionStorage',{value:scope(session)});
 Object.defineProperty(window,'localStorage',{value:proxy});
 // A full storage area cannot notify other tabs of a changed account.
 let channel;
 try{
  channel=new BroadcastChannel('rp-active');
  channel.onmessage=({data})=>{
   if(data?.ended?data.owner===m.owner:data?.owner!==m.owner)location.replace('/');
  };
 }catch{}
 function notifyTabs(ended){
  try{channel?.postMessage({owner:m.owner,ended});}catch{}
 }
 try{storage.setItem('rp-active',m.owner);}catch{unavailable();notifyTabs(false);}
 m.signOut=()=>{
  try{
   if(storage?.getItem('rp-active')===m.owner)storage.removeItem('rp-active');
   else notifyTabs(true);
  }catch{notifyTabs(true);}
  location.replace('/');
 };
 window.addEventListener('storage',event=>{
  if(event.key==='rp-active'&&event.newValue!==m.owner)location.replace('/');
  if(event.key?.startsWith(prefix)){
   const key=event.key.slice(prefix.length);
   mirrors.delete(key);
   window.dispatchEvent(new StorageEvent('storage',{key,oldValue:event.oldValue,newValue:event.newValue}));
  }
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 function mirror(key,value){
  const raw=JSON.stringify(value);
  try{proxy.setItem(key,raw);}catch{mirrors.set(key,raw);}
 }
 const key='teum-journey-v1';
 let journey,readable=true;
 try{journey=JSON.parse(proxy.getItem(key));}catch{readable=false;}
 if(journey&&(typeof journey!=='object'||Array.isArray(journey)))readable=false;
 if(!readable)journey=null;
 if(!journey)journey={version:1,slots:{}};
 const previous=journey.records;
 journey.records={...m.records};
 // Preserve only locally won stages with a pending server verification.
 for(const k of proxy.keys().filter(k=>k.startsWith('reward:'))){
  try{
   const entry=JSON.parse(proxy.getItem(k));
   const level=entry.input?.state?.level;
   if(entry.owner===m.owner&&level&&previous?.[level]){
    const best=journey.records[level],local=previous[level];
    journey.records[level]=best?{stars:Math.max(local.stars,best.stars),score:Math.max(local.score,best.score),moves:Math.min(local.moves,best.moves)}:local;
   }
  }catch{}
 }
 // Never replace an unreadable save with empty slots.
 if(readable||!storage)mirror(key,journey);
 mirror('teum-avatar-v1',m.value);
 try{
  const raw=proxy.getItem('teum-profile-v1');
  if(m.nick||m.title||raw){
   const profile=JSON.parse(raw)||{version:1,title:null,chain:0,turnBest:0};
   mirror('teum-profile-v1',{...profile,nickname:m.nick||profile.nickname||'',title:m.title});
  }
 }catch{}
 function mountAccount(){
  document.getElementById('offline').hidden=true;
  const en=document.documentElement.dataset.startLanguage==='en';
  try{storage.setItem('rp-login-lang',en?'en':'ko');}catch{}
  const panel=document.createElement('div');
  panel.className='device member-account';
  const identity=document.createElement('strong');
  identity.textContent=m.name+' · '+(en?(m.admin?'Admin':'Member'):m.admin?'운영자':'회원');
  panel.append(identity);
  if(m.admin){
   const link=document.createElement('a');
   link.href='#hub?tab=manage';link.textContent=en?'Admin':'운영실';
   panel.append(link);
  }
  const account=document.createElement('a');
  account.href='#hub?tab=account';account.textContent=en?'Account':'계정 관리';panel.append(account);
  const logout=document.createElement('button');
  logout.textContent=en?'Sign out':'로그아웃';
  // A failed logout is not a queued reward. Keep the account covered until
  // the server responds or the user explicitly returns to the game.
  const shield=document.createElement('dialog');
  shield.id='logout-status';shield.setAttribute('aria-labelledby','logout-heading');
  const heading=document.createElement('h2'),message=document.createElement('p');
  heading.id='logout-heading';message.setAttribute('role','status');
  const again=document.createElement('button'),stay=document.createElement('button');
  again.textContent=en?'Try again':'다시 시도';
  stay.textContent=en?'Return to game':'게임으로 돌아가기';
  stay.onclick=()=>shield.close();
  shield.append(heading,message,again,stay);document.body.append(shield);
  shield.oncancel=e=>{if(logout.disabled)e.preventDefault();};
  logout.onclick=again.onclick=async()=>{
   if(logout.disabled)return;
   logout.disabled=again.hidden=stay.hidden=true;
   heading.textContent=en?'Signing out…':'로그아웃 중…';
   message.textContent=en?'Checking your session.':'로그아웃 여부를 확인하고 있어요.';
   if(!shield.open)shield.showModal();
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
   try{
    const signal=controller.signal;
    const r=await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json','X-Player':m.owner},body:'{}',signal});
    if(r.status===401||(r.ok&&(await r.json()).ok===true))return m.signOut();
    // A lost response followed by a retry can find an already expired session.
    if(r.status===403){
     const check=await fetch('/api/profile',{cache:'no-store',signal});
     if(check.ok&&(await check.json()).member===null)return m.signOut();
    }
   }catch{/* Never assume the session was revoked on a connection failure. */}
   finally{clearTimeout(timeout);}
   heading.textContent=en?'Sign-out not confirmed':'로그아웃을 확인하지 못했어요';
   message.textContent=en?'You may still be signed in. Check your connection and try again.':'아직 로그인 상태일 수 있어요. 연결을 확인하고 다시 시도해 주세요.';
   logout.disabled=again.hidden=stay.hidden=false;
   again.focus({preventScroll:true});
  };
  panel.append(logout);
  const status=document.createElement('button');
  status.type='button';status.className='sync-state';status.hidden=true;
  status.onclick=()=>m.retryRewards?.();
  const refresh=()=>{
   const count=m.rewardCount?.()||0;
   status.hidden=!count&&navigator.onLine;
   if(en){status.textContent=count?'Retry '+count+' pending rewards':'Syncs when connected';return;}
   status.textContent=(!navigator.onLine?'연결 대기 중 · ':'')+(count?'미지급 보상 '+count+'건 · 다시 시도':'온라인 복귀 시 자동 동기화');
  };
  panel.append(status);refresh();
  warn=()=>{
   const note=document.createElement('small');
   note.id='member-storage-warning';note.setAttribute('role','status');
   note.textContent=en?'Device storage is limited. Keep this tab open for unfinished games and pending rewards. Check available space and permissions.':'기기 저장이 제한돼요. 진행 중인 판과 미전송 보상을 지키려면 탭을 열어 두고 저장 공간과 권한을 확인해 주세요.';
   panel.append(note);
   const toast=document.getElementById('rp-notice');
   if(!toast?.hidden||location.hash==='#read')return;
   const text=en?'Keep this tab open. Check device storage and permissions.':'탭을 열어 두고 기기 저장 공간과 권한을 확인해 주세요.';
   toast.textContent=text;toast.hidden=false;
   setTimeout(()=>{if(toast.textContent===text)toast.hidden=true;},5000);
  };
  if(limited)warn();
  for(const name of ['online','offline','runway-pending'])window.addEventListener(name,refresh);
  document.querySelector('.profile-options').prepend(panel);
  const policy=document.getElementById('policy'),support=document.createElement('a');
  support.href='#hub?tab=account&view=support';
  support.textContent=en?'Terms, privacy and private support ›':'약관·개인정보와 비공개 문의 ›';
  const context=document.createElement('p');
  context.textContent=en?'Your results and outfits are saved to this account. Never post passwords, backups or recovery codes.':'완주 기록과 의상은 계정에 저장됩니다. 비밀번호, 복구 코드나 백업 파일을 공유하지 마세요.';
  policy.replaceChildren(policy.querySelector('summary'),context,support);
  document.querySelector('.record-storage summary').textContent=en?'Save location':'기록 저장 위치';
  document.querySelector('.record-storage p').textContent=en?'Your points and outfits follow your account. Compare device saves to transfer unfinished games.':'포인트와 의상은 서버 기준입니다. 기기 백업을 복원해도 회원 잔액과 소유권은 바뀌지 않습니다.';
 }
})();
