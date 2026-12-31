import {readAvatar} from './avatar-store.mjs';
import {activeItem} from './wardrobe-core.mjs';
import {language} from './locale.mjs';
import {chapters,journeyLevels,currentLevel} from './campaign.mjs';
import {milestones,starTargets,prizeLabels} from './stage-prizes.mjs';
import {itemById} from './avatar-data.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {isFor} from './menswear.mjs';
import {collectionGoal} from './member-wish.mjs';
const t=(ko,en)=>language==='en'?en:ko;

// One receipt per distinct free board. Replaying a seed or restoring a backup cannot farm XP.
export function freeTrack(wallet){
 const finishes=Object.values(wallet.claims).filter(r=>r.kind==='score').length;
 const titles=[t('루키','Rookie'),t('댄서','Dancer'),t('솔리스트','Soloist'),t('스타','Star'),t('헤드라이너','Headliner'),t('아이콘','Icon')];
 const gates=[0,1,3,7,15,30];
 const tier=gates.filter(n=>n<=finishes).length-1;
 const next=gates[tier+1]??(10*(1+Math.floor(finishes/10)));
 const name=titles[tier]+(finishes>=40?' '+Math.floor(finishes/10-2):'');
 return {finishes,name,next,tier};
}
export function freeBadge(wallet){
 const {name,next,finishes}=freeTrack(wallet);
 return name+' · '+finishes+'/'+next+t('판',' runs');
}

