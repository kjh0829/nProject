import {guardDialog} from './dialog-back.mjs';
import {motionAllowed,playGesture} from './studio-movement.mjs';
import {regions} from './journey-content/expansion.mjs';
import {msg} from './locale.mjs';
import {studioFaces} from './avatar-data.mjs';
import {readAvatar} from './avatar-store.mjs';
import {expressionFrame} from './fitting-tools.mjs';
import {createAvatarImage,renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {collectionOf,unlockedPrizes} from './collection-core.mjs';
import {readJourney} from './journey-saves.mjs';
import {currentModel,runwayLooks} from './runway-core.mjs';
import {canPhotograph} from './tour-keepsakes.mjs';
import {scenery} from './landscape.mjs';

import {language} from './locale.mjs';
import {signature,hasSky} from './showcase-core.mjs';
const t=(ko,en)=>language==='en'?en:ko;
const places=()=>unlockedPrizes(window.runway?.records?{records:window.runway.records}:readJourney().value);
const palettes={
 studio:['#fff5de','#e9b2c7'],'citrus-lane':['#fff2bd','#d9ac82'],'glass-garden':['#ecfff3','#97bdb0'],
 'starlight-station':['#403852','#9d8daf'],'prism-workshop':['#e9f8ff','#9cb2d1'],
 night:['#18173b','#574583'],studioAurora:['#152750','#177267'],paper:['#f2eddf','#c6baaa']
};
function star(c,x,y,r){
 c.beginPath();
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,d=i%2?r*.22:r;
  c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
 }
 c.fill();
}
function setDesign(c,h,id,dark){
 const region=regions.find(r=>r.id===id);
 const colors=region?['#fff1d7',region.color]:palettes[id]||palettes.studio;
 const gradient=c.createLinearGradient(0,0,660,h);
 colors.forEach((color,i)=>gradient.addColorStop(i,color));
 c.fillStyle=gradient;c.fillRect(0,0,900,h);
 c.save();
 c.fillStyle='#fff9f129';
 c.strokeStyle='#fff9f18c';c.lineWidth=2;
 c.beginPath();c.ellipse(450,h*.49,356,h*.404,0,0,Math.PI*2);c.fill();c.stroke();
 if(id==='studioAurora'){
  for(let i=0;i<70;i++){
   const y=h*.4-i*5;
   c.strokeStyle=i<30?'#82ffec24':'#b9bbff1c';c.lineWidth=7;
   c.beginPath();c.moveTo(0,y);c.bezierCurveTo(450,y-620,530,740-i*8,900,y-150);c.stroke();
  }
 }
 c.fillStyle=dark?'#ffe4b6':'#fffdf0';
 for(let i=0;i<(dark?76:18);i++)star(c,36+i*317%824,h*.15+i*229%(h*.68),3+i*5%13);
 c.restore();
}
function lightSet(c,h,light){
 if(light==='warm'||light==='cool'){
  const x=light==='warm'?50:850,shade=c.createRadialGradient(x,160,8,x,160,880);
  shade.addColorStop(0,light==='warm'?'#ffcf82db':'#88dffcda');shade.addColorStop(1,'#ffffff00');
  c.fillStyle=shade;c.fillRect(0,0,900,h);
 }
}
export async function createOutfitCard(value,name,prize,pair,options={}) {
 const canvas=await paintCard(value,name,prize,pair,options);
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error(msg('PNG를 저장하지 못했어요.'))),'image/png'));
}
// Use exactly the fixed landscape shown behind the regional cover. Names
// and wardrobe data are drawn separately, never embedded in an SVG.
async function drawRegion(c,h,prize,phone){
 const image=new Image();
 const sky=scenery(prize.id,'print-region').replace('<svg ','<svg width="900" height="'+h+'" ');
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sky);
 await image.decode();
 c.drawImage(image,0,0,900,h);
 if(!phone){
  const shade=c.createLinearGradient(0,0,0,h);
  for(const [at,opacity] of [[0,.82],[.14,.58],[.25,0],[.78,0],[.9,.66],[1,.88]]){
   shade.addColorStop(at,'rgba(39,19,49,'+opacity+')');
  }
  c.fillStyle=shade;c.fillRect(0,0,900,h);
 }
}
async function paintCard(value,name,prize,pair,options,scale=1,isCurrent=()=>true,receive){
 const {format,scene,light,face,camera,filter,pose='idle'}=options;
 const cover=format==='cover',phone=format==='phone',upperBody=camera==='upper';
 const close=camera==='portrait'||upperBody;
 const canvas=document.createElement('canvas'),h=phone?1600:1200;canvas.width=900*scale;canvas.height=h*scale;
 const c=canvas.getContext('2d');
 if(!c)throw Error(msg('이미지 저장을 지원하지 않는 브라우저입니다.'));
 const id=scene&&scene!=='current'?scene:prize?.id||'studio';
 const regional=scene==='region'&&!!prize;
 const dark=regional||['night','studioAurora','starlight-station'].includes(id);
 const ink=dark?'#fff4dc':'#4d304a',accent=dark?'#ffe39b':'#851344';
 c.scale(scale,scale);
 if(regional)await drawRegion(c,h,prize,phone);
 else setDesign(c,h,id,dark);
 lightSet(c,h,light);
 c.fillStyle=accent;
 c.font='bold 32px sans-serif';
 if(cover){
  c.textAlign='center';c.font='bold 122px Georgia, serif';c.fillText('RUNWAY',450,124,805);
  c.font='bold 26px sans-serif';c.fillText('P O P    /    S T Y L E    I S S U E',450,163);
 }else if(!phone){
  c.fillText(msg('런웨이팝'),62,64);c.fillStyle=ink;
  c.font='18px sans-serif';c.fillText(pair?'DUO  /  RUNWAY POP':msg('별빛 배달 여행 · 내 코디'),62,100);
 }
 const start=phone?318:cover?184:110,bottom=h-(phone?174:cover?170:140);
 const positions=pair?[252,648]:[450];
 // Only the small on-screen proof borrows articulated layers. Capture and
 // enlargement always render a fresh, settled pose, even mid-gesture.
 const animate=receive&&pose!=='idle'&&!close&&motionAllowed()&&filter!=='film'&&filter!=='mono';
 const background=animate?c.getImageData(0,0,canvas.width,canvas.height):null;
 const actors=[];
 function dispose(){
  for(const {character,rig} of actors){
   rig?.close();character.width=character.height=0;
  }
  actors.length=0;
 }
 function drawActor(character,i,cx){
  // The renderer returns the fitted sprite, often narrower than its bounds.
  const w=character.width/scale,height=character.height/scale;
  const y=close?(start+bottom-height)/2:bottom-height;
  c.save();
  if(close){
   c.beginPath();c.roundRect(cx-w/2,y,w,height,w*.44);c.clip();
  }
  if((camera==='mirror')!==!!i){c.translate(cx*2,0);c.scale(-1,1);}
  c.shadowBlur=!light||light==='natural'?9:24;c.shadowOffsetY=5;
  c.shadowColor=light==='warm'?'#ffc572':light==='cool'?'#9edfff':'#321a4536';
  c.shadowBlur*=scale;c.shadowOffsetY*=scale;
  c.drawImage(character,cx-w/2,y,w,height);
  c.restore();
 }
 function caption(){
 c.textAlign='center';
 if(!phone){
  c.fillStyle=ink;c.font=cover?'italic bold 65px Georgia, serif':'bold 32px sans-serif';
  c.fillText(name.trim().slice(0,20)||msg('나의 별빛 코디'),450,1105,760);
  c.font='20px sans-serif';
  c.fillText(regional||id===prize?.id?prize.symbol+'   '+prize.badge:pair?'RUNWAY POP   /   DUO':msg('나만의 코디 컬렉션'),450,1152,760);
  if(cover){c.strokeStyle=accent;c.lineWidth=2;c.strokeRect(22,22,856,h-44);}
 }
 }
 let transferred=false;
 try{
  for(const [i,cx] of positions.entries()){
   const model=pair?pair[i]:value;
   const actor=face&&face!=='current'?{...model,face}:model;
   let rig;
   const character=await createAvatarImage(actor,{
    width:Math.round((pair?404:760)*scale),height:Math.round((bottom-start)*scale),
    isCurrent,pose,floor:!close,highResolution:scale===1,framing:close?'portrait':'full',upperBody,
    onPoseRig:animate?r=>{rig=r}:undefined
   });
   actors.push({character,rig,i,cx});
   drawActor(character,i,cx);
  }
  caption();
  if(animate&&actors.every(a=>a.rig)){
   receive({
    draw(frame){
     c.putImageData(background,0,0);
     for(const {character,rig,i,cx} of actors){
      rig.draw(frame);drawActor(character,i,cx);
     }
     caption();
    },
    close:dispose
   });
   transferred=true;
  }
 }finally{if(!transferred)dispose()}
 // Apply to the complete print, including text. Canvas filter isn't universal on mobile.
 if(filter==='mono'||filter==='film'){
  const pixels=c.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   if(filter==='mono'){d[i]=d[i+1]=d[i+2]=d[i]*.299+d[i+1]*.587+d[i+2]*.114;}
   else{d[i]=d[i]*.92+23;d[i+1]=d[i+1]*.91+13;d[i+2]=d[i+2]*.83+15;}
  }
  c.putImageData(pixels,0,0);
 }
 return canvas;
}

