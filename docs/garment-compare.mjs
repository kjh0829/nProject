import {guardDialog} from './dialog-back.mjs';
import {avatarSlots,itemById,regularId,designId,owns} from './avatar-data.mjs';
import {currentModel,otherModel} from './runway-core.mjs';
import {forBody} from './menswear.mjs';
import {detailFrame} from './mix-room.mjs';
import {closestOwned} from './garment-match.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {language} from './locale.mjs';

const t=(ko,en)=>language==='en'?en:ko;
const slotName=slot=>avatarSlots.find(s=>s.id===slot)?.name;
function make(tag,cls,text){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text)el.textContent=text;
 if(tag==='button')el.type='button';
 return el;
}

// Both sides use the same camera, including when comparing different
// lengths. Slot thumbnails alone would scale a long coat down to a tee.
function sharedFrame(slot,left,right){
 const a=detailFrame(slot,left),b=detailFrame(slot,right);
 if(!a||!b)return;
 const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]);
 return [x,y,Math.max(a[0]+a[2],b[0]+b[2])-x,Math.max(a[1]+a[3],b[1]+b[3])-y];
}

// Mount only in an open panel. Do not call any action or update the fitting
// room's draft, selected model, camera, dyes or choice on the reward screen.
export function comparePanel(root,{value,items,switchModel=false,body=value.body||'female',themed=!!items[0].regular,focus}){
 const models=[currentModel(value),otherModel(value)];
 const tools=make('div','compare-tools'),pair=make('div','compare-pair');
 const note=make('small','compare-note',t('원래 색으로 비교해요. 저장한 코디는 그대로예요.','Original colors. Your saved look stays as it is.'));
 const cards=[0,1].map(()=>{
  const card=make('div','compare-side'),title=make('strong'),art=make('div','compare-art'),name=make('span','compare-name');
  card.append(title,art,name);pair.append(card);return {title,art,name};
 });
 pair.setAttribute('aria-live','polite');
 root.replaceChildren(tools,pair,note);
 let part=focus||(items.length===1?items[0].slot:'');
 let whole=!part;
 function group(label,labels,action){
  const box=make('div','compare-switch');
  box.setAttribute('role','group');box.setAttribute('aria-label',label);
  labels.forEach((copy,i)=>{
   const b=make('button','',copy);
   b.onclick=()=>{action(i);paint();};
   box.append(b);
  });
  tools.append(box);
  return index=>[...box.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 }
 const source=make('div','compare-source');
 if(switchModel||items.length>1)tools.append(source);
 if(switchModel){
  const modelsLabel=t('모델','Model');
  const picker=make('select','compare-body');
  picker.setAttribute('aria-label',modelsLabel);
  picker.add(new Option(t('여성복','Women'),'female'));
  picker.add(new Option(t('남성복','Men'),'male'));
  picker.value=body;
  picker.onchange=()=>{body=picker.value;paint();};
  source.append(picker);
 }
 if(items.length>1){
  const picker=make('select','compare-slot');
  picker.setAttribute('aria-label',t('비교할 부위','Compare piece'));
  picker.add(new Option(t('전체 코디','Outfit'),''));
  for(const item of items)picker.add(new Option(slotName(item.slot),item.slot));
  picker.value=part;
  picker.onchange=()=>{part=picker.value;whole=!part;paint();};
  source.append(picker);
 }
 const design=group(t('디자인','Design'),[t('일반','Original'),t('테마','Theme')],i=>themed=!!i);
 const styles=tools.lastElementChild;
 const view=group(t('화면','View'),[t('확대','Detail'),t('전신','Full')],i=>whole=!!i);
 const camera=tools.lastElementChild;
 function paint(){
  const model=models.find(m=>m.body===body);
  const ids=items.map(item=>forBody(itemById(regularId(item.id)),body));
  const targets=ids.map(id=>itemById(designId(id,themed)));
  const active=targets.filter(p=>!part||part===p.slot);
  const canSwitch=active.some(i=>designId(i.id,true)!==regularId(i.id));
  styles.hidden=!canSwitch;camera.hidden=!part;
  design(+themed);view(+whole);
  const outfit={...model.equipped};
  for(const item of active)outfit[item.slot]=item.id;
  const reference={...model.equipped};
  for(const item of active){
   const peer=closestOwned(value,model,item);
   reference[item.slot]=peer?.id||model.equipped[item.slot];
  }
  const frame=whole?undefined:sharedFrame(part,outfit,reference);
  pair.classList.toggle('compare-detail',!!frame);
  // Show the original fabric on each side. Preserve the other dyes,
  // including the chosen hair gradient and eyes when comparing clothing.
  const dyes={...model.dyes};
  for(const p of active){
   delete dyes[p.slot];
   if(p.slot==='hair'){delete dyes.tips;delete dyes.fade;}
  }
  const shared={...model,dyes};
  [outfit,reference].forEach((look,i)=>{
   const {title,art,name}=cards[i];
   const ids=active.map(p=>look[p.slot]);
   const base=ids.some(id=>id&&!owns(value.owned,id));
   title.textContent=!i?t('미리보기','Preview'):base?t('기본 의상','Starter look'):t('내 옷장','My closet');
   name.textContent=ids.map(id=>itemById(id)?.name||t('미착용','None worn')).join(' · ');
   renderAvatar(art,shared,{outfit:look,frame,decorative:true});
  });
 }
 paint();
 return ()=>{releaseAvatar(root);root.replaceChildren();};
}

// Rewards and the album keep their own selections while this dialog is open.
export function openComparison(options,opener=document.activeElement){
 const dialog=make('dialog');
 dialog.id='garment-compare';
 const header=make('header'),heading=make('h2','',t('내 옷 비교','Compare looks')),close=make('button','','×');
 heading.id='comparison-title';
 dialog.setAttribute('aria-labelledby',heading.id);
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const panel=make('div','garment-comparison');
 header.append(heading,close);dialog.append(header,panel);
 document.body.append(dialog);dialog.showModal();
 if(globalThis.runway&&opener)guardDialog(dialog,opener);
 const dispose=comparePanel(panel,options);
 const events=new AbortController();
 for(const type of ['hashchange','teum-game-restored'])window.addEventListener(type,()=>dialog.close(),{signal:events.signal});
 dialog.onclose=()=>{events.abort();dispose();dialog.remove();};
}