// Wishing is a preference, never a claim. Count only best stars or distinct
// required clears, including old areas finished before later levels shipped.
export function pinnedOutfit(progress,wallet){
 const item=itemById(wallet?.collection?.wish);
 if(!item?.reward||!isFor(item,wallet.body)||chosenPiece(wallet,item))return null;
 const chapter=chapters.find(c=>c.id===item.edition);
 if(!chapter)return null;
 const earned=milestones(chapter.id,progress);
 if(earned[item.reward])return {item,chapter,pinned:true,pending:true};
 const target=starTargets[item.reward];
 if(target)return {item,chapter,pinned:true,done:earned.stars,target,unit:'★'};
 const levels=item.reward==='top'&&progress.slots?.[chapter.lastLevel]?chapter.legacy:chapter.levelIds;
 return {item,chapter,pinned:true,done:levels.filter(i=>progress.records[i]).length,target:levels.length,unit:t('완주','Clear')};
}
export function nextOutfit(progress,id=currentLevel(progress),wallet){
 const chapter=chapters[journeyLevels[id-1]?.chapter];
 if(!chapter)return null;
 const pin=pinnedOutfit(progress,wallet);
 if(pin?.chapter===chapter&&!pin.pending)return pin;
 const m=milestones(chapter.id,progress);
 const labels=prizeLabels(chapter);
 // Count the best possible gain on each board just once. A replay of a
 // two-star board can add one star, even if it earns three this time.
 const gains=chapter.levelIds.map(i=>3-(progress.records[i]?.stars||0)).sort((a,b)=>b-a);
 // currentLevel preserves a boss that was in progress before the extra
 // stages were published. Its original clear still unlocks the top.
 const oldBoss=!!progress.slots?.[chapter.lastLevel];
 let nearest=null,fewest=Infinity;
 for(const key of Object.keys(labels)){
  if(m[key])continue;
  const item=itemById(chapter.id+'-'+key);
  if(!item)continue;
  const stars=starTargets[key];
  const levels=key==='top'&&oldBoss?chapter.legacy:chapter.levelIds;
  const target=stars||levels.length;
  const done=stars?m.stars:levels.filter(i=>progress.records[i]).length;
  let rounds=target-done;
  if(stars){
   let possible=done;
   rounds=0;
   while(possible<target&&rounds<gains.length)possible+=gains[rounds++];
   if(possible<target)continue;
  }
  // Display order breaks ties. A tie never displaces the first shoes.
  if(rounds>=fewest)continue;
  fewest=rounds;
  nearest={item,target,done,chapter,unit:stars?'★':t('완주','Clear')};
 }
 return nearest;
}
// A milestone can be complete before a player chooses the cut. Keep that
// decision within reach even when the next stop belongs to another region.
export function pendingOutfit(progress,wallet,id=currentLevel(progress)){
 const at=journeyLevels[id-1]?.chapter;
 const order=[chapters[at],...chapters.filter((_,i)=>i!==at)].filter(Boolean);
 for(const chapter of order){
  const m=milestones(chapter.id,progress);
  for(const key of Object.keys(prizeLabels(chapter))){
   if(!m[key])continue;
   const item=itemById(chapter.id+'-'+key);
   if(item&&!chosenPiece(wallet,item))return {item,chapter,pending:true};
  }
 }
 return null;
}
export function outfitLink(el,progress,id,wallet=readAvatar().value,offer){
 const home=el.id==='home-prize'&&globalThis.runway;
 // Never advertise an unverified local win as a claimable item.
 const confirmed=home&&{records:home.records,slots:progress.slots};
 const pin=confirmed&&pinnedOutfit(confirmed,wallet);
 const goal=home&&collectionGoal(wallet,confirmed);
 const next=pin||goal||offer||(home&&pendingOutfit(confirmed,wallet,id))||nextOutfit(progress,id,wallet);
 el.toggleAttribute('data-pinned',!!next?.pinned||!!goal&&next===goal);
 if(goal&&next===goal)el.dataset.wishKind=goal.kind;
 else delete el.dataset.wishKind;
 el.toggleAttribute('data-choose-ready',!!next?.pending);
 if(!next||next.pending)delete el.dataset.progress;
 el.hidden=!next;
 if(!next){el.removeAttribute('href');el.replaceChildren();return;}
 const {chapter,unit,done,target}=next;
 const item=next===goal?goal.item:activeItem(next.item,wallet);
 el.href='#avatar?item='+item.id;
 el.dataset.sample=item.id;
 const name=document.createElement('strong'),label=document.createElement('small'),amount=document.createElement('b');
 if(goal&&next===goal){
  el.href=goal.href;
  label.textContent=t('내 목표 · ','Goal · ')+goal.caption;
  name.textContent=goal.label+' ›';
  amount.textContent=goal.amount;
  el.replaceChildren(label,name,amount);
  return;
 }
 if(next.pending){
  el.href+='&choose=1&home=1';
  label.textContent=item.name;
  name.textContent=({shoes:t('신발','Shoes'),bottom:t('하의','Bottoms'),top:t('상의','Top')})[item.slot];
  amount.textContent=t('고르기 ›','Choose ›');
  el.replaceChildren(label,name,amount);
  return;
 }
 name.textContent=item.name+' ›';
 label.textContent=t('다음 의상 · 입어보기','Next look · Try on');
 if(home||el.id==='result-prize'){
  const left=target-done;
  el.dataset.progress=unit==='★'?'stars':'stages';
  label.textContent=(next.pinned?t('내 목표 · ','Goal · '):'')+(unit==='★'
   ?t('별 '+left+'개 더',left+' more '+(left===1?'star':'stars'))
   :t(left+'판 더 클리어',left+' more '+(left===1?'stage':'stages')))+(next.pinned?'':t(' · 입어보기',' · Try on'));
 }
 const labelUnit=home&&unit==='★'?t('지역 별','Stars'):unit;
 amount.textContent=labelUnit+' '+done+'/'+target;
 const track=document.createElement('span');
 track.className='outfit-track';
 track.style.setProperty('--fill',Math.round(done/target*100)+'%');
 el.style.setProperty('--ink',chapter.color);
 el.style.setProperty('--unfinished',(100-Math.round(done/target*100))+'%');
 el.replaceChildren(label,name,amount,track);
}
