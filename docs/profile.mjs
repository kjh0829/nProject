import {snapshot,updateProfile,PROFILE_KEY} from './profile-store.mjs';
import {text,awardXP} from './profile-core.mjs';
import {AVATAR_KEY} from './avatar-store.mjs';
import {SCORE_KEY} from './score-saves.mjs';
import {JOURNEY_KEY} from './journey-saves.mjs';
import {msg} from './locale.mjs';

const hub=document.querySelector('#player-profile'),link=document.querySelector('.profile-link');
const note=document.getElementById('award-note'),settings=document.getElementById('open-settings');
const active=()=>location.hash==='#read?profile=1';
let latestGroup,model=snapshot(),view,loading,refreshTimer,noticeTimer,writeFailed=false;

function notify(awards){
 if(!active()){link.dataset.earned='';latestGroup=awards[0].group;}
 // A modal is in the top layer. Keep the status inside it until it closes.
 const modal=document.querySelector('dialog[open]');
 if(modal){
  modal.append(note);
  modal.addEventListener('close',()=>{if(note.parentNode===modal)document.body.append(note);},{once:true});
 }else document.body.append(note);
 note.textContent='✦ '+text('업적 달성','Achievement')+' · '+awards[0].name+
  (awards.length>1?' +'+(awards.length-1):'')+'  +'+awards.length*awardXP+' XP';
 note.hidden=false;
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>{note.hidden=true;},2800);
}
function refresh(){
 clearTimeout(refreshTimer);
 const next=snapshot();
 if(model.complete&&model.writable&&next.complete&&next.writable){
  const prior=new Set(model.earned.map(a=>a.id));
  const unlocked=next.earned.filter(a=>!prior.has(a.id));
  if(unlocked.length)notify(unlocked);
 }
 model=next;
 if(active()&&view){view.render(model,writeFailed,latestGroup);latestGroup=undefined;}
}
function schedule(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,100);}
async function navigate(){
 const open=active();
 document.getElementById('record-hub-heading').textContent=open?msg('내 프로필'):msg('내 기록과 설정');
 document.getElementById('open-pass').hidden=open;
 settings.hidden=!open;
 hub.hidden=!open;
 if(!open){view?.leave();return;}
 delete link.dataset.earned;
 if(!view){
  hub.textContent=text('프로필을 불러오는 중…','Loading profile…');
  try{
   loading??=import('./profile-view.mjs');
   const module=await loading;
   if(!active())return;
   view??=module.mount(hub);
  }catch{
   loading=null;
   hub.textContent=text('프로필을 열지 못했어요. 새로고침해 주세요.','Please reload to open your profile.');
   return;
  }
 }
 refresh();
}
settings.onclick=()=>{const button=document.getElementById('profile-sound');button.scrollIntoView({block:'center'});button.focus({preventScroll:true});};
window.addEventListener('teum-played-turn',async({detail})=>{
 if(detail.chain<=model.profile.chain&&detail.points<=model.profile.turnBest)return;
 writeFailed=!await updateProfile({type:'turn',chain:detail.chain,points:detail.points});
});
window.addEventListener('hashchange',navigate);
window.addEventListener('pageshow',refresh);
window.addEventListener('teum-game-restored',()=>{
 // Restored milestones form a new baseline, not a batch of new awards.
 clearTimeout(refreshTimer);clearTimeout(noticeTimer);
 latestGroup=undefined;delete link.dataset.earned;note.hidden=true;writeFailed=false;
 model=snapshot();
 if(active()&&view){view.leave();view.render(model,false);}
});
window.addEventListener('teum-profile-changed',refresh);
for(const event of ['teum-avatar-changed','teum-journey-saved','teum-run-saved'])window.addEventListener(event,schedule);
window.addEventListener('storage',e=>{
 if([null,PROFILE_KEY,JOURNEY_KEY,SCORE_KEY,AVATAR_KEY].includes(e.key))refresh();
});
void navigate();
