import {language} from './locale.mjs';

// Original four-bar accompaniment. Only schedule one eighth note ahead;
// suspending a hidden tab cannot build a queue of overdue notes.
export function installMusic(){
 const key='teum-music-v1';
 const buttons=['puzzle-music','profile-music'].map(id=>document.getElementById(id));
 let audio,volume,timer,step=0,enabled=false;
 try{enabled=localStorage.getItem(key)==='on';}catch{}
 const melody=[12,null,16,19,21,null,19,null,16,14,12,null,7,null,9,11,
  12,null,19,null,16,19,21,24,23,null,19,14,16,null,14,null];
 function label(){
  for(const el of buttons){
   el.textContent=language==='en'?(enabled?'Music on':'Music off'):(enabled?'배경음악 켬':'배경음악 끔');
   el.setAttribute('aria-pressed',String(enabled));
  }
 }
 function note(n,time,amp,length,type){
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=type;
  osc.frequency.value=220*2**(n/12);
  gain.gain.setValueAtTime(.0001,time);
  gain.gain.exponentialRampToValueAtTime(amp,time+.022);
  gain.gain.exponentialRampToValueAtTime(.0001,time+length);
  osc.connect(gain);gain.connect(volume);
  osc.start(time);osc.stop(time+length+.02);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }
 function playing(){return enabled&&!document.hidden&&document.body.dataset.view==='challenge';}
 function tick(){
  if(!playing()){stop();return;}
  const boss=!!document.querySelector('#puzzle-board .guardian');
  const beat=boss ? .245 : .32,t=audio.currentTime+.025;
  const bass=(boss?[0,-2,-5,-7]:[0,-5,-3,-7])[Math.floor(step/8)];
  if(step%4===0)note(bass-12,t,.042,beat*3.6,'sine');
  if(step%2===1)note(bass+7,t,.009,beat*1.7,'triangle');
  let n=melody[step];
  if(n!==null){
   if(boss&&[16,21,23].includes(n))n--;
   note(n,t,.021,beat*2.8,'sine');
  }
  step=(step+1)%32;
  timer=setTimeout(tick,beat*1000);
 }
 function stop(){
  clearTimeout(timer);timer=null;
  if(audio){const old=audio;audio=volume=null;void old.close().catch(()=>{});}
 }
 function start(){
  if(!playing()||timer)return;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   audio=new Audio();volume=audio.createGain();volume.connect(audio.destination);
   const context=audio;
   void audio.resume().catch(()=>{if(audio===context)stop();});
   tick();
  }catch{stop();enabled=false;label();}
 }
 for(const el of buttons)el.onclick=()=>{
  enabled=!enabled;
  if(enabled)start();else stop();
  label();
  try{localStorage.setItem(key,enabled?'on':'off');}catch{}
 };
 for(const type of ['pointerup','keydown'])document.addEventListener(type,event=>{
  if(!buttons.includes(event.target))start();
 });
 window.addEventListener('storage',event=>{
  if(event.key===key||event.key===null){enabled=event.newValue==='on';if(!enabled)stop();label();}
 });
 window.addEventListener('hashchange',()=>{if(!playing())stop();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 window.addEventListener('pagehide',stop);
 label();
}
