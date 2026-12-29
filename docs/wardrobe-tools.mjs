import {mountDuo} from './runway-studio.mjs';
import {readAvatar,saveFair} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {currentFair,rewards} from './fair-core.mjs';
import {stageNumber} from './campaign.mjs';
import {styleCode,decodeStyle} from './style-code.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;
function make(tag,txt='',cls=''){
 const node=document.createElement(tag);
 node.className=cls;node.textContent=txt;
 return node;
}
function button(label,run){
 const el=make('button',label);
 el.type='button';el.onclick=run;
 return el;
}
export function mount(key,sheet){
 const sharing=key==='outfit-export';
 const host=document.getElementById(sharing?'code-tools':'fabric-controls');
 releaseAvatar(host);
 const note=make('p');note.setAttribute('role','status');
 const preview=make('div','','star-model');
 host.append(make('h3',sharing?t('코디 코드','Outfit code'):t('의상 색상·원단','Colors & fabrics')),note);
 sheet.addEventListener('close',()=>releaseAvatar(host),{once:true});
 const render=(value,style)=>{
  if(!sharing){
   host.dataset.fabric=style;
   host.dispatchEvent(new Event('change'));
   return;
  }
  host.append(preview);
  renderAvatar(preview,{...value,fair:{style}},{decorative:true});
 };
 if(sharing){
  mountDuo(sheet);
  note.textContent=t('외모·의상·염색·원단을 공유해요.','Share your look, dyes and fabric.');
  const code=make('input'),tools=make('div','','star-tools');
  code.placeholder=t('코드 붙여넣기','Paste a code');code.maxLength=260;
  code.setAttribute('aria-label',code.placeholder);
  const copy=button(t('내 코드 복사','Copy my code'),async()=>{
   code.value=styleCode(readAvatar().value);code.select();
   try{await navigator.clipboard.writeText(code.value);note.textContent=t('복사했어요.','Copied.');}
   catch{note.textContent=t('선택한 코드를 복사하세요.','Copy the selected code.');}
  });
  tools.append(code,copy,button(t('미리보기','Preview'),()=>{
   const v=decodeStyle(code.value);
   releaseAvatar(preview);preview.remove();
   if(!v){note.textContent=t('코드를 확인해 주세요.','Check the code.');return;}
   render(v,v.fair?.style||0);note.textContent=t('미리보기만 표시해요. 내 코디는 그대로예요.','Preview only. Your look is unchanged.');
  }));
  host.append(tools);return;
 }
 delete host.dataset.fabric;
 const w=readAvatar().value,f=currentFair(w);
 const flags=rewards(f,readJourney().value.records);
 const grid=make('div','','star-choices');
 const stage=stageNumber(80);
 const hints=['',t('계절 4판','4 seasonal clears'),t('별 3개 10판','10 triples'),t(stage+'번 별 3개','3★ on '+stage)];
 note.textContent=t('저장된 상의·하의·신발에 적용해요. 잠긴 색상은 미리 볼 수 있어요.','Applies to saved tops, bottoms and shoes. Preview locked colors.');
 host.append(grid);
 let busy=false;
 [t('원래 색','Original'),t('봄비','Rain'),t('석양','Dusk'),t('흑진주','Pearl')].forEach((label,id)=>{
  const unlocked=!id||!!(flags&(1<<(5+id)));
  const choice=button('',async()=>{
   if(busy)return;
   if(!unlocked){render(readAvatar().value,id);note.textContent=label+' · '+hints[id]+t(' 달성 시 해제',' to unlock');return;}
   busy=true;
   const res=await saveFair({type:'style',id});
   busy=false;
   if(!grid.isConnected)return;
   if(!res.ok){note.textContent=t('저장할 수 없어요.','Could not save.');return;}
   for(const [i,b] of [...grid.children].entries())b.setAttribute('aria-pressed',String(i===id));
   note.textContent=t('적용했어요.','Applied.');
   render(res.value,id);
  });
  const dot=make('i');dot.style.background=['#fff6ed','#3ba98f','#ee8056','#493773'][id];
  choice.append(dot,make('b',label),make('small',unlocked?'':hints[id]));
  choice.setAttribute('aria-pressed',String(f.style===id));
  grid.append(choice);
 });
}
