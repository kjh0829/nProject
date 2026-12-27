import {prizeLight} from './prize-light.mjs';
import {language} from './locale.mjs';
import {currentModel,otherModel} from './runway-core.mjs';
import {activeItem} from './wardrobe-core.mjs';
import {garmentSlots,isFor} from './menswear.mjs';
import {itemById} from './avatar-data.mjs';
import {choiceKey} from './outfit-choices.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const t=(ko,en)=>language==='en'?en:ko;
const captions={female:t('여성복','Women'),male:t('남성복','Men')};
const slots={top:t('상의','Top'),bottom:t('하의','Bottom'),shoes:t('신발','Shoes')};
function el(tag,copy='',cls=''){
 const n=document.createElement(tag);
 n.className=cls;n.textContent=copy;
 if(tag==='button')n.type='button';
 return n;
}
const dialog=el('dialog');
dialog.id='reward-choice';
dialog.setAttribute('aria-labelledby','choice-heading');
document.body.append(dialog);
for(const event of ['hashchange','teum-game-restored'])window.addEventListener(event,()=>dialog.close());
dialog.onclose=()=>releaseAvatar(dialog);

// Only successful receipts reach this transient stage. Render separate looks
// for mixed claims without changing the selected model or saved outfit.
let dismissLook;
export function showPrizeLook(value,pieces){
 dismissLook?.();
 if(document.body.dataset.view!=='avatar'||!pieces.length)return;
 const show=el('div','','reward-runway');
 show.setAttribute('aria-hidden','true');
 const stage=el('div','','reward-lineup');
 show.append(stage,el('b',t('✦ 옷장에 담았어요','✦ In your closet')));
 document.querySelector('#avatar .avatar-room').append(show);
 const events=new AbortController();
 function dismiss(){
  clearTimeout(timer);
  events.abort();
  releaseAvatar(show);
  show.remove();
  dismissLook=null;
 }
 dismissLook=dismiss;
 let timer=setTimeout(dismiss,4500);
 for(const type of ['pointerdown','keydown','hashchange','pagehide','teum-game-restored']){
  window.addEventListener(type,dismiss,{capture:true,signal:events.signal});
 }
 const current=currentModel(value);
 const looks=[current,otherModel(value)].map(model=>{
  // Shared accessories and hair purchased in the shop follow the active model.
  const items=pieces.filter(p=>garmentSlots.includes(p.slot)?isFor(p,model.body):model===current);
  return {model,items};
 }).filter(look=>look.items.length);
 let waiting=looks.length;
 for(const {model,items} of looks){
  const image=el('div');
  stage.append(image);
  const outfit={...model.equipped,...Object.fromEntries(items.map(p=>[p.slot,p.id]))};
  renderAvatar(image,model,{outfit,decorative:true,mini:true,onReady(){
   if(--waiting)return;
   clearTimeout(timer);
   show.classList.add('ready');
   for(const [i,look] of looks.entries())prizeLight(stage.children[i],look.items.map(piece=>piece.slot),470);
   timer=setTimeout(dismiss,2400);
  }});
 }
}

// Stage claims never switch the active model or equip a preview. Every row
// starts unselected, including when a player tries on a complete set.
export function chooseRewards(v,items,region,save){
 if(dialog.open||!items.length)return;
 const head=el('header'),heading=el('h2',t('보상 선택','Choose rewards'));
 heading.id='choice-heading';
 const close=el('button','×');
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 head.append(heading,close);
 const sub=el('p',region+' · '+t('부위마다 한쪽을 고르면 일반·테마 의상을 함께 받아요. 선택은 바꿀 수 없어요.','Choose one model per piece to get both designs. Claims are final.'));
 const preview=el('div','','choice-models');
 const models=[currentModel(v),otherModel(v)].sort((a,b)=>a.body===b.body?0:a.body==='female'?-1:1);
 const selected=new Map(), rows=[];
 const confirm=el('button','','choice-confirm'),status=el('p','','choice-note');
 status.setAttribute('role','status');
 dialog.replaceChildren(head,sub,preview);
 function update(){
  for(const {button,key,id} of rows)button.setAttribute('aria-pressed',String(selected.get(key)===id));
  const mixed=new Set([...selected.values()].map(id=>id.startsWith('m-'))).size>1;
  status.textContent=mixed?t('세트 효과는 한 캐릭터가 같은 테마의 세 부위를 입어야 발동해요.','Set effects require one character to wear all three pieces of a theme.'):'';
  confirm.disabled=!selected.size;
  confirm.textContent=selected.size?t(selected.size+'개 받기','Claim '+selected.size):t('받을 의상을 골라 주세요','Select a piece');
 }
 for(const model of models){
  const cell=el('div'),stage=el('div','','choice-figure');
  cell.append(stage,el('strong',captions[model.body]));preview.append(cell);
  const outfit={...model.equipped,hat:null,accessory:null};
  for(const item of items)outfit[item.slot]=activeItem(item,model).id;
  renderAvatar(stage,{...model,equipped:outfit,dyes:undefined},{outfit,decorative:true});
 }
 for(const item of items){
  const row=el('div','','choice-row'),key=choiceKey(item);
  row.setAttribute('role','group');row.setAttribute('aria-label',slots[item.slot]);
  for(const model of models){
   const {id,name}=activeItem(item,model);
   const button=el('button',name);
   button.dataset.piece=id;
   button.setAttribute('aria-label',captions[model.body]+' · '+name);
   button.onclick=()=>{
    if(selected.get(key)===id)selected.delete(key);else selected.set(key,id);
    update();
   };
   rows.push({button,key,id});
   row.append(button);
  }
  dialog.append(row);
 }
 confirm.onclick=async()=>{
  confirm.disabled=true;
  for(const {button} of rows)button.disabled=true;
  const ids=[...selected.values()];
  const result=await save(ids);
  if(!dialog.open)return;
  if(result?.ok){dialog.close();showPrizeLook(result.value,ids.map(itemById));return;}
  status.textContent=result?.reason==='chosen'?t('다른 창에서 이미 받았어요.','Already claimed in another tab.'):
    t('저장하지 못했어요. 보상 목록을 다시 확인해 주세요.','Could not save. Check your rewards and retry.');
 };
 dialog.append(status,confirm);update();
 dialog.showModal();dialog.scrollTop=0;
}
