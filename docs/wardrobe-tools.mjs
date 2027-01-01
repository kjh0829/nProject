import {mountDuo} from './runway-studio.mjs';
import {readAvatar,saveFair} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {currentFair,rewards} from './fair-core.mjs';
import {stageNumber} from './campaign.mjs';
import {styleCode,decodeStyle} from './style-code.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {language} from './locale.mjs';
import {sameDyes,verifyColors} from './mix-room.mjs';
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
 mountFabric(host,note,sheet);
}

function mountFabric(host,note,sheet){
 const flags=rewards(currentFair(readAvatar().value),readJourney().value.records);
 const grid=make('div','','star-choices');
 const stage=stageNumber(80);
 const hints=['',t('계절 4판','4 seasonal clears'),t('별 3개 10판','10 triples'),t(stage+'번 별 3개','3★ on '+stage)];
 const labels=[t('원래 색','Original'),t('봄비','Rain'),t('석양','Dusk'),t('흑진주','Pearl')];
 const unlocked=id=>!id||!!(flags&(1<<(5+id)));
 const snapshot=()=>{
  const v=readAvatar().value;
  return {owner:globalThis.runway?.owner,body:v.body||'female',style:v.fair?.style||0,dyes:{...v.dyes}};
 };
 const matches=(a,b)=>a.owner===b.owner&&a.body===b.body&&a.style===b.style&&sameDyes(a.dyes,b.dyes);
 let base=snapshot(),selected=base.style,undo=null,pending=null,busy=false;
 const actions=make('div','','fabric-actions');
 const cancel=button(t('취소','Cancel'),()=>preview(base.style));
 const apply=button('',commit);
 apply.id='fabric-apply';
 actions.append(cancel,apply);host.append(grid,actions);
 labels.forEach((label,id)=>{
  const choice=button('',()=>preview(id));
  const dot=make('i');dot.style.background=['#fff6ed','#3ba98f','#ee8056','#493773'][id];
  choice.append(dot,make('b',label),make('small',unlocked(id)?'':hints[id]));
  grid.append(choice);
 });
 function preview(id,message){
  selected=id;
  const different=id!==base.style;
  for(const [i,b] of [...grid.children].entries())b.setAttribute('aria-pressed',String(i===id));
  if(different)host.dataset.fabric=id;
  else delete host.dataset.fabric;
  cancel.hidden=!different;
  apply.hidden=different?!unlocked(id):!undo;
  apply.textContent=different?t('원단 적용','Apply fabric'):t('변경 전으로 되돌리기','Undo fabric change');
  note.textContent=message||(!different?t('원단을 선택하면 미리 볼 수 있어요.','Pick a fabric to preview.'):
   !unlocked(id)?labels[id]+' · '+hints[id]+t(' 달성 시 해제',' to unlock'):
   t('적용하면 상의·하의·신발 염색이 바뀌어요.','Replaces top, bottom and shoe dyes.'));
  host.dispatchEvent(new Event('change'));
 }
 function refresh(){
  if(busy||pending)return;
  const next=snapshot();
  if(matches(base,next))return;
  base=next;undo=null;preview(base.style);
 }
 host.addEventListener('fabric-refresh',refresh);
 sheet.addEventListener('close',()=>host.removeEventListener('fabric-refresh',refresh),{once:true});
 async function commit(){
  if(busy)return;
  if(!pending&&!matches(base,snapshot())){refresh();return;}
  const reverting=selected===base.style;
  const {top,bottom,shoes,...keep}=base.dyes;
  const expected=reverting?undo:{...base,style:selected,dyes:keep};
  if(!expected)return;
  busy=grid.inert=apply.disabled=cancel.disabled=true;
  let ok=null;
  if(!pending){
   note.textContent=t('저장 중…','Saving…');
   const action={type:'style',id:expected.style};
   if(reverting)action.restoreDyes=expected.dyes;
   try{
    const result=await saveFair(action);
    if(result.reason!=='pending')ok=result.ok;
   }catch{}
  }
  if(ok===null){
   note.textContent=t('저장 여부 확인 중…','Checking save…');
   ok=await verifyColors(expected);
  }
  if(!grid.isConnected)return;
  busy=apply.disabled=false;
  pending=ok===null;
  if(pending){
   apply.textContent=t('다시 확인','Check again');
   note.textContent=t('저장 여부를 확인하지 못했어요.','Save unconfirmed.');
   return;
  }
  grid.inert=cancel.disabled=false;
  const next=snapshot();
  ok=ok&&matches(expected,next);
  undo=ok&&!reverting?base:null;
  base=next;
  preview(next.style,!ok?t('현재 원단과 색상을 확인해 주세요.','Review the current fabric and dyes.'):
   reverting?t('이전 원단과 염색을 복원했어요.','Restored fabric and dyes.'):t('원단을 적용했어요.','Fabric applied.'));
 }
 preview(base.style);
}