const controls=document.createElement('div');
controls.className='photo-controls';
document.getElementById('outfit-card-name').closest('label').before(controls);
const options={};
function picker(key,title,choices){
 const label=document.createElement('label'),select=document.createElement('select');
 label.textContent=title;select.id='photo-'+key;
 for(const [id,text] of Object.entries(choices))select.add(new Option(text,id));
 options[key]=select;label.append(select);controls.append(label);
}
picker('format',t('사진 종류','Format'),{card:t('코디 카드','Card'),cover:t('잡지 표지','Cover'),phone:t('배경화면 9:16','Wallpaper 9:16')});
picker('camera',t('구도','Camera'),{full:t('전신','Full length'),mirror:t('반대 방향','Reverse'),portrait:t('인물 사진','Portrait'),upper:t('상반신','Upper body')});
picker('face',t('표정','Expression'),{current:t('그대로','Saved'),...Object.fromEntries(studioFaces.map(f=>[f.id,f.name]))});
picker('pose',t('포즈','Pose'),{idle:t('기본','Idle'),wave:t('인사','Wave'),victory:t('승리','Victory'),runway:t('런웨이','Runway')});
picker('scene',t('촬영 배경','Set'),{current:t('현재 배경','Current'),studio:t('봄빛','Spring'),paper:t('리넨','Linen'),night:t('별밤','Night sky'),studioAurora:t('오로라','Aurora')});
picker('light',t('조명','Light'),{natural:t('자연광','Daylight'),warm:t('노을','Sunset'),cool:t('달빛','Moonlight')});
picker('filter',t('필터','Filter'),{clear:t('기본','Clear'),film:t('필름','Film'),mono:t('흑백','Mono')});
function refreshSets(){
 const v=readAvatar().value;
 for(const [key,open,title,req] of [['night',hasSky(v),t('별밤','Night sky'),t('코디 스탬프 3개','3 daily look stamps')],
  ['studioAurora',signature(v).level>=3,t('오로라','Aurora'),t('지역 수집 75%','75% collection')]]){
  const option=options.scene.querySelector('[value="'+key+'"]');
  option.disabled=!open;option.textContent=title+(open?'':' · '+req);
  if(!open&&option.selected)options.scene.value='current';
 }
}
refreshSets();

