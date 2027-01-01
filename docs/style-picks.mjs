import {avatarSlots,itemById,regularId,owns} from './avatar-data.mjs';
import {isFor} from './menswear.mjs';
import {capsuleFit} from './capsule-fit.mjs';
import {catalog,mixPool,savedPieces,cardName} from './wardrobe-core.mjs';
import {palette} from './atelier-color.mjs';
import {guardDialog} from './dialog-back.mjs';
import {language} from './locale.mjs';

const t=(ko,en)=>language==='en'?en:ko;
const collection=i=>i?.edition||i?.theme||i?.box;
const moods=[
 {name:t('가벼운 산책','Stroll'),groups:['coast','blossom','cafe','citrus-lane'],
  pieces:['bottom-denim','shoes-canvas','hair-lilac','hair-comma','acc-bag']},
 {name:t('여행길','Getaway'),groups:['forest','evergreen','ivy-maze','glass-garden'],
  pieces:['hair-blossom','hair-dandy','bottom-overall','shoes-red','acc-glasses']},
 {name:t('별빛 무대','Spotlight'),groups:['night-sky','nocturne','starlit','starlight-station','meteor'],
  pieces:['hair-twins','hair-wolf','night-sky-skirt','night-sky-shoe','top-night','hat-wizard']}
];
// A different dye, pattern or recolored pin alone isn't another outfit.
function silhouette(piece){
 if(!piece)return '';
 const cut=capsuleFit(piece);
 if(cut)return cut.family+'-'+cut.cut;
 if(piece.slot==='hair')return piece.id;
 if(piece.slot==='accessory'||piece.slot==='hat')return piece.style;
 return piece.trim||piece.plate||piece.base||piece.style||regularId(piece.id);
}
function paletteMatch(item,tones){
 if(!item.color||!tones.length)return 0;
 const rgb=color=>color.slice(1).match(/../g).map(x=>parseInt(x,16));
 const a=rgb(item.color);
 const nearest=Math.min(...tones.map(color=>Math.hypot(...rgb(color).map((b,i)=>b-a[i]))));
 return Math.max(0,1-nearest/180);
}

// Select by real ownership, model and shape, independently of rack pagination,
// translated names and promotional pricing. Never spend or equip in this view.
export function stylePicks(value,outfit,part,paint){
 const anchor=itemById(outfit[part]);
 if(part&&(!anchor||!isFor(anchor,value.body)||!owns(value.owned,anchor.id)))return [];
 const saved=savedPieces(value);
 const options=mixPool(value,false,catalog);
 const choices=[],seen=new Set(),used=new Set(),shapes=new Set();
 const tones=Object.values(paint||{}).map(index=>palette[index]).filter(Boolean);
 // Make room for an unsaved piece even if it is a hat or brooch, which
 // the lighter first styling would usually omit. Prefer a change of outfit.
 const fresh=item=>!saved.has(item.id)&&item.id!==regularId(outfit[item.slot]);
 const dailySlot=tones.length&&['top','bottom','shoes','hair','accessory','hat']
  .find(slot=>options.some(item=>item.slot===slot&&fresh(item)));
 for(const [index,mood] of moods.entries()){
  const pick={};
  for(const {id:slot} of avatarSlots){
   if(slot===part){pick[slot]=outfit[slot];continue;}
   const optional=slot==='hat'||slot==='accessory';
   // Leave hair visible and reserve some negative space for busy outfits.
   const daily=index===0&&slot===dailySlot;
   if(!daily&&(slot==='hat'&&(part==='hair'||index!==2)||slot==='accessory'&&index===0)){
    pick[slot]=null;continue;
   }
   let best=null,weight=optional?0:-Infinity;
   for(const item of options){
    if(item.slot!==slot)continue;
    const id=item.id,group=collection(item);
    const score=(index===1&&group&&group===collection(anchor)?56:0)+
     (mood.pieces.includes(item.source||id)?28:0)+(mood.groups.includes(group)?20:0)+
     (tones.length?paletteMatch(item,tones)*27:0)+
     (daily&&fresh(item)?100:0)+
     (saved.has(id)?0:4)+(id===regularId(outfit[slot])?1:0)-
     (used.has(id)?70:0)-(shapes.has(slot+':'+silhouette(item))?36:0);
    if(score>weight){weight=score;best=id;}
   }
   // Keep a chosen theme cut when the selected base garment hasn't changed.
   pick[slot]=best&&best===regularId(outfit[slot])?outfit[slot]:best;
  }
  if(avatarSlots.some(({id})=>!pick[id]&&!['hat','accessory'].includes(id)))continue;
  const signature=avatarSlots.map(({id})=>id+':'+silhouette(itemById(pick[id])));
  const key=signature.join('|');
  if(seen.has(key))continue;
  seen.add(key);
  for(const shape of signature)shapes.add(shape);
  for(const id of Object.values(pick))if(id)used.add(regularId(id));
  choices.push({outfit:pick,name:mood.name});
 }
 return choices;
}

