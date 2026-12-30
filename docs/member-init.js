// Run before game modules. Never mix member saves or the previous A/B trial.
(()=>{
 const m=window.runway,storage=window.localStorage,prefix='rp:'+m.owner+':'+(m.testEpoch?'trial-'+m.testEpoch+':':'');
 if(new URLSearchParams(location.search).has('club')){
  const aliases={growth:'#hub?tab=rewards',shop:'#avatar?view=shop',social:'#hub?tab=social',account:'#hub?tab=account',manage:'#hub?tab=manage'};
  history.replaceState(null,'','/'+(aliases[location.hash.slice(1)]||'#hub?tab=rewards'));
 }
 const scope=area=>({
  getItem:key=>area.getItem(prefix+key),
  setItem:(key,value)=>area.setItem(prefix+key,value),
  removeItem:key=>area.removeItem(prefix+key),
  keys:()=>Object.keys(area).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))
 });
 const proxy=scope(storage);
 Object.defineProperty(window,'sessionStorage',{value:scope(window.sessionStorage)});
 storage.setItem('rp-active',m.owner);
 m.signOut=()=>{storage.removeItem('rp-active');location.replace('/');};
 Object.defineProperty(window,'localStorage',{value:proxy});
 window.addEventListener('storage',event=>{
  if(event.key==='rp-active'&&event.newValue!==m.owner)location.replace('/');
  if(event.key?.startsWith(prefix))window.dispatchEvent(new StorageEvent('storage',{
   key:event.key.slice(prefix.length),oldValue:event.oldValue,newValue:event.newValue
  }));
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 const key='teum-journey-v1';
 let journey;
 try{journey=JSON.parse(proxy.getItem(key));}catch{}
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
 proxy.setItem(key,JSON.stringify(journey));
 proxy.setItem('teum-avatar-v1',JSON.stringify(m.value));
 if(m.nick||m.title||proxy.getItem('teum-profile-v1')){
  try{
   const profile=JSON.parse(proxy.getItem('teum-profile-v1'))||{version:1,title:null,chain:0,turnBest:0};
   proxy.setItem('teum-profile-v1',JSON.stringify({...profile,nickname:m.nick||profile.nickname||'',title:m.title}));
  }catch{}
 }
 window.addEventListener('DOMContentLoaded',()=>{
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
  for(const name of ['online','offline','runway-pending'])window.addEventListener(name,refresh);
  document.querySelector('.profile-options').prepend(panel);
  document.querySelector('#policy li:nth-child(2)').textContent=en?'The member preview requires sign-in. Progress, attempts, rewards, outfits and transactions are saved to your account.':'개인 시험판은 로그인 후 이용합니다. 도전 기록과 포인트, 의상, 보상과 거래 내역은 회원별로 서버에 저장합니다.';
  const about=document.querySelector('#policy a[href*="about"]');
  if(about)about.href+='&member=1';
  document.querySelector('.record-storage summary').textContent=en?'Save location':'기록 저장 위치';
  document.querySelector('.record-storage p').textContent=en?'Your points and outfits follow your account. Compare device saves to transfer unfinished games.':'포인트와 의상은 서버 기준입니다. 기기 백업을 복원해도 회원 잔액과 소유권은 바뀌지 않습니다.';
 });
})();