const button=document.getElementById('outfit-export-button');
button.classList.add('panel-icon');
const status=document.getElementById('outfit-export-status');
const preview=document.getElementById('outfit-export-preview');
// The selectors remain the data model and the fallback when artwork is
// unavailable. Only the current strip is rendered, even for a two-model shoot.
const live=document.createElement('div'),bar=document.createElement('div'),strip=document.createElement('div');
const sheet=document.getElementById('fitting-sheet'),duo=document.getElementById('duo-studio');
const caption=document.getElementById('outfit-card-name');
const shot=document.createElement('div');
shot.className='photo-create';
caption.parentElement.before(shot);
shot.append(caption.parentElement,button);
button.setAttribute('aria-label',t('선택한 코디로 사진 촬영','Create photo with selected outfit'));
button.dataset.short=t('촬영','Create');
live.className='photo-live';bar.className='photo-tools';strip.className='photo-strip';
live.setAttribute('role','button');live.tabIndex=0;live.setAttribute('aria-haspopup','dialog');
live.dataset.enlarge=t('크게 보기','Enlarge');
live.setAttribute('aria-label',t('촬영할 코디 크게 보기','Enlarge photo preview'));
const zoom=document.createElement('dialog'),zoomTitle=document.createElement('h2');
const print=document.createElement('div'),closeZoom=document.createElement('button');
zoom.id='photo-enlarged';zoomTitle.id='photo-enlarged-title';
zoom.setAttribute('aria-labelledby',zoomTitle.id);
closeZoom.type='button';closeZoom.textContent=t('닫기','Close');
closeZoom.onclick=()=>zoom.close();
zoom.append(zoomTitle,print,closeZoom);document.body.append(zoom);
zoom.onclose=()=>{clearCanvas(print);if(live.isConnected&&sheet.open)live.focus({preventScroll:true});};
live.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();live.click();}};
live.onclick=async()=>{
 if(!visible()||zoom.open)return;
 const {avatar,pair,prize}=shooting(),name=caption.value;
 const current=()=>zoom.open&&visible()&&id===ticket;
 const id=ticket;
 zoomTitle.textContent=(pair?t('두 명 함께 촬영','Duo photo'):source.selectedOptions[0].textContent)+' · '+(name.trim().slice(0,20)||msg('나의 별빛 코디'));
 print.textContent=t('불러오는 중…','Loading…');zoom.showModal();
 if(globalThis.runway)guardDialog(zoom,live);
 try{
  const image=await paintCard(avatar,name,prize,pair,values(),.85,current);
  if(!current()){image.width=image.height=0;return;}
  image.setAttribute('role','img');image.setAttribute('aria-label',zoomTitle.textContent);
  print.replaceChildren(image);
 }catch{if(current())print.textContent=t('미리보기를 불러오지 못했어요.','Preview unavailable.');}
};
// Keep unowned try-ons in a separate proof. A purchased try-on is a valid
// subject without an extra wardrobe write or a change to the duo models.
const proof=document.createElement('div');
proof.className='photo-proof';
proof.innerHTML=`<div class="try-proof" hidden><div></div><span>${t('미보유 · 비교만','Preview only')}</span></div>
 <div class="saved-proof"><span>${t('촬영 대상','In the photo')}</span></div>`;
