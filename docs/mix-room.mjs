import {guardDialog} from './dialog-back.mjs';
import {garmentFrame} from './avatar-garment-fit.mjs?v=2';
import {signature} from './showcase-core.mjs';
import {isFor} from './menswear.mjs';
import {owns,avatarSlots,itemById} from './avatar-data.mjs';
import {palette,channels,roseGold} from './atelier-color.mjs';
import {starTargets} from './stage-prizes.mjs';
import {outfitPrice} from './collection-core.mjs';
import {wearables,setsFor} from './wardrobe-core.mjs';
import {readAvatar,setDyes} from './avatar-store.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;
const make=(tag,txt='',cls='')=>{
 const el=document.createElement(tag);
 el.textContent=txt;el.className=cls;
 return el;
};
function button(label,run,cls=''){
 const b=make('button',label,cls);
 b.type='button';b.onclick=run;
 return b;
}
const names=[
 t('잉크','Ink'),t('코코아','Cocoa'),t('밀크티','Milk tea'),t('진주','Pearl'),
 t('벚꽃','Cherry blossom'),t('체리','Cherry'),t('라일락','Lilac'),t('자정','Midnight'),
 t('하늘','Sky'),t('민트','Mint'),t('세이지','Sage'),t('꿀','Honey'),t('로즈골드','Rose gold')
];
const labels={hair:t('머리','Hair'),tips:t('끝 색','Tips'),eyes:t('눈','Eyes'),
 top:t('상의','Top'),bottom:t('하의','Bottom'),shoes:t('신발','Shoes')};

// Use native studio bounds so the full outfit still occludes the right layers.
export function detailFrame(slot,outfit){
 const portrait=outfit.hat?[195,6,280,310]:[215,52,240,240];
 const style=itemById(outfit.accessory)?.style;
 const crop={
  eyes:[247,91,177,174],hat:portrait,
  closeup:outfit.hat?[195,6,280,278]:[220,54,228,218],
  hair:itemById(outfit.hair)?.style==='long'?[169,6,334,532]:portrait,
  top:garmentFrame(itemById(outfit.top)),
  bottom:garmentFrame(itemById(outfit.bottom)),
  shoes:garmentFrame(itemById(outfit.shoes))||[157,762,355,298],
  accessory:style==='glasses'?[243,99,189,151]:style==='bag'?[161,164,332,458]:
    style==='bird'?[195,110,230,220]:[222,192,229,245]
 }[slot==='tips'?'hair':slot];
 if(!crop)return;
 const [x,y,w,h]=crop;
 return [528+(x-340)/.6183,1508+(y-1015)/.6183,w/.6183,h/.6183];
}