function add(parent,tag,cls,copy){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(copy)el.textContent=copy;
 if(tag==='button')el.type='button';
 parent.append(el);
 return el;
}

export async function openStylePicks({value,outfit,part,paint},opener){
 if(document.getElementById('style-picks'))return;
 const choices=stylePicks(value,outfit,part,paint);
 if(!choices.length)return;
 const {renderAvatar,releaseAvatar}=await import('./avatar-runtime.mjs?canvas=studio-wrap-v20');
 if(document.body.dataset.view!=='avatar'||document.getElementById('style-picks')||
    !opener.isConnected||opener.closest('dialog:not([open])'))return;
 const dialog=add(document.body,'dialog','style-picks');
 dialog.id='style-picks';
 dialog.setAttribute('aria-labelledby','picks-title');
 const head=add(dialog,'div','picks-head');
 add(head,'h2','',paint?t('오늘의 배색 코디','Daily styling'):t('이 옷으로 코디','Style this piece')).id='picks-title';
 const close=add(head,'button','picks-close','×');
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const mirror=add(dialog,'div','picks-mirror');
 const chips=add(mirror,'span','picks-pin');
 if(paint){
  chips.textContent=t('오늘의 색','Today');
  for(const index of Object.values(paint))add(chips,'i').style.backgroundColor=palette[index];
 }else{
  const label=avatarSlots.find(p=>p.id===part).name;
  chips.textContent=t(label+' 고정',label+' fixed');
 }
 const model=add(mirror,'div','picks-art');
 const compare=add(mirror,'button','picks-compare');
 const info=add(dialog,'div','picks-info');
 const pinned=add(info,'strong');
 add(info,'span','',t('✓ 보유한 옷만','✓ Owned only'));
 const deck=add(dialog,'div','picks-deck');
 deck.setAttribute('role','group');deck.setAttribute('aria-label',t('추천 코디','Suggested looks'));
 const options=choices.map(({outfit,name})=>{
  const button=add(deck,'button','picks-choice');
  const art=add(button,'span','picks-mini');
  add(button,'span','',name);
  button.setAttribute('aria-label',[name,...Object.values(outfit).filter(Boolean).map(id=>cardName(itemById(id)))].join(' · '));
  return {button,art};
 });
 const actions=add(dialog,'div','picks-actions');
 const buttons=[['preview',t('입어 보기','Try on')],['save',t('코디 저장','Save look')],['dye',t('염색하기','Dye look')]].map(([action,label])=>{
  const b=add(actions,'button','picks-'+action,label);
  b.onclick=()=>{
   if(original){draw(selected,false);return;}
   if(!dialog.open||document.body.dataset.view!=='avatar')return;
   dialog.close();
   // Only an explicit handoff leaves the preview. Closing it with Back
   // instead returns to the same palette, rack or studio without changes.
   for(const id of ['dress-code','rack-studio'])document.getElementById(id)?.close();
   window.dispatchEvent(new CustomEvent('teum-style-pick',{detail:{
    body:value.body||'female',outfit:choices[selected].outfit,dyes,part:part||'top',action,
    skin:value.skin,face:value.face,eyeShape:value.eyeShape||'classic',fabric:value.fair?.style||0
   }}));
  };
  return b;
 });
 let selected=0,original=false;
 const dyes={...value.dyes,...paint};
 const preview={...value,dyes};
 function draw(index,old){
  selected=index;original=old;
  compare.textContent=original?t('추천 보기','Picks'):t('비교','Compare');
  compare.setAttribute('aria-pressed',String(original));
  pinned.textContent=original?t('추천 전 모습','Before'):part?cardName(itemById(outfit[part])):t('내 옷에 입혀 보기','Try on my clothes');
  options.forEach(({button},i)=>button.setAttribute('aria-pressed',String(!old&&i===selected)));
  for(const b of buttons)b.disabled=true;
  renderAvatar(model,original?value:preview,{outfit:original?outfit:choices[index].outfit,floor:true,
   onReady:()=>{for(const b of buttons)b.disabled=original;}});
 }
 compare.onclick=()=>draw(selected,!original);
 options.forEach(({button},i)=>button.onclick=()=>draw(i,false));
 function paintAll(e){
  if(e?.detail?.target||!dialog.open)return;
  draw(selected,original);
  options.forEach(({art},i)=>renderAvatar(art,preview,{outfit:choices[i].outfit,mini:true,decorative:true}));
 }
 const controller=new AbortController();
 const opt={signal:controller.signal};
 window.addEventListener('teum-avatar-art-ready',paintAll,opt);
 for(const event of ['hashchange','teum-game-restored'])window.addEventListener(event,()=>dialog.close(),opt);
 dialog.addEventListener('close',()=>{
  controller.abort();
  releaseAvatar(dialog);dialog.remove();
 },{once:true});
 dialog.showModal();guardDialog(dialog,opener);paintAll();
}