const trial=proof.querySelector('.try-proof'),trialArt=trial.firstElementChild;
proof.querySelector('.saved-proof').prepend(live);
const source=document.createElement('select'),subjects=document.createElement('div');
source.id='photo-source';source.setAttribute('aria-label',t('촬영할 코디','Photo outfit'));
subjects.className='photo-subjects';
duo.before(proof,subjects);subjects.append(source,duo);
let selection=null,cover=null,autoName='';
const subjectKey=look=>look.body+'-'+look.slot;
function photoChoices(preferred){
 const v=readAvatar().value;
 source.replaceChildren(new Option(t('현재 착용','Wearing now'),'current'));
 if(selection&&canPhotograph(v,selection))source.add(new Option(t('미리 입은 코디','Try-on'),'preview'));
 for(const look of runwayLooks(v)){
  if(!look.slot||!canPhotograph(v,look))continue;
  const type=look.body==='male'?t('남성','Men'):t('여성','Women');
  source.add(new Option(type+' '+look.slot+' · '+look.name,subjectKey(look)));
 }
 if(cover&&canPhotograph(v,cover.look))source.add(new Option(t('사진 속 원본','Original cover'),'cover'));
 if([...source.options].some(o=>o.value===preferred))source.value=preferred;
 source.hidden=source.options.length===1;
}
function photoPrize(scene){
 const id=scene==='region'?cover?.region:collectionOf(readAvatar().value).background;
 return places().find(p=>p.id===id);
}
// Preview, enlarged proof, printed PNG and the browser share sheet all
// resolve the same explicit subject, including the saved fabric and dyes.
function shooting(){
 const v=readAvatar().value;
 const pair=duo.querySelector('#duo-toggle[aria-pressed=true]')?duo.getPair():null;
 const prize=photoPrize(options.scene.value);
 if(pair||source.value==='current')return {avatar:v,pair,prize};
 const look=source.value==='preview'?selection:source.value==='cover'?cover?.look:
  runwayLooks(v).find(l=>l.slot&&subjectKey(l)===source.value);
 if(!canPhotograph(v,look))throw Error(t('촬영할 코디를 다시 선택해 주세요.','Choose the photo outfit again.'));
 return {avatar:{...look,fair:{style:look.fabric||0}},pair,prize};
}
function prefill(){
 if(!caption.value||caption.value===autoName){
  const {avatar,pair}=shooting();
  const name=source.value==='cover'?photoPrize('region')?.name:avatar.slot?avatar.name:'';
  autoName=pair?'':(name||'').slice(0,20);
  caption.value=autoName;
 }
}
function comparePhoto(pair,settings){
 trial.hidden=!!pair||!selection||canPhotograph(readAvatar().value,selection);
 if(!trial.hidden){
  proof.querySelector('.saved-proof span').textContent=source.value==='current'?t('현재 착용 · 촬영','Worn · in photo'):t('촬영 대상','In the photo');
  const model={...selection,fair:{style:selection.fabric||0}};
  if(settings.face!=='current')model.face=settings.face;
  renderAvatar(trialArt,model,{outfit:model.equipped,pose:settings.pose,mini:true,decorative:true});
 }
 else releaseAvatar(trialArt);
}
controls.before(bar,strip);