const dialog=make('dialog','','action-sheet mix-room');
dialog.id='mix-room';dialog.setAttribute('aria-labelledby','mix-title');
document.body.append(dialog);
let pendingDyes;
dialog.addEventListener('close',()=>{if(!dialog.open)releaseAvatar(dialog);});
window.addEventListener('hashchange',()=>dialog.close());
export function openMix(mode,initial,part,accept){
 dialog.oncancel=null;
 const resume=e=>{if(!e.detail?.target&&dialog.open&&model.isConnected)draw();};
 window.addEventListener('teum-avatar-art-ready',resume);
 dialog.addEventListener('close',()=>window.removeEventListener('teum-avatar-art-ready',resume),{once:true});
 const coloring=mode==='dye',v=readAvatar().value;
 dialog.classList.toggle('rack-dye',coloring&&!!globalThis.runway);
 // A second editor may open while the first save is still in transit.
 // Carry the submitted colors forward so editing another part won't undo them.
 let saving=false;
 let outfit={...initial},dyes={...(pendingDyes||v.dyes)},channel=channels.includes(part)?part:'hair';
 let full=!coloring,original=false,withShop=false;
 const locked=new Set();
 const title=make('h2',coloring?t('색상 공방','Color studio'):t('랜덤 코디','Style shuffle'));
 title.id='mix-title';
 const head=make('div','','mix-head');
 const close=button('×',()=>dialog.close());
 close.setAttribute('aria-label',t('닫기','Close'));
 head.append(title,close);
 const preview=make('div','','mix-stage');
 const model=make('div','','mix-model');
 const choices=make('div','','mix-choices');
 const tools=make('div','','mix-tools');
 const foot=make('div','','mix-actions');
 const note=make('p','','mix-note');note.setAttribute('role','status');
 const apply=button(coloring?t('색상 저장','Save colors'):t('입어 보기','Try on'),async()=>{
  if(!coloring){dialog.close();accept(outfit);return;}
  if(saving)return;
  const submitted=pendingDyes={...dyes};
  setSaving(true);
  note.textContent=t('색상을 저장하고 있어요.','Saving colors.');
  let result;
  try{result=await setDyes(submitted);}
  catch{result=null;}
  if(pendingDyes===submitted)pendingDyes=undefined;
  // The dialog is reused. Only a response belonging to this editor can
  // dismiss it or update its status, even after close and immediate reopen.
  if(!dialog.open||!dialog.contains(apply))return;
  if(result?.ok){dialog.close();return;}
  setSaving(false);
  note.textContent=t('색상을 저장하지 못했어요. 다시 시도해 주세요.','Could not save colors. Please try again.');
 },'mix-primary');
 function setSaving(active){
  saving=active;
  apply.disabled=tools.inert=preview.inert=active;
  apply.textContent=active?t('저장 중…','Saving…'):t('색상 저장','Save colors');
  const reset=foot.querySelector('[aria-expanded]');
  if(reset?.getAttribute('aria-expanded')==='true')reset.click();
  for(const el of foot.children){
   if(el.classList.contains('mix-cancel'))el.textContent=active?t('닫기','Close'):t('취소','Cancel');
   else if(el.tagName==='BUTTON')el.disabled=active;
  }
 }
 const compare=button(t('원래 모습','Before'),()=>{original=!original;draw();},'mix-compare panel-icon');
 const focus=button('',()=>{full=!full;draw();},'mix-focus panel-icon');
 preview.append(model,compare);
 if(coloring)preview.append(focus);
 function draw(){
  compare.textContent=original?t('다시 보기','After'):t('원래 모습','Before');
  compare.setAttribute('aria-pressed',String(original));
  focus.dataset.full=String(full);
  focus.textContent=full?t('자세히','Detail'):t('전신','Full');
  apply.disabled=true;
  const look=original?initial:outfit;
  // Both sides of the dye comparison need visible irises. Never change
  // the wallet expression or the outfit preview outside this dialog.
  const face=coloring&&channel==='eyes'&&v.face==='calm'?'smile':v.face;
  renderAvatar(model,{...v,face,dyes:original?v.dyes:dyes},{outfit:look,
   frame:full?undefined:detailFrame(channel,look),onReady:()=>{apply.disabled=saving||original;}});
  if(!coloring){
   const cost=outfitPrice(v,outfit);
   const missing=Object.values(outfit).filter(id=>id&&!owns(v.owned,id)).map(itemById);
   const reward=missing.some(item=>item.reward||item.box);
   const stars=missing.length===1&&starTargets[missing[0].reward];
   const label=!missing.length?t('보유 의상','Owned clothes'):
    stars?t('별 '+stars+'개로 획득','Unlock with '+stars+' stars'):
    reward?t('보상 의상 포함','Includes rewards'):t('미보유 포함','Includes unowned');
   note.textContent=label+(cost>0?' · '+cost+' P':'')+t(' · 무료 시착',' · Free try-on');
  }
 }
 if(coloring){
  const parts=make('div','','mix-parts'),swatches=make('div','','mix-swatches');
  const current=make('p','','mix-color');
  const fade=make('div','','mix-fade');
  for(const [index,name] of [t('중간부터','Midway'),t('위쪽부터','Higher'),t('끝에만','Ends only')].entries()){
   fade.append(button(name,()=>{dyes.fade=index;update();}));
  }
  const update=()=>{
   for(const b of parts.children)b.setAttribute('aria-pressed',String(b.value===channel));
   if(swatches.children[12])swatches.children[12].hidden=channel!=='top';
   for(const b of swatches.children)b.setAttribute('aria-pressed',String(b.value===String(dyes[channel]??-1)));
   fade.hidden=channel!=='tips'||dyes.tips===undefined;
   Array.from(fade.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(dyes.fade??0))));
   current.textContent=labels[channel]+' · '+(names[dyes[channel]]||t('기본색','Original'));
   note.textContent=channel==='tips'?t('머리색에서 끝 색으로 부드럽게 이어져요.','Blend hair color into a second shade at the tips.'):
    channel==='eyes'&&v.face==='calm'?t('눈 색을 볼 때만 잠시 눈을 떠요.','Eyes open only for this color preview.'):
    t('색상만 무료로 저장해요. 옷을 바꿔도 유지돼요.','Colors are free and stay on when you change clothes.');
   original=false;draw();
  };
  for(const id of channels){
   const b=button(labels[id],()=>{channel=id;full=false;update();});
   b.dataset.part=id;b.title=labels[id];
   b.value=id;parts.append(b);
  }
  for(const [index,color] of (signature(v).level>=2?[...palette,roseGold]:palette).entries()){
   const b=button('',()=>{dyes[channel]=index;update();});
   b.style.setProperty('--ink',color);b.setAttribute('aria-label',names[index]);
   b.title=names[index];b.value=index;swatches.append(b);
  }
  choices.append(parts,current,swatches,fade);
  const partReset=button(t('이 부위 초기화','Reset part'),()=>{delete dyes[channel];if(channel==='tips')delete dyes.fade;update();});
  const allReset=button(t('전체 초기화','Reset all'),()=>{dyes={};update();});
  if(globalThis.runway){
   const reset=button(t('초기화 ▾','Reset ▾'),()=>toggle(menu.hidden));
   const cancel=button(t('취소','Cancel'),()=>dialog.close(),'mix-cancel');
   const back=button(t('돌아가기','Back'),null,'mix-cancel');
   reset.setAttribute('aria-expanded','false');
   const menu=make('div','','mix-reset-options');
   menu.hidden=true;
   menu.id='mix-reset-options';reset.setAttribute('aria-controls',menu.id);
   menu.append(partReset,allReset,back);
   function toggle(open){
    reset.setAttribute('aria-expanded',String(open));
    menu.hidden=!open;
    (open?back:reset).focus({preventScroll:true});
   }
   // Reset changes the preview only. Saving still requires an explicit tap.
   menu.addEventListener('click',()=>toggle(false));
   dialog.oncancel=event=>{
    if(!menu.hidden){event.preventDefault();toggle(false);}
   };
   foot.append(menu,reset,cancel);
  }else foot.append(partReset,allReset);
  tools.append(choices);
  dialog.replaceChildren(head,preview,tools,note,foot);
  foot.append(apply);dialog.showModal();
  if(globalThis.runway)guardDialog(dialog,document.querySelector('#fitting-sheet[open] #appearance-dye')||document.getElementById('mix-dye'));
  update();return;
 }
 const locks=make('div','','mix-locks');
 for(const {id,name} of avatarSlots){
  const b=button(name,()=>{
   if(locked.has(id))locked.delete(id);else locked.add(id);
   b.setAttribute('aria-pressed',String(locked.has(id)));
   b.textContent=(locked.has(id)?'✓ ':'')+name;
   shuffle.disabled=locked.size===avatarSlots.length;
  });
  b.dataset.part=id;b.title=name;b.setAttribute('aria-label',name);
  b.dataset.lock=id;b.setAttribute('aria-pressed','false');locks.append(b);
 }
 const shop=make('input');shop.type='checkbox';shop.id='mix-shop';
 const include=make('label');
 include.append(shop,t('상점 옷도 섞기','Include shop items'));
 const shuffle=button(t('섞기','Shuffle'),()=>{
  for(const {id} of avatarSlots){
   if(locked.has(id))continue;
   const options=wearables.filter(i=>isFor(i,v.body)&&i.slot===id&&i.id!==outfit[id]&&
    (owns(v.owned,i.id)||withShop&&!i.reward&&!i.box)).map(i=>i.id);
   if(['hat','accessory'].includes(id)&&outfit[id])options.push(null);
   if(options.length)outfit[id]=options[Math.floor(Math.random()*options.length)];
  }
  original=false;draw();
 },'mix-shuffle panel-icon');
 shop.checked=withShop=Object.values(initial).some(id=>id&&!owns(v.owned,id))||
  !v.owned.some(id=>!Object.values(initial).includes(id));
 shop.onchange=()=>{
  withShop=shop.checked;
  if(!withShop){
   for(const [slot,id] of Object.entries(outfit)){
    if(id&&!owns(v.owned,id))outfit[slot]=v.equipped[slot];
   }
   original=false;draw();
  }
 };
 const sets=setsFor(v).filter(s=>!s.chapter);
 const today=sets[Math.floor(Date.now()/86400000)%sets.length];
 const daily=button(t('오늘의 테마','Today’s theme')+' · '+today.name,()=>{
  for(const [id,piece] of Object.entries(today.patch))if(!locked.has(id))outfit[id]=piece;
  if(Object.values(outfit).some(id=>id&&!owns(v.owned,id)))shop.checked=withShop=true;
  original=false;draw();
 },'mix-daily panel-icon');
 tools.append(daily,make('p',t('고정할 부위','Lock to keep')),locks,include);
 apply.classList.add('panel-icon');foot.append(shuffle,apply);
 dialog.replaceChildren(head,preview,tools,note,foot);dialog.showModal();
 if(globalThis.runway)guardDialog(dialog,document.getElementById('mix-random'));
 draw();
}
