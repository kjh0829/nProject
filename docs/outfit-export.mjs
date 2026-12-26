import {regions} from './journey-content/expansion.mjs';
import {msg} from './locale.mjs';
import {readAvatar} from './avatar-store.mjs';
import {createAvatarImage} from './avatar-runtime.mjs?canvas=studio-wrap-v11';
import {collectionOf,unlockedPrizes} from './collection-core.mjs';
import {readJourney} from './journey-saves.mjs';

import {language} from './locale.mjs';
import {signature,hasSky} from './showcase-core.mjs';
const t=(ko,en)=>language==='en'?en:ko;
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
function setDesign(c,h,id,dark,light){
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
 if(light==='warm'||light==='cool'){
  const x=light==='warm'?50:850,shade=c.createRadialGradient(x,160,8,x,160,880);
  shade.addColorStop(0,light==='warm'?'#ffcf82db':'#88dffcda');shade.addColorStop(1,'#ffffff00');
  c.fillStyle=shade;c.fillRect(0,0,900,h);
 }
 c.restore();
}
export async function createOutfitCard(value,name,prize,pair,options={}) {
 const {format,scene,light,face,camera,filter}=options;
 const cover=format==='cover',phone=format==='phone',close=camera==='portrait';
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=phone?1600:1200;
 const c=canvas.getContext('2d'),h=canvas.height;
 if(!c)throw Error(msg('이미지 저장을 지원하지 않는 브라우저입니다.'));
 const id=scene&&scene!=='current'?scene:prize?.id||'studio';
 const dark=['night','studioAurora','starlight-station'].includes(id);
 const ink=dark?'#fff4dc':'#4d304a',accent=dark?'#ffe39b':'#851344';
 setDesign(c,h,id,dark,light);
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
 for(const [i,cx] of positions.entries()){
  const model=pair?pair[i]:value;
  const actor=face&&face!=='current'?{...model,face}:model;
  const character=await createAvatarImage(actor,{width:pair?404:760,height:bottom-start,highResolution:true,framing:close?'portrait':'full'});
  c.save();
  if(!close){
   c.fillStyle='#39254238';c.beginPath();c.ellipse(cx,bottom-35,pair?132:180,23,0,0,Math.PI*2);c.fill();
  }else{
   c.beginPath();c.roundRect(cx-character.width/2,(start+bottom-character.height)/2,character.width,character.height,character.width*.44);c.clip();
  }
  if((camera==='mirror')!==!!i){c.translate(cx*2,0);c.scale(-1,1);}
  c.shadowBlur=!light||light==='natural'?9:24;c.shadowOffsetY=5;
  c.shadowColor=light==='warm'?'#ffc572':light==='cool'?'#9edfff':'#321a4536';
  c.drawImage(character,cx-character.width/2,close?(start+bottom-character.height)/2:bottom-character.height);
  c.restore();character.width=character.height=0;
 }
 c.textAlign='center';
 if(!phone){
  c.fillStyle=ink;c.font=cover?'italic bold 65px Georgia, serif':'bold 32px sans-serif';
  c.fillText(name.trim().slice(0,20)||msg('나의 별빛 코디'),450,1105,760);
  c.font='20px sans-serif';
  c.fillText(id===prize?.id?prize.symbol+'   '+prize.badge:pair?'RUNWAY POP   /   DUO':msg('나만의 코디 컬렉션'),450,1152,760);
  if(cover){c.strokeStyle=accent;c.lineWidth=2;c.strokeRect(22,22,856,h-44);}
 }
 // Apply to the complete print, including text. Canvas filter isn't universal on mobile.
 if(filter==='mono'||filter==='film'){
  const pixels=c.getImageData(0,0,900,h),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   if(filter==='mono'){d[i]=d[i+1]=d[i+2]=d[i]*.299+d[i+1]*.587+d[i+2]*.114;}
   else{d[i]=d[i]*.92+23;d[i+1]=d[i+1]*.91+13;d[i+2]=d[i+2]*.83+15;}
  }
  c.putImageData(pixels,0,0);
 }
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error(msg('PNG를 저장하지 못했어요.'))),'image/png'));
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
picker('camera',t('구도','Camera'),{full:t('전신','Full length'),mirror:t('반대 방향','Reverse'),portrait:t('인물 사진','Portrait')});
picker('face',t('표정','Expression'),{current:t('그대로','As saved'),smile:t('방긋','Smile'),sparkle:t('반짝','Sparkle'),calm:t('느긋','Calm')});
picker('scene',t('촬영 배경','Set'),{current:t('현재 배경','Current'),studio:t('봄빛','Spring'),paper:t('리넨','Linen'),night:t('별밤','Night sky'),studioAurora:t('오로라','Aurora')});
picker('light',t('조명','Light'),{natural:t('자연광','Daylight'),warm:t('노을','Sunset'),cool:t('달빛','Moonlight')});
picker('filter',t('필터','Filter'),{clear:t('기본','Clear'),film:t('필름','Film'),mono:t('흑백','Mono')});
function refreshSets(){
 const v=readAvatar().value;
 for(const [key,open,title,req] of [['night',hasSky(v),t('별밤','Night sky'),t('스탬프 3개','3 stamps')],
  ['studioAurora',signature(v).level>=3,t('오로라','Aurora'),t('지역 수집 75%','75% collection')]]){
  const option=options.scene.querySelector('[value="'+key+'"]');
  option.disabled=!open;option.textContent=title+(open?'':' · '+req);
  if(!open&&option.selected)options.scene.value='current';
 }
}
refreshSets();
window.addEventListener('teum-avatar-changed',refreshSets);
const button=document.getElementById('outfit-export-button');
const status=document.getElementById('outfit-export-status');
const preview=document.getElementById('outfit-export-preview');
let imageURL=null,revision=0;
function discard(){
 revision++;
 if(imageURL)URL.revokeObjectURL(imageURL);
 imageURL=null;preview.hidden=true;preview.replaceChildren();status.textContent='';
}
controls.addEventListener('change',discard);
document.getElementById('outfit-card-name').addEventListener('input',discard);
document.getElementById('duo-studio').addEventListener('change',discard);
document.getElementById('duo-studio').addEventListener('click',e=>{if(e.target.closest('#duo-toggle'))discard();});
document.getElementById('fitting-sheet').addEventListener('close',discard);
button.addEventListener('click',async()=>{
 if(button.disabled)return;
 discard();refreshSets();const snapshot=revision;
 button.disabled=true;status.textContent=msg('저장된 코디로 카드를 만들고 있어요…');
 try {
  const avatar=readAvatar();
  if(!avatar.writable)throw Error(msg('저장된 코디를 읽지 못했어요.'));
  const prize=unlockedPrizes(readJourney().value).find(p=>p.id===collectionOf(avatar.value).background);
  const name=document.getElementById('outfit-card-name').value;
  const blob=await createOutfitCard(avatar.value,name,prize,document.getElementById('duo-studio').getPair?.(),
   Object.fromEntries(Object.entries(options).map(([key,select])=>[key,select.value])));
  if(snapshot!==revision)return;
  if(imageURL)URL.revokeObjectURL(imageURL);
  imageURL=URL.createObjectURL(blob);
  const image=new Image();image.src=imageURL;image.alt=(name.trim()||msg('나의 별빛 코디'))+msg(' · 저장할 코디 카드');
  const save=document.createElement('a');save.href=imageURL;save.download='runway-pop-outfit.png';save.textContent=msg('PNG 이미지 저장');
  preview.replaceChildren(image,save);preview.hidden=false;
  const file=new File([blob],'runway-pop-outfit.png',{type:'image/png'});
  let shareable=false;
  try{shareable=!!navigator.canShare?.({files:[file]});}catch{}
  if(shareable){
   const share=document.createElement('button');share.type='button';share.textContent=msg('코디 카드 공유');
   share.onclick=async()=>{try{await navigator.share({files:[file],title:msg('런웨이팝 · 내 코디')});}catch(error){status.textContent=error.name==='AbortError'?msg('공유를 취소했어요.'):msg('PNG 이미지 저장을 이용해 주세요.');}};
   preview.append(share);
  }
  status.textContent=msg('카드를 만들었어요. 휴대폰에서는 이미지를 길게 눌러 저장할 수도 있어요.');
 }catch(error){if(snapshot===revision)status.textContent=error.message||msg('카드를 만들지 못했어요. 다시 시도해 주세요.');}
 finally{button.disabled=false;}
});
