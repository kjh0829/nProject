import {confirmAction} from './confirm-action.mjs';
import {guardDialog} from './dialog-back.mjs';
import {detailFrame} from './mix-room.mjs';
import {openComparison} from './garment-compare.mjs';
import {prizeLight} from './prize-light.mjs';
import {language} from './locale.mjs';
import {currentModel,otherModel} from './runway-core.mjs';
import {activeItem} from './wardrobe-core.mjs';
import {garmentSlots,isFor} from './menswear.mjs';
import {itemById,designId,regularId} from './avatar-data.mjs';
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
 show.append(stage);
 // The member rack already announces the receiving closet in its status bar.
 if(window.runway&&document.getElementById('avatar-status')?.textContent)show.classList.add('has-status');
 else show.append(el('b',t('✦ 옷장에 담았어요','✦ In your closet')));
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
  renderAvatar(image,{...model,face:'surprise'},{outfit,pose:'wave',decorative:true,mini:true,onReady(){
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
export function chooseRewards(v,items,region,save,afterClaim){
 if(dialog.open||!items.length)return;
 const single=items.length===1;
 const opener=document.activeElement;
 const heading=el('h2',t('보상 선택','Choose rewards'));
 heading.id='choice-heading';
 const head=el('header'),close=el('button','×');
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 head.append(heading,close);
 const intro=el('div','','choice-intro');
 const sub=el('p',region+' · '+(single?t('한쪽을 고르면','Pick one for'):t('부위별로 고르면','Pick per piece for'))+
  t(' 일반·테마 2종을 받아요. 확정 후 변경할 수 없어요.',' both designs. Claims are final.'));
 if(single&&window.runway){
  heading.textContent=slots[items[0].slot]+t(' 고르기',' · Pick a cut');
  sub.textContent=t('선택한 쪽의 일반·테마 두 디자인을 받아요. 선택은 한 번뿐이에요.','Get both designs for one cut. You can only choose once.');
 }
 intro.append(head,sub);
 const models=[currentModel(v),otherModel(v)].sort((a,b)=>a.body===b.body?0:a.body==='female'?-1:1);
 const selected=new Map(),rows=[];
 const preview=el('div','',single?'choice-row choice-cards':'choice-cards');
 const confirm=el('button','','choice-confirm'),status=el('p','','choice-note');
 status.setAttribute('role','status');
 const footer=el('div','','choice-footer');
 footer.append(status,confirm);
 dialog.classList.toggle('single-choice',single);
 dialog.replaceChildren(intro,preview);
 let focused=items[0],themed=false,whole=!single,waiting=false;
 const compare=el('button',t('내 옷 비교','Compare'),'choice-compare');
 compare.setAttribute('aria-haspopup','dialog');
 compare.onclick=()=>{
  if(waiting)return;
  const chosen=selected.get(choiceKey(focused));
  openComparison({value:v,items,themed,switchModel:true,focus:focused.slot,
   body:chosen?itemById(chosen).body||'female':v.body||'female'});
 };
 head.append(compare);
 // The switches change only the illustration. They never change a claim.
 function options(name,label,labels,index,change){
  const group=el('div','','choice-switch');
  group.setAttribute('role','group');group.setAttribute('aria-label',label);
  for(const [i,text] of labels.entries()){
   const input=el('input'),caption=el('label');
   input.type='radio';input.name=name;input.value=String(i);input.checked=i===index;
   input.onchange=()=>{change(i);paint();};
   caption.append(input,el('span',text));group.append(caption);
  }
  intro.append(group);return group;
 }
 options('choice-design',t('디자인','Design'),[t('일반','Original'),t('테마','Theme')],0,i=>themed=!!i);
 const view=options('choice-frame',t('보기','View'),['',t('전신','Full look')],+whole,i=>whole=!!i);
 const piece=(item,model)=>itemById(regularId(activeItem(item,model).id));
 const cards=models.map(model=>{
  const button=el('button'),art=el('span','','choice-figure'),name=el('strong');
  button.append(art,el('small',captions[model.body]),name);
  button.onclick=()=>select(focused,model);
  preview.append(button);
  if(single)rows.push({button,item:focused,model});
  return {button,art,name,model};
 });
 function paint(){
  view.querySelector('span').textContent=slots[focused.slot]+t(' 확대',' close-up');
  for(const {button,art,name,model} of cards){
   const ready=piece(focused,model);
   const shown=itemById(designId(ready.id,themed));
   name.textContent=shown.name;
   button.setAttribute('aria-label',captions[model.body]+' · '+shown.name);
   if(single)button.dataset.piece=ready.id;
   const outfit={...model.equipped,hat:null,accessory:null};
   for(const item of items)outfit[item.slot]=designId(piece(item,model).id,themed);
   // Keep the feet in frame, including the hems and both soles.
   const crop=whole?{}:focused.slot==='shoes'?{frame:detailFrame('shoes',outfit)}:{framing:'slot',focusSlot:focused.slot};
   renderAvatar(art,{...model,equipped:outfit,dyes:undefined},{outfit,decorative:true,...crop});
  }
 }
 function update(){
  for(const {button,item,model} of rows){
   button.setAttribute('aria-pressed',String(selected.get(choiceKey(item))===piece(item,model).id));
  }
  const ids=[...selected.values()];
  const mixed=new Set(ids.map(id=>id.startsWith('m-'))).size>1;
  status.textContent=mixed?t('같은 모델이 한 테마의 세 부위를 입어야 세트 효과가 나요.','Wear one theme on one model for the set effect.'):'';
  confirm.disabled=!ids.length;
  confirm.textContent=!ids.length?t('받을 의상을 골라 주세요','Select a piece'):
   ids.length===1?t(itemById(ids[0]).name+' 받기','Claim '+itemById(ids[0]).name):t(ids.length+'개 받기','Claim '+ids.length);
 }
 function select(item,model){
  if(waiting)return;
  const key=choiceKey(item),{id}=piece(item,model);
  if(selected.get(key)===id)selected.delete(key);else selected.set(key,id);
  if(focused!==item){focused=item;paint();}
  update();
 }
 if(!single)for(const item of items){
  const row=el('div','','choice-row');
  row.setAttribute('role','group');row.setAttribute('aria-label',slots[item.slot]);
  for(const model of models){
   const {id,name}=piece(item,model);
   const button=el('button',name);
   button.dataset.piece=id;
   button.setAttribute('aria-label',captions[model.body]+' · '+name);
   button.onclick=()=>select(item,model);
   rows.push({button,item,model});row.append(button);
  }
  dialog.append(row);
 }
 confirm.onclick=async()=>{
  if(waiting||!selected.size)return;
  waiting=true;
  const ids=[...selected.values()];
  if(window.runway){
   const list=ids.map(id=>{
    const item=itemById(id);
    return captions[item.body||'female']+' · '+item.name;
   }).join('\n');
   const ok=await confirmAction(list+'\n'+t(
    '일반·테마 두 디자인을 받을까요? 확정 후에는 바꿀 수 없어요. 다른 쪽은 지역 완주 후 테마 상자에서 만나요.',
    'Claim both designs? Your choice is final. The other cut is available from theme boxes after you finish the region.'),
    t('확정하고 받기','Claim now'),{id:'confirm-prize',acceptId:'accept-prize',opener:confirm,cancelLabel:t('다시 고르기','Go back')});
   if(!dialog.open||!confirm.isConnected)return;
   if(!ok){waiting=false;return;}
   confirm.textContent=t('지급 확인 중…','Claiming…');
  }
  confirm.disabled=true;
  for(const input of intro.querySelectorAll('input'))input.disabled=true;
  const result=await save(ids);
  if(!dialog.open||!confirm.isConnected)return;
  if(result?.ok){
   dialog.close();showPrizeLook(result.value,ids.map(itemById));
   if(single)afterClaim?.(designId(ids[0],themed),result.value);
   return;
  }
  waiting=false;update();
  for(const input of intro.querySelectorAll('input'))input.disabled=false;
  status.textContent=result?.reason==='chosen'?t('다른 창에서 이미 받았어요.','Already claimed in another tab.'):
    t('저장하지 못했어요. 보상 목록을 다시 확인해 주세요.','Could not save. Check your rewards and retry.');
 };
 dialog.append(footer);
 update();dialog.showModal();dialog.scrollTop=0;paint();
 if(window.runway)guardDialog(dialog,()=>opener?.isConnected&&opener!==document.body?opener:document.getElementById('avatar-item-action'));
}
