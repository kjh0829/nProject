// Run before game modules. Never mix member saves or the previous A/B trial.
(()=>{
 const m=window.runway,storage=window.localStorage,prefix='rp:'+m.owner+':';
 const proxy={
  getItem:key=>storage.getItem(prefix+key),
  setItem:(key,value)=>storage.setItem(prefix+key,value),
  removeItem:key=>storage.removeItem(prefix+key)
 };
 Object.defineProperty(window,'localStorage',{value:proxy});
 window.addEventListener('storage',event=>{
  if(event.key?.startsWith(prefix))window.dispatchEvent(new StorageEvent('storage',{
   key:event.key.slice(prefix.length),oldValue:event.oldValue,newValue:event.newValue
  }));
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 const key='teum-journey-v1';
 let journey;
 try{journey=JSON.parse(proxy.getItem(key));}catch{}
 if(!journey)journey={version:1,slots:{}};
 journey.records=m.records;
 proxy.setItem(key,JSON.stringify(journey));
 proxy.setItem('teum-avatar-v1',JSON.stringify(m.value));
 window.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('offline').hidden=true;
  const panel=document.createElement('div');
  panel.className='device';
  panel.textContent=m.name+' · '+(m.admin?'운영자':'회원')+'   ';
  if(m.admin){
   const link=document.createElement('a');
   link.href='/admin';link.textContent='운영실';
   panel.append(link);
  }
  const logout=document.createElement('button');
  logout.textContent='로그아웃';
  logout.onclick=async()=>{
   const r=await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json','X-Player':m.owner},body:'{}'});
   if(r.ok||r.status===401||r.status===403)location.replace('/');
  };
  panel.append(' ',logout);
  document.querySelector('.profile-options').prepend(panel);
  document.querySelector('#policy li:nth-child(2)').textContent='개인 시험판은 로그인 후 이용합니다. 포인트, 의상, 보상과 거래 내역은 회원별로 서버에 저장합니다.';
  document.querySelector('.record-storage p').textContent='포인트와 의상은 서버 기준입니다. 기기 백업을 복원해도 회원 잔액과 소유권은 바뀌지 않습니다.';
 });
})();
