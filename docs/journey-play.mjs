// A journey seed identifies a stage. A run identifies one playthrough,
// including undo, save/resume and retries of the same payment request.
export const rewardKey=(kind,s)=>'reward:'+kind+':'+s.seed+(kind==='journey'&&s.run?':'+s.run:'');
export function attemptData(s){
 return s.mode==='journey'&&s.run?{run:s.run,hints:s.hints,auto:s.auto}:undefined;
}
export function notifyPlay(data){
 if(!globalThis.runway)return;
 fetch('/api/play',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
  body:JSON.stringify({...data,owner:runway.owner})}).catch(()=>{});
}
export function markAttempt(s,automatic=false){
 if(!globalThis.runway||s.mode!=='journey'||s.status!=='playing')return;
 s.run??=crypto.randomUUID();
 if(automatic||(!s.hints&&s.assisted))s.auto=true;
 if(s.hintTurn!==undefined)s.hints=[...new Set([...(s.hints||[]),s.hintTurn])].slice(0,2);
 notifyPlay({level:s.level,...attemptData(s)});
}
