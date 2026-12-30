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
import {journeyLevels,stageNumber} from './campaign.mjs';
import {stageEntry} from './stage-entry.mjs';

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
export function earningOptions(value,progress,run,slots,need=0){
 const choices=slots.filter(s=>s.writable&&!s.paid).map(s=>{
  const c=questConfig(s.id,s.hour);
  const action=s.completedAt?msg('보상 받기'):s.run?.state.status==='lost'?msg('재도전'):s.run?.state.turns.length?msg('이어하기'):c.name;
  return {piece:c.color,label:msg('퀘스트 {0}',s.id),detail:action,amount:c.points,
   href:'#challenge?quest='+s.id+(s.run?.state.status==='lost'?'&retry=1':'')};
 });
 const next=unlockedLevel(progress);
 if(journeyLevels[next-1]&&!progress.records[next]&&!value.claims['journey:'+next]){
  choices.push({label:msg('스테이지 {0}',stageNumber(next)),detail:msg('첫 클리어'),amount:80,href:stageEntry(progress,next).href});
 }
 choices.push({label:msg('자유 플레이'),detail:run?.status==='playing'&&run.turns.length?msg('{0}수 남음',run.moves):msg('실패 없이 20수'),amount:40,repeat:true,href:freePlayLink(run)});
 // Prefer a single sufficient reward, then the largest available amount.
 const rank=c=>c.amount>=need?c.amount:200-c.amount;
 return choices.sort((a,b)=>rank(a)-rank(b));
}
// Each unpaid quest and the next first clear can be used once. The small
// bounded set lets us prefer fewer wins, then the smallest excess reward.
export function earningPlan(choices,need){
 if(!(need>0))return [];
 const unique=choices.filter(c=>!c.repeat);
 let plans=[{steps:[],sum:0}];
 for(const option of unique){
  plans=plans.concat(plans.map(p=>({steps:[...p.steps,option],sum:p.sum+option.amount})));
 }
 const best=plans.filter(p=>p.sum>=need).sort((a,b)=>a.steps.length-b.steps.length||a.sum-b.sum)[0];
 if(best)return best.steps;
 const repeat=choices.find(c=>c.repeat);
 return repeat?[{...repeat,rounds:Math.ceil(need/repeat.amount)}]:[];
}
export function earningLabel(now=Date.now()){
 const available=questIds.some(id=>{
  const slot=readQuest(id,now);
  return slot.writable&&!slot.paid;
 });
 return available?msg('퀘스트로 모으기 →'):msg('포인트 모으기');
}
export function openEarnings(patch=null){
 const modal=document.getElementById('earn-dialog');
 const body=modal.querySelector('.sheet-content');
 const now=Date.now(),wallet=readAvatar(),v=wallet.value;
 const cost=patch?outfitPrice(v,patch):0;
 const need=Math.max(0,cost-avatarBalance(v));
 const slots=questIds.map(id=>readQuest(id,now));
 const journey=readJourney(),score=readScore();
 const choices=earningOptions(v,journey.value,score.value.run?.state,slots,need);
 body.replaceChildren();
 const header=document.createElement('p');
 const parts=patch?Object.values(patch).map(itemById).filter(i=>i&&!owns(v.owned,i.id)).map(i=>i.name):[];
 header.textContent=need?parts.join(' + ')+' · '+msg('{0} P 부족',need):msg('보유 {0} P',avatarBalance(v));
 body.append(header);
 if(!wallet.writable||!journey.writable||!score.writable||slots.some(s=>!s.writable&&!s.paid)){
  const alert=document.createElement('p');
  alert.textContent=msg('저장을 확인할 수 없어요. 브라우저 저장 공간과 설정을 확인해 주세요.');
  body.append(alert);
 }
 const available=choices.filter(c=>wallet.writable&&(c.repeat?score.writable:c.href.includes('quest=')||journey.writable));
 const plan=earningPlan(available,need);
 const first=plan[0];
 if(first){
  const guide=document.createElement('section');
  guide.className='earn-plan';
  const title=document.createElement('strong'),bar=document.createElement('span');
  const total=plan.reduce((sum,c)=>sum+c.amount*(c.rounds||1),0);
  title.textContent=first.repeat?msg('자유 플레이 {0}판이면 최소 {1} P',first.rounds,total):
    (language==='en'?'Suggested rewards':'추천 보상')+' · +'+total+' P';
  guide.append(title);
  if(plan.length>1){
   bar.className='earn-split';
   for(const c of plan){
    const part=document.createElement('span');
    part.textContent=(c.href.includes('quest=')?c.label:c.detail)+' +'+c.amount;
    part.style.flexGrow=c.amount;
    bar.append(part);
   }
   guide.append(bar);
  }
  body.append(guide);
 }
 const ordered=first?[...plan,...available.filter(c=>!plan.some(step=>step.href===c.href))]:available;
 for(const option of ordered){
  const link=document.createElement('a');
  link.className='earn-option';
  link.href=option.href;
  if(option.piece!==undefined)link.innerHTML=pieceArt(option.piece);
  else link.style.setProperty('--at',option.repeat?'var(--rp-dice)':'var(--rp-flag)');
  const copy=document.createElement('span'),sub=document.createElement('small'),amount=document.createElement('b');
  copy.textContent=option.label;
  sub.textContent=option.repeat&&need&&!first?.repeat?
   msg('자유 플레이 {0}판이면 최소 {1} P',Math.ceil(need/option.amount),Math.ceil(need/option.amount)*option.amount):option.detail;
  copy.append(sub);
  amount.textContent=option.repeat?'+40–80 P →':'+'+option.amount+' P →';
  link.append(copy,amount);
  link.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(Date.now()>=nextHour(now)){e.preventDefault();openEarnings(patch);return;}
   if(patch)rememberPreview(patch);
   modal.close();
  };
  body.append(link);
 }
 if(slots.some(s=>s.paid)){
  const note=document.createElement('p');
  note.textContent=msg('완료한 퀘스트는 다음 정각에 바뀌어요.');
  body.append(note);
 }
 if(!patch){
  const shop=document.createElement('a');shop.href='#avatar?view=shop';shop.textContent=msg('상점 열기 →');
  shop.className='panel-icon earn-shop';
  shop.onclick=()=>modal.close();body.append(shop);
 }
 if(!modal.open){
  const opener=document.activeElement;
  modal.showModal();
  if(globalThis.runway)guardDialog(modal,opener?.matches('button,a')?opener:document.querySelector('.player-coins'));
 }
}
