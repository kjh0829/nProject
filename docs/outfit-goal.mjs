import {language} from './locale.mjs';
import {stageEntry} from './stage-entry.mjs';
import {stageNumber,chapters} from './campaign.mjs';
import {currentModel,otherModel} from './runway-core.mjs';
import {itemById} from './avatar-data.mjs';
import {scenery} from './landscape.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {guardDialog} from './dialog-back.mjs';
import {focusRetry} from './solo-goals.mjs';
import {readJourney} from './journey-saves.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {prizeLabels} from './stage-prizes.mjs';

const t=(ko,en)=>language==='en'?en:ko;
function make(tag,cls,text=''){
 const el=document.createElement(tag);
 el.className=cls;el.textContent=text;
 return el;
}

// Borrow a garment on the canvas only. Switching the preview must not switch
// the member's model or record a selection, purchase or wardrobe edit.
export function showOutfitGoal(goal,opener){
 if(document.getElementById('tour-outfit-goal'))return;
 const {item,id,stars,target,from,to,limit}=goal,wallet=runway.value;
 const chapter=chapters.find(c=>c.id===item.edition);
 const dialog=make('dialog','');
 dialog.id='tour-outfit-goal';
 dialog.setAttribute('aria-labelledby','og-title');
 const head=make('div','og-head'),title=make('h2','',t('지역 의상 도전','Region reward')),close=make('button','og-close','×');
 title.id='og-title';
 close.type='button';
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const pairs=chapters.flatMap(c=>Object.keys(prizeLabels(c)).map(k=>c.id+'-'+k));
 const count=pairs.filter(key=>chosenPiece(wallet,{id:key})).length;
 if(count===pairs.length-1)title.textContent=t('마지막 지역 의상','Final outfit choice');
 head.append(title,make('small','',count+' / '+pairs.length+t(' 선택',' chosen')),close);
 const scene=make('div','og-scene'),art=make('div','og-model');
 scene.innerHTML=scenery(chapter.id,'og');
 scene.append(art,make('span','og-place',chapter.name),make('span','og-try',t('미리 입기','Try on')));
 const pair=make('div','og-cuts');
 const models=[currentModel(wallet),otherModel(wallet)].sort((a,b)=>a.body==='male'?1:-1);
 const choices=models.map(look=>itemById((look.body==='male'?'m-':'')+chapter.id+'-'+item.reward));
 function fit(index){
  const look=models[index],piece=choices[index];
  Array.from(pair.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
  const outfit={...look.equipped,[piece.slot]:piece.id};
  renderAvatar(art,{...look,fair:{style:look.fabric}},{outfit,pose:'wave',mini:false,floor:true,decorative:true});
 }
 choices.forEach((piece,i)=>{
  const button=make('button','');
  button.type='button';
  button.append(make('b','',i?t('남성복','Men'):t('여성복','Women')),make('span','',piece.name));
  button.onclick=()=>fit(i);
  pair.append(button);
 });
 const info=make('div','og-info'),line=make('div','og-line');
 const left=target-stars,needed=left-(to-from);
 line.append(make('b','','★ '+stars+' / '+target),make('b','',t('별 '+left+'개 더',left+' stars left')));
 const bar=make('progress','');
 bar.max=target;bar.value=stars;bar.setAttribute('aria-label',chapter.name);
 const hint=needed?t('이후 ★'+needed+' 더 필요',needed+' more after this'):t('달성 시 두 벌 중 하나 선택','Win to choose one');
 info.append(line,bar,make('p','','★'+from+' → ★'+to+' · '+hint));
 if(to===3&&chapter!==chapters[0])info.append(make('small','',t('별 3개는 힌트 한 수까지','3 stars · hint on at most one turn')));
 const entry=stageEntry(readJourney().value,id);
 const label=entry.remaining!=null?t('이어하기','Resume'):t('재도전','Retry');
 const stage=stageNumber(id);
 const start=make('a','og-start',t(stage+'번 '+label+' · '+limit+'수 이내 ›',label+' '+stage+' · ≤ '+limit+' moves ›'));
 start.href=entry.href;
 start.onclick=e=>{
  e.preventDefault();
  focusRetry(goal);
  location.replace(start.href);
  dialog.close();
 };
 dialog.append(head,scene,pair,info,start);
 document.body.append(dialog);
 const cleanup=()=>dialog.close();
 window.addEventListener('hashchange',cleanup);
 window.addEventListener('teum-avatar-changed',cleanup);
 dialog.onclose=()=>{
  window.removeEventListener('hashchange',cleanup);
  window.removeEventListener('teum-avatar-changed',cleanup);
  releaseAvatar(art);dialog.remove();
 };
 dialog.showModal();guardDialog(dialog,opener);
 fit(choices.findIndex(piece=>piece.id===item.id));
}