let active='format',ticket=0,timer,photoMotion;
const values=()=>Object.fromEntries(Object.entries(options).map(([key,el])=>[key,el.value]));
function clearCanvas(host){
 for(const c of host.querySelectorAll('canvas'))c.width=c.height=0;
 host.replaceChildren();
}
function clearPhoto(){
 photoMotion?.dispose();
 if(zoom.open)zoom.close();
 clearTimeout(timer);ticket++;
 clearCanvas(live);clearCanvas(strip);releaseAvatar(trialArt);
}
function visible(){return sheet.open&&!document.hidden&&!sheet.classList.contains('card-ready')&&!controls.closest('[hidden]');}
function updatePhoto(){
 if(!visible())return;
 refreshSets();
 for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.photoTool===active));
 const select=options[active];
 const group=document.createElement('span');
 group.className='photo-label';
 group.textContent=select.parentNode.firstChild.textContent+' · '+select.selectedOptions[0].textContent;
 const choices=document.createElement('div');choices.className='photo-choices';choices.dataset.group=active;
 for(const option of select.options){
  const b=document.createElement('button');b.type='button';
  b.dataset.photoValue=option.value;b.disabled=option.disabled;
  b.setAttribute('aria-pressed',String(option.selected));
  b.textContent=option.textContent;
  b.onclick=()=>{
   const offset=choices.scrollLeft;
   select.value=option.value;
   select.dispatchEvent(new Event('change',{bubbles:true}));
   strip.querySelector('.photo-choices').scrollLeft=offset;
   strip.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  };
  choices.append(b);
 }
 clearCanvas(strip);strip.append(group,choices);
 schedulePhoto();
}
function schedulePhoto(){
 photoMotion?.dispose();
 if(zoom.open)zoom.close();
 clearTimeout(timer);
 if(!visible())return;
 const id=++ticket;
 live.setAttribute('aria-busy','true');
 timer=setTimeout(async()=>{
  const current=()=>id===ticket&&visible();
  try{
   const {avatar,pair,prize}=shooting(),settings=values();
   comparePhoto(pair,settings);
   const draft=(opts,size)=>paintCard(avatar,caption.value,opts.scene===settings.scene?prize:photoPrize(opts.scene),pair,opts,size,current);
   let rig;
   const frame=await paintCard(avatar,caption.value,prize,pair,settings,.32,current,
    active==='pose'?r=>{rig=r}:undefined);
   if(!current()){rig?.close();frame.width=0;return;}
   clearCanvas(live);live.append(frame);
   if(rig)photoMotion=playGesture(frame,settings.pose,rig,()=>current()&&!zoom.open);
   live.setAttribute('aria-busy','false');
   if(getComputedStyle(strip).display==='none')return;
   for(const b of strip.querySelectorAll('button')){
    if(!current())return;
    const value=b.dataset.photoValue;
    const subject=pair?.[0]||avatar;
    const thumb=active==='face'
     ?await createAvatarImage(value==='current'?subject:{...subject,face:value},
       {frame:expressionFrame,width:132,height:132,thumbnail:true,isCurrent:current})
     :active==='pose'
      ?await createAvatarImage(settings.face==='current'?subject:{...subject,face:settings.face},
        {pose:value,width:124,height:180,thumbnail:true,isCurrent:current})
      :await draft({...settings,[active]:value},.12);
    if(!current()){thumb.width=0;return;}
    thumb.setAttribute('aria-hidden','true');
    b.querySelector('canvas')?.remove();
    b.prepend(thumb);
   }
  }catch{
   if(!current())return;
   live.setAttribute('aria-busy','false');
   clearCanvas(live);live.textContent=t('미리보기를 불러오지 못했어요.','Preview unavailable.');
  }
 },80);
}
const toolLabels={
 format:t('종류','Size'),camera:t('구도','View'),face:t('표정','Face'),pose:t('포즈','Pose'),
 scene:t('배경','Set'),light:t('조명','Light'),filter:t('필터','Filter')
};
for(const [key,select] of Object.entries(options)){
 const b=document.createElement('button');
 b.type='button';b.dataset.photoTool=key;
 b.title=select.parentNode.firstChild.textContent;
 b.textContent=toolLabels[key];
 b.setAttribute('aria-label',b.title);
 b.onclick=()=>{active=key;updatePhoto();};
 bar.append(b);
}
controls.addEventListener('change',updatePhoto);
caption.addEventListener('input',schedulePhoto);
duo.addEventListener('change',schedulePhoto);
duo.addEventListener('click',e=>{if(e.target.closest('#duo-toggle')){prefill();schedulePhoto();}});
source.onchange=()=>{discard();prefill();updatePhoto();};
sheet.addEventListener('close',()=>{
 selection=null;cover=null;source.replaceChildren();clearPhoto();
 if(caption.value===autoName)caption.value='';
 autoName='';
});
window.addEventListener('teum-avatar-changed',()=>{
 discard();
 if(visible()){photoChoices(source.value);prefill();updatePhoto();}
});
document.addEventListener('visibilitychange',()=>document.hidden?clearPhoto():updatePhoto());
export function openPhoto(tryOn=null,photo={}){
 const v=readAvatar().value;
 const current=currentModel(v);
 selection=tryOn?.equipped?tryOn:tryOn?{...current,equipped:{...current.equipped,...tryOn}}:null;
 cover=photo.cover||null;
 active='format';trial.hidden=true;
 options.scene.querySelector('[value=region]')?.remove();
 options.face.value='current';options.pose.value='idle';
 if(cover||photo.slot){
  caption.value='';options.camera.value='full';options.format.value='card';
  options.light.value='natural';options.filter.value='clear';options.scene.value='current';
 }
 if(cover){
  const place=photoPrize('region');
  if(place){
   options.scene.add(new Option(place.name,'region'));
   options.scene.value='region';
  }
  options.pose.value=cover.pose;
 }
 photoChoices(cover?'cover':photo.slot?subjectKey(photo):'preview');
 prefill();
 sheet.querySelector('.sheet-content').scrollTop=0;
 updatePhoto();
}

