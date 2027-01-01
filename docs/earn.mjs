import {guardDialog} from './dialog-back.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {language,msg} from './locale.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {readAvatar} from './avatar-store.mjs';
import {outfitPrice} from './collection-core.mjs';
import {owns,itemById,avatarSlots} from './avatar-data.mjs';
import {questIds,questConfig,nextHour} from './quest-data.mjs';
import {readQuest} from './quest-saves.mjs';
import {readScore} from './score-saves.mjs';
import {readJourney,unlockedLevel} from './journey-saves.mjs';
import {order,stageNumber} from './campaign.mjs';
import {stageEntry} from './stage-entry.mjs';
import {boxPrice,boxState,boxGoal} from './theme-boxes.mjs';

// Carry only the intended item and the chosen activity. Never persist a
// price, candidate list or authorisation to spend. Storage is member scoped.
const boxKey='teum-box-return-v1';
let boxTrip;
function activity(hash){
 const [page,query]=hash.split('?');
 const p=new URLSearchParams(query);
 if(page==='#hub'&&p.get('tab')==='rewards')return 'rewards';
 if(page!=='#challenge')return null;
 if(p.get('journey'))return 'journey:'+p.get('journey');
 if(p.get('quest'))return 'quest:'+p.get('quest');
 return p.get('mode')==='score'?'score':null;
}
export function rememberBox(id,href){
 boxTrip=id?{id,activity:activity(href),at:Date.now()}:null;
 try{if(boxTrip)sessionStorage.setItem(boxKey,JSON.stringify(boxTrip));else sessionStorage.removeItem(boxKey);}catch{}
}
globalThis.window?.addEventListener('teum-game-restored',()=>rememberBox(null));
export function boxTarget(value,progress,id){
 const item=itemById(id);
 if(!item||(!item.reward&&!item.box))return null;
 const state=boxState(value,progress,item.box||item.edition);
 if(!state?.pool.some(i=>i.id===item.id))return null;
 const owned=value.owned.includes(item.id);
 const goal=boxGoal(value,progress,id);
 const freePath=goal&&goal.freeReady>=goal.need;
 const cost=owned||state.free||!state.draw.length||state.canPick||freePath?0:boxPrice;
 return {item,owned,cost,shortage:Math.max(0,cost-avatarBalance(value)),
  href:'#avatar?boxGoal='+encodeURIComponent(item.id)+'&boxReturn=1'};
}
export function recalledBox(){
 const member=globalThis.runway;
 if(!member)return null;
 let save=boxTrip;
 try{save??=JSON.parse(sessionStorage.getItem(boxKey));}catch{}
 const now=Date.now();
 if(!save?.activity||!Number.isFinite(save.at)||save.at>now||now-save.at>3600000||
  save.activity!==activity(location.hash))return null;
 return boxTarget(member.value,{records:member.records},save.id);
}

