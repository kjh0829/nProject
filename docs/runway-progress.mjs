import {readAvatar} from './avatar-store.mjs';
import {activeItem} from './wardrobe-core.mjs';
import {language} from './locale.mjs';
import {chapters,journeyLevels,currentLevel} from './campaign.mjs';
import {milestones,starTargets,prizeLabels} from './stage-prizes.mjs';
import {itemById} from './avatar-data.mjs';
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

export function nextOutfit(progress,id=currentLevel(progress)){
 const chapter=chapters[journeyLevels[id-1]?.chapter];
 if(!chapter)return null;
 const m=milestones(chapter.id,progress);
 const labels=prizeLabels(chapter);
 for(const key of ['shoe','skirt','top','gold','runway','spotlight']){
  if(!labels[key]||m[key])continue;
  const item=itemById(chapter.id+'-'+key);
  if(!item)continue;
  const target=starTargets[key]||chapter.levelIds.length;
  const done=starTargets[key]?m.stars:chapter.levelIds.filter(i=>progress.records[i]).length;
  return {item,target,done,chapter,unit:starTargets[key]?'★':t('완주','Clear')};
 }
 return null;
}
export function outfitLink(el,progress,id){
 const next=nextOutfit(progress,id);
 el.hidden=!next;
 if(!next){el.removeAttribute('href');el.replaceChildren();return;}
 const {chapter,unit,done,target}=next;
 const item=activeItem(next.item,readAvatar().value);
 el.href='#avatar?item='+item.id;
 el.dataset.sample=item.id;
 const name=document.createElement('strong'),label=document.createElement('small'),amount=document.createElement('b');
 name.textContent=item.name+' ›';
 label.textContent=t('다음 의상 · 입어보기','Next look · Try on');
 if(el.id==='result-prize'){
  const left=target-done;
  el.dataset.progress=unit==='★'?'stars':'stages';
  label.textContent=(unit==='★'
   ?t('별 '+left+'개 더',left+' more '+(left===1?'star':'stars'))
   :t(left+'판 더 클리어',left+' more '+(left===1?'stage':'stages')))+t(' · 입어보기',' · Try on');
 }
 amount.textContent=unit+' '+done+'/'+target;
 const track=document.createElement('span');
 track.className='outfit-track';
 track.style.setProperty('--fill',Math.round(done/target*100)+'%');
 el.style.setProperty('--ink',chapter.color);
 el.style.setProperty('--unfinished',(100-Math.round(done/target*100))+'%');
 el.replaceChildren(label,name,amount,track);
}