let imageURL=null,revision=0;
function discard(){
 revision++;
 if(imageURL)URL.revokeObjectURL(imageURL);
 imageURL=null;preview.hidden=true;preview.replaceChildren();status.textContent='';
 sheet.classList.remove('card-ready');
}
controls.addEventListener('change',discard);
caption.addEventListener('input',discard);
duo.addEventListener('change',discard);
duo.addEventListener('click',e=>{if(e.target.closest('#duo-toggle'))discard();});
sheet.addEventListener('close',discard);
button.addEventListener('click',async()=>{
 if(button.disabled)return;
 discard();refreshSets();const snapshot=revision;
 button.disabled=true;status.textContent=t('선택한 코디로 사진을 만들고 있어요…','Creating your photo…');
 try {
  if(!readAvatar().writable)throw Error(msg('저장된 코디를 읽지 못했어요.'));
  const {avatar,prize,pair}=shooting();
  const name=document.getElementById('outfit-card-name').value;
  const blob=await createOutfitCard(avatar,name,prize,pair,values());
  if(snapshot!==revision)return;
  if(imageURL)URL.revokeObjectURL(imageURL);
  imageURL=URL.createObjectURL(blob);
  const image=new Image();image.src=imageURL;image.alt=(name.trim()||msg('나의 별빛 코디'))+msg(' · 저장할 코디 카드');
  const save=document.createElement('a');save.href=imageURL;save.download='runway-pop-outfit.png';save.textContent=msg('PNG 이미지 저장');
  const actions=document.createElement('div');actions.className='print-actions';
  save.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>');
  actions.append(save);preview.replaceChildren(image,actions);preview.hidden=false;
  const file=new File([blob],'runway-pop-outfit.png',{type:'image/png'});
  let shareable=false;
  try{shareable=!!navigator.canShare?.({files:[file]});}catch{}
  if(shareable){
   const share=document.createElement('button');share.type='button';share.textContent=msg('코디 카드 공유');
   share.onclick=async()=>{try{await navigator.share({files:[file],title:msg('런웨이팝 · 내 코디')});}catch(error){status.textContent=error.name==='AbortError'?msg('공유를 취소했어요.'):msg('PNG 이미지 저장을 이용해 주세요.');}};
   share.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 11 8-5M8 13l8 5"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg>');
   actions.append(share);
  }
  status.textContent=msg('카드를 만들었어요. 휴대폰에서는 이미지를 길게 눌러 저장할 수도 있어요.');
  // Only use the finished image once its dimensions are known.
  await image.decode();
  if(snapshot!==revision)return;
  if(!globalThis.runway){preview.scrollIntoView({block:'end'});return;}
  clearPhoto();
  sheet.classList.add('card-ready');
  // Keep the PNG's intrinsic aspect ratio out of WebKit's grid track sizing.
  const frame=document.createElement('div');
  frame.className='print-frame';preview.prepend(frame);frame.append(image);
  sheet.querySelector('.sheet-content').scrollTop=0;
  const again=document.createElement('button');
  again.type='button';again.id='photo-edit';again.textContent=t('다시 꾸미기','Edit');
  again.onclick=()=>{
   discard();updatePhoto();
   button.focus();
  };
  actions.prepend(again);
  save.focus({preventScroll:true});
 }catch(error){if(snapshot===revision)status.textContent=error.message||msg('카드를 만들지 못했어요. 다시 시도해 주세요.');}
 finally{button.disabled=false;}
});