const key='teum-fitting-return-v1';
let pending;
globalThis.window?.addEventListener('teum-game-restored',()=>rememberPreview(null));
export function rememberPreview(patch){
 pending=patch?{patch,at:Date.now(),origin:location.hash}:null;
 try{if(pending)sessionStorage.setItem(key,JSON.stringify(pending));else sessionStorage.removeItem(key);}catch{}
}
export function recalledPreview(value){
 let save=pending;
 try{save??=JSON.parse(sessionStorage.getItem(key));}catch{}
 if(!save||!Number.isFinite(save.at)||Date.now()-save.at>3600000||!save.patch||typeof save.patch!=='object')return null;
 if(!Object.keys(save.patch).every(k=>avatarSlots.some(s=>s.id===k)))return null;
 const cost=outfitPrice(value,save.patch);
 if(cost===null||!Object.keys(save.patch).some(k=>value.equipped[k]!==save.patch[k]))return null;
 return {origin:save.origin,patch:save.patch,shortage:cost-avatarBalance(value)};
}
export const freePlayLink=state=>'#challenge?mode=score'+(state?.status==='won'?'&round=new':'');
const t=(ko,en)=>language==='en'?en:ko;
// The repeatable 20-move game alone pays 40–80 P. No unopened boxes,
// unconfirmed mission rewards or one-time bonuses are assumed here.
export function freePlayRange(need){
 if(!(need>0))return '';
 const min=Math.ceil(need/80),max=Math.ceil(need/40);
 const range=min===max?String(max):min+t('~','–')+max;
 return range+t('판',max===1?' round':' rounds');
}
const firstClear=80;
// Use stable level IDs, including playable extra stops in older regions.
// A pending local win and a server receipt both exclude a new payout.
export function journeyIncome(value,progress,need){
 const active=unlockedLevel(progress);
 const fresh=order.filter(id=>!progress.records[id]&&!value.claims['journey:'+id]);
 const id=fresh.includes(active)?active:fresh.find(id=>stageNumber(id)<=stageNumber(active));
 if(!id)return null;
 const wins=Math.min(fresh.length,Math.ceil(Math.max(0,need)/firstClear));
 return {id,href:stageEntry({...progress,slots:progress.slots||{}},id).href,
  remaining:fresh.length,wins,covered:wins*firstClear>=need};
}
export function earningOptions(value,progress,run,slots,need=0){
 const choices=slots.filter(s=>s.writable&&!s.paid).map(s=>{
  const c=questConfig(s.id,s.hour);
  const action=s.completedAt?msg('보상 받기'):s.run?.state.status==='lost'?msg('재도전'):s.run?.state.turns.length?msg('이어하기'):c.name;
  return {piece:c.color,label:msg('퀘스트 {0}',s.id),detail:action,amount:c.points,ready:!!s.completedAt,
   href:'#challenge?quest='+s.id+(s.run?.state.status==='lost'?'&retry=1':'')};
 });
 const tour=journeyIncome(value,progress,need);
 if(tour)choices.push({label:msg('스테이지 {0}',stageNumber(tour.id)),detail:msg('첫 클리어'),
  amount:firstClear,href:tour.href,remaining:tour.remaining});
 choices.push({label:msg('자유 플레이'),detail:run?.status==='playing'&&run.turns.length?msg('{0}수 남음',run.moves):msg('실패 없이 20수'),amount:40,repeat:true,href:freePlayLink(run)});
 // Prefer a single sufficient reward, then the largest available amount.
 const rank=c=>c.amount>=need?c.amount:200-c.amount;
 return choices.sort((a,b)=>rank(a)-rank(b));
}
// Claim earned points first. Compare the eight possible sets of hourly
// quests and fill each shortfall with the fewest remaining fresh wins, then
// the guaranteed minimum for repeatable free play. Avoid listing locked URLs.
export function earningPlan(choices,need){
 if(!(need>0))return [];
 const ready=[];
 for(const c of choices.filter(c=>c.ready).sort((a,b)=>b.amount-a.amount)){
  ready.push(c);
  need-=c.amount;
  if(need<=0)return ready;
 }
 const tour=choices.find(c=>c.remaining>0);
 const repeat=choices.find(c=>c.repeat);
 let groups=[[]];
 for(const c of choices.filter(c=>!c.ready&&!c.repeat&&!c.remaining)){
  groups=groups.concat(groups.map(group=>[...group,c]));
 }
 const candidates=[];
 for(const steps of groups){
  let left=need-steps.reduce((sum,c)=>sum+c.amount,0);
  let games=steps.length;
  for(const option of [tour,repeat]){
   if(!option||left<=0)continue;
   const rounds=Math.min(option.remaining??Infinity,Math.ceil(left/option.amount));
   const step={...option,rounds};
   if(option===tour)steps.unshift(step);else steps.push(step);
   games+=rounds;
   left-=rounds*option.amount;
  }
  if(left<=0)candidates.push({steps,games,extra:-left});
 }
 // When tied, favour a short quest over 20 moves and avoid extra detours.
 const repeats=plan=>plan.steps.find(c=>c.repeat)?.rounds||0;
 candidates.sort((a,b)=>a.games-b.games||repeats(a)-repeats(b)||a.steps.length-b.steps.length||a.extra-b.extra);
 return candidates.length?[...ready,...candidates[0].steps]:[];
}
export function earningLabel(now=Date.now()){
 const available=questIds.some(id=>{
  const slot=readQuest(id,now);
  return slot.writable&&!slot.paid;
 });
 return available?msg('퀘스트로 모으기 →'):msg('포인트 모으기');
}
function planSummary(steps){
 const section=document.createElement('section');
 section.className='earn-plan';
 const heading=document.createElement('strong');
 const ready=steps.reduce((sum,c)=>sum+(c.ready?c.amount:0),0);
 const games=steps.filter(c=>!c.ready);
 const total=steps.reduce((sum,c)=>sum+c.amount*(c.rounds||1),0);
 const descriptions=games.map(c=>c.remaining?t('새 스테이지 '+c.rounds+'판 성공',c.rounds+' first clear'+(c.rounds>1?'s':'')):
  c.repeat?t('자유 '+c.rounds+'판',c.rounds+' free play'+(c.rounds>1?'s':'')):c.label);
 if(ready)descriptions.unshift(t('미수령 ','Unclaimed ')+ready+' P');
 heading.textContent=descriptions.join(' + ');
 const points=document.createElement('span');
 points.textContent=(games.some(c=>c.repeat)?t('최소 ','Min. '):'')+'+'+total+' P';
 section.append(heading,points);
 return section;
}

