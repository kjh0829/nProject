import {studioFaces,studioSkins,eyeShapes} from './avatar-data.mjs';
import {language} from './locale.mjs';
import {palette} from './atelier-color.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {detailFrame,openMix} from './mix-room.mjs';

const $=id=>document.getElementById(id);
const t=(ko,en)=>language==='en'?en:ko;
const nameOf=(list,id)=>list.find(a=>a.id===id)?.name||list[0].name;
function button(text){
 const b=document.createElement('button');
 b.type='button';b.textContent=text;
 return b;
}

// The rack and editor use the same displayed outfit. Only the selected facial
// feature is written to the wallet, even while trying on a shop hairstyle.
export function mountAppearance(frame,save){
 const sheet=$('fitting-sheet'),panel=sheet.querySelector('.avatar-base-look');
 const tabs=$('appearance-tabs'),pages=$('appearance-pages'),compare=$('appearance-compare');
 const art=$('appearance-art'),stamp=$('appearance-stamp'),name=$('appearance-name');
 const status=$('fitting-message'),fabric=$('fabric-controls');
 const picker=panel.querySelector('.model-picker');
 const modelHelp=picker.nextElementSibling;
 modelHelp.id='appearance-help';
 picker.setAttribute('role','group');
 picker.setAttribute('aria-label',t('캐릭터','Model'));
 picker.setAttribute('aria-describedby',modelHelp.id);
 $('fitting-title').after(picker);
 const daily=panel.querySelector('.runway-day-inline');
 compare.after(daily);
 tabs.setAttribute('aria-label',t('외모 설정','Appearance settings'));
 const groups=[
  ['face',t('표정','Mood'),studioFaces],
  ['eyeShape',t('눈매','Eyes'),eyeShapes],
  ['skin',t('색상','Color'),studioSkins],
  ['fabric',t('원단','Fabric'),[]]
 ];
 const initial=new Map();
 let state,index=0,before=false;
 for(const [i,[key,label,options]] of groups.entries()){
  const page=pages.children[i],tab=button(label);
  tab.setAttribute('aria-controls',page.id);
  page.setAttribute('role','group');page.setAttribute('aria-label',label);
  if(i<2){
   const count=document.createElement('small');
   count.textContent=options.length;tab.append(count);
  }
  tab.onclick=()=>{pages.scrollLeft=pages.clientWidth*i;show(i);};
  tabs.append(tab);
  for(const option of options){
   const b=button(option.name);
   b.dataset.avatarLook=key+':'+option.id;
   b.setAttribute('aria-label',option.name);
   if(option.color)b.style.setProperty('--swatch',option.color);
   else{
    const thumb=document.createElement('span');
    thumb.className='choice-art';thumb.setAttribute('aria-hidden','true');b.prepend(thumb);
   }
   b.onclick=()=>{
    before=false;
    if(b.getAttribute('aria-pressed')==='true')paint();
    else save(key,option.id,option.name);
   };
   page.append(b);
  }
 }
 const dye=button(t('눈 색','Eye dye'));
 dye.id='appearance-dye';
 dye.onclick=()=>{before=false;paint();openMix('dye',state.outfit,'eyes');};
 $('avatar-skins').append(dye);
 compare.onclick=()=>{before=!before;paint();};
 fabric.onchange=()=>{before=false;paint();};
 // A swipe and a direct tab press have identical effects. Native scroll
 // snapping also keeps keyboard focus on the page containing the button.
 let width;
 function align(){
  if(!state||!pages.clientWidth||pages.clientWidth===width)return false;
  width=pages.clientWidth;
  pages.scrollLeft=width*index;
  return true;
 }
 // Rotation changes the page width before the browser restores scrollLeft.
 // Keep the active feature, rather than interpreting that resize as a swipe.
 new ResizeObserver(align).observe(pages);
 pages.onscroll=()=>{
  if(!state||!pages.clientWidth||align())return;
  show(Math.round(pages.scrollLeft/pages.clientWidth));
 };
 function show(i){
  if(!groups[i]||i===index)return;
  before=false;index=i;
  status.textContent='';
  paint();
 }
 function paint(){
  if(!state)return;
  const {v,outfit,preview,enabled,body,saved}=state;
  const [key]=groups[index];
  const cloth=key==='fabric';
  const first=initial.get(body);
  const model=before?{...v,...first,dyes:{...v.dyes,eyes:first.dyes?.eyes}}:v;
  const closed=key==='eyeShape'&&model.face==='calm';
  for(const [i,tab] of [...tabs.children].entries())tab.setAttribute('aria-pressed',String(i===index));
  for(const [i,[feature,,options]] of groups.entries()){
   for(const [j,option] of options.entries()){
    const b=pages.children[i].children[j];
    b.setAttribute('aria-pressed',String(v[feature]===option.id));
    b.disabled=!enabled;
    if(feature==='skin')continue;
    const thumb=b.firstElementChild;
    if(i!==index){if(thumb.childElementCount)releaseAvatar(thumb);continue;}
    renderAvatar(thumb,{...v,face:feature==='eyeShape'?'smile':v.face,[feature]:option.id},
     {outfit,frame,thumbnail:true,decorative:true});
   }
  }
  const sample=cloth&&fabric.dataset.fabric!==undefined;
  compare.hidden=cloth&&!sample;daily.hidden=!cloth||sample;
  compare.textContent=sample?(before?t('적용 후','After'):t('현재와 비교','Before')):
   before?t('현재 모습','Current look'):t('처음과 비교','Compare');
  compare.setAttribute('aria-pressed',String(before));
  dye.disabled=!enabled;
  dye.style.setProperty('--iris',palette[v.dyes?.eyes]||(body==='male'?'#3e6880':'#a1516f'));
  stamp.textContent=cloth?(sample&&!before?t('원단 미리보기','Fabric preview'):t('현재 착용','Wearing')):before?t('변경 전','Before'):
   preview?t('의상 시착 중','Trying on'):t('현재 모습','Current look');
  name.textContent=cloth?t('의상 색상·원단','Colors & fabrics'):nameOf(studioFaces,model.face)+' · '+
   (key==='skin'?nameOf(studioSkins,model.skin):nameOf(eyeShapes,model.eyeShape));
  art.setAttribute('aria-label',stamp.textContent+' · '+name.textContent);
  if(cloth){
   const {top,bottom,shoes,...dyes}=saved.dyes||{};
   const style=Number(fabric.dataset.fabric);
   fabric.toggleAttribute('data-before',before);
   renderAvatar(art,sample&&!before?{...saved,dyes,fair:{style}}:saved,{decorative:true});
  }else{
   renderAvatar(art,model,{outfit,frame:detailFrame('closeup',outfit),zoom:true,decorative:true});
  }
  if(!status.textContent)status.textContent=cloth?t('현재 입은 옷에 적용돼요.','Applies to what you’re wearing.'):
   closed?t('눈매 카드는 방긋 표정으로 보여요.','Eyes are shown with a smile on the cards.'):
   preview?t('외모만 저장해요. 상품은 구매하지 않아요.','Only your look is saved. No purchase.'):
   t('선택하면 캐릭터별로 바로 저장해요.','Changes save instantly for each model.');
 }
 function render(v,outfit,enabled,preview,saved){
  if(!sheet.open||panel.hidden)return;
  const body=v.body||'female',eyeShape=v.eyeShape||'classic';
  if(!initial.has(body))initial.set(body,{eyeShape,face:v.face,skin:v.skin,dyes:v.dyes});
  if(!state){width=pages.clientWidth;pages.scrollLeft=0;}
  if(body!==state?.body){before=false;delete fabric.dataset.fabric;}
  state={v:{...v,eyeShape},outfit,enabled,preview,body,saved};
  fabric.dispatchEvent(new Event('fabric-refresh'));
  paint();
 }
 function release(){
  state=null;index=0;before=false;initial.clear();
  releaseAvatar(art);
  for(const thumb of pages.querySelectorAll('.choice-art'))releaseAvatar(thumb);
 }
 return {render,release};
}
