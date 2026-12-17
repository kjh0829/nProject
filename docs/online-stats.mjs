// Opt-in coarse counters only. Never include names, URLs, free text or raw errors.
import {readAvatar} from './avatar-store.mjs';

export function observe(send,enabled){
 let wallet,started,timer,reported=false,stage;
 function count(kind,label='',amount=1){
  if(enabled()&&amount>0)send({event:'count',kind,label:String(label),amount:Math.min(100000,amount)});
 }
 function stop(){
  if(started)count('seconds','',Math.round((Date.now()-started)/1000));
  started=0;clearTimeout(timer);
 }
 function activity(){
  if(!enabled())return;
  started??=Date.now();if(!started)started=Date.now();
  clearTimeout(timer);timer=setTimeout(stop,30000);
 }
 window.addEventListener('teum-played-turn',({detail:d})=>{
  if(!enabled())return;
  activity();
  if(d.first&&d.mode==='journey')count(d.retry?'retry':'start',d.level);
  if(d.first&&d.mode==='quest')count('questStart',d.quest);
  // Record the decision before the finish animation, even if the player switches tabs.
  if(d.status!=='playing'){
   if(d.mode==='journey')count(d.status==='won'?'won':'lost',d.level);
   if(d.mode==='quest'&&d.status==='won')count('questWin',d.quest);
  }
  stage=d.mode==='journey'&&d.status==='playing'?d.level:null;
 });
 const leave=()=>{if(stage)count('leave',stage);stage=null;stop();};
 window.addEventListener('hashchange',leave);
 window.addEventListener('pagehide',leave);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 for(const event of ['teum-game-finished','star-finished'])window.addEventListener(event,({detail:d})=>{
  if(!enabled())return;
  stop();stage=null;
  count('play',d.mode);

 });
 window.addEventListener('teum-game-restored',()=>{wallet=undefined;});
 window.addEventListener('teum-avatar-changed',()=>{
  if(!enabled())return;
  const {value:v,writable}=readAvatar();
  if(!writable)return;
  if(wallet){
   count('earned','',v.earned-wallet.earned);
   count('spent','',v.spent-wallet.spent);
   for(const id of Object.keys(v.purchases))if(!Object.hasOwn(wallet.purchases,id)){
    count('buy',id);
    try{
     const time=Number(localStorage.getItem('star-since'));
     if(time>0){
      count('firstBuySeconds','',Math.max(1,Math.floor((Date.now()-time)/1000)));
      localStorage.removeItem('star-since');
     }
    }catch{}
   }
   for(const [slot,id] of Object.entries(v.equipped))if(id&&wallet.equipped[slot]!==id)count('wear',id);
  }
  wallet=v;
 });
 window.addEventListener('error',()=>{
  if(reported||!enabled())return;
  reported=true;
  const ua=navigator.userAgent;
  count('error',(/iPhone|iPad/.test(ua)?'ios':/Android/.test(ua)?'android':'other')+'-'+(/Chrome/.test(ua)?'chromium':/WebKit/.test(ua)?'webkit':'other'));
 });
 return ()=>{wallet=enabled()?readAvatar().value:null;stage=null;clearTimeout(timer);started=0;};
}