let opened=0;
export async function openEarnings(patch=null,boxId=null){
 const modal=document.getElementById('earn-dialog');
 const body=modal.querySelector('.sheet-content');
 const member=globalThis.runway;
 const ticket=++opened;
 if(!modal.open){
  const opener=document.activeElement;
  modal.showModal();
  if(member)guardDialog(modal,opener?.matches('button,a')?opener:document.querySelector('.player-coins'));
 }
 modal.scrollTop=0;
 let ready=0;
 if(member){
  const loading=document.createElement('p');
  loading.setAttribute('role','status');
  loading.textContent=t('받을 수 있는 보상 확인 중…','Checking rewards…');
  body.replaceChildren(loading);
  // A slow rewards lookup shouldn't block access to the puzzles. Leave
  // the shared refresh running for the home badge and a later visit.
  let timer;
  try{
   ready=await Promise.race([
    import('./club.mjs').then(club=>club.readyPoints()),
    new Promise(resolve=>{timer=setTimeout(resolve,1800,null);})
   ]);
  }catch{ready=null;}finally{clearTimeout(timer);}
  if(!modal.open||ticket!==opened||member!==globalThis.runway)return;
 }
 const revision=member?.rev;
 const now=Date.now(),wallet=readAvatar(),v=wallet.value;
 const box=boxId&&boxTarget(v,member?{records:member.records}:readJourney().value,boxId);
 const cost=box?box.cost:patch?outfitPrice(v,patch):0;
 const need=cost===null?0:Math.max(0,cost-avatarBalance(v));
 const slots=questIds.map(id=>readQuest(id,now));
 const journey=readJourney(),score=readScore();
 const choices=earningOptions(v,journey.value,score.value.run?.state,slots,need);
 body.replaceChildren();
 const header=document.createElement('p');
 const parts=patch?Object.values(patch).map(itemById).filter(i=>i&&!owns(v.owned,i.id)).map(i=>i.name):[];
 header.textContent=cost===null?t('현재 구매할 수 없는 코디예요.','This look is unavailable.'):
  need?parts.join(' + ')+' · '+msg('{0} P 부족',need):msg('보유 {0} P',avatarBalance(v));
 body.append(header);
 if(box){
  const back=document.createElement('a');
  back.className='earn-box-back';
  back.href=box.href;
  back.textContent=box.item.name+' · '+t('상자로 ›','Back to box ›');
  back.onclick=e=>{
   modal.close();
   if(location.hash===box.href){
    e.preventDefault();window.dispatchEvent(new CustomEvent('teum-box',{detail:box.item}));
   }
  };
  header.replaceChildren(back);
  header.append(need?t('개봉 '+cost+' P · '+need+' P 더 필요',cost+' P draw · '+need+' P short'):
   box.owned?t('이미 보유한 의상','Already owned'):t('상자에서 다시 확인','Review the box'));
  if(!need)return;
 }
 if(!wallet.writable||!journey.writable||!score.writable||slots.some(s=>!s.writable&&!s.paid)){
  const alert=document.createElement('p');
  alert.textContent=msg('저장을 확인할 수 없어요. 브라우저 저장 공간과 설정을 확인해 주세요.');
  body.append(alert);
 }
 if(ready===null){
  const note=document.createElement('p');
  note.textContent=t('보상함 확인 전 · 최근 가격 기준','Last known prices · rewards not checked');
  body.append(note);
 }
 const available=choices.filter(c=>wallet.writable&&(c.repeat?score.writable:c.href.includes('quest=')||journey.writable));
 if(ready>0&&wallet.writable)available.unshift({label:t('보상함','Rewards'),ready:true,detail:t('모두 받기 가능','Ready to claim'),
   amount:ready,href:'#hub?tab=rewards',inbox:true});
 const plan=earningPlan(available,need);
 if(plan.length)body.append(planSummary(plan));
 const ordered=[...plan,...available.filter(c=>!plan.some(step=>step.href===c.href))];
 for(const option of ordered){
  const link=document.createElement('a');
  link.className='earn-option';
  link.href=option.href;
  if(option.piece!==undefined)link.innerHTML=pieceArt(option.piece);
  else link.style.setProperty('--at',option.repeat?'var(--rp-dice)':option.inbox?'var(--rp-gift)':'var(--rp-flag)');
  const copy=document.createElement('span'),sub=document.createElement('small'),amount=document.createElement('b');
  copy.textContent=option.label;
  const count=Math.ceil(need/option.amount);
  sub.textContent=option.repeat&&need?
   t('최소 보상으로 '+count+'판',count+(count===1?' round':' rounds')+' at min. pay'):option.detail;
  copy.append(sub);
  amount.textContent=option.repeat?'+40–80 P →':'+'+option.amount+' P →';
  link.append(copy,amount);
  link.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(Date.now()>=nextHour(now)||member?.rev!==revision||patch&&outfitPrice(readAvatar().value,patch)!==cost){
    e.preventDefault();openEarnings(patch,boxId);return;
   }
   rememberBox(box?.item.id,option.href);
   if(patch&&cost!==null)rememberPreview(patch);
   modal.close();
  };
  body.append(link);
 }
 if(slots.some(s=>s.paid)){
  const note=document.createElement('p');
  note.textContent=msg('완료한 퀘스트는 다음 정각에 바뀌어요.');
  body.append(note);
 }
 if(!patch&&!box){
  const shop=document.createElement('a');shop.href='#avatar?view=shop';shop.textContent=msg('상점 열기 →');
  shop.className='panel-icon earn-shop';
  shop.onclick=()=>modal.close();body.append(shop);
 }
}
