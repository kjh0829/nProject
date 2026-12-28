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

const queue=new Map();
function presentAwards(){
 if(!queue.size||document.body.dataset.view!=='challenge')return;
 const result=document.querySelector('.puzzle-finale[open] #puzzle-result:not([hidden])');
 if(!result)return;
 const list=[...queue.values()];
 let line=result.querySelector('.result-awards');
 if(!line){
  line=document.createElement('p');line.className='result-awards';line.setAttribute('role','status');
  const more=result.querySelector('.round-more');
  if(more)more.prepend(line);else result.querySelector('.result-actions').before(line);
 }
 line.textContent='✦ '+list[0].name+(list.length>1?' +'+(list.length-1):'')+' · +'+list.length*awardXP+' XP';
}
const finale=document.querySelector('.puzzle-finale');
if(finale){
 new MutationObserver(presentAwards).observe(finale,{attributes:true,attributeFilter:['open']});
 finale.addEventListener('close',()=>{queue.clear();document.querySelector('.result-awards')?.remove();});
}
window.addEventListener('hashchange',()=>{queue.clear();document.querySelector('.result-awards')?.remove();note.hidden=true;});
function notify(awards){
 if(!active()){link.dataset.earned='';latestGroup=awards[0].group;}
 if(document.body.dataset.view==='challenge'){
  for(const award of awards)queue.set(award.id,award);
  presentAwards();return;
 }
 // A modal is in the top layer. Keep the status inside it until it closes.
 const modal=document.querySelector('dialog[open]');
 const place=()=>{
  const wallet=document.body.dataset.view==='avatar'&&document.querySelector('#avatar .avatar-wallet');
  const rewards=document.body.dataset.view==='home'&&document.documentElement.classList.contains('illustrated')&&document.getElementById('star-open');
  if(rewards)rewards.querySelector('#star-note').after(note);
  else (wallet||document.body).append(note);
 };
 note.dataset.gain='✦ +'+awards.length*awardXP+' XP';
 if(modal){
  modal.append(note);
  modal.addEventListener('close',()=>{if(note.parentNode===modal)place();},{once:true});
 }else place();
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
  // The automatic home check-in already reports its points.
  const notices=unlocked.filter(a=>document.body.dataset.view!=='home'||!a.id.startsWith('days-'));
  if(notices.length)notify(notices);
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
 document.querySelector('.profile-options').hidden=open;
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
window.addEventListener('runway-profile',refresh);
settings.onclick=()=>{location.hash='read';};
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
