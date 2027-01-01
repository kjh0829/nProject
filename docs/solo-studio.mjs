import {scenery} from './landscape.mjs';
import {readAvatar} from './avatar-store.mjs';
import {regionPrizes,unlockedPrizes} from './collection-core.mjs';
import {runwayLooks} from './runway-core.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {guardDialog} from './dialog-back.mjs';
import {confirmAction} from './confirm-action.mjs';
import {language} from './locale.mjs';
import {stageEntry} from './stage-entry.mjs';
import {readJourney} from './journey-saves.mjs';
import {tourMilestones,weeklyCover,coverTones,restyleOptions,restyledCover,canPhotograph} from './tour-keepsakes.mjs';
import {navigateTo} from './navigation.mjs';
import {calendar} from './fair-core.mjs';
import {memberNow} from './week-core.mjs';
import {palette} from './atelier-color.mjs';
import {currentLevel} from './campaign.mjs';

const t=(ko,en)=>language==='en'?en:ko;
// Each place offers a prompt, not a score. Both models can use their current
// clothes; no target colour, item, social post or price is required.
const prompts={
 'citrus-lane':t('첫 편지를 배달하는 날','A first letter to deliver'),
 'glass-garden':t('봄을 깨우는 정원사','The first gardener of spring'),
 'starlight-station':t('별빛 열차를 타는 밤','A night on the starlight train'),
 'prism-workshop':t('빛으로 지은 드레스 코드','An outfit woven from light'),
 'shell-bay':t('파도를 따라 여름 산책','A summer stroll by the waves'),
 'apple-pier':t('사과 향 가득한 소풍','An apple orchard picnic'),
 'snow-lake':t('얼음 위 첫 무도회','First ball on the ice'),
 'ribbon-post':t('비밀 선물을 전하러 가요','A secret gift delivery'),
 'brass-tower':t('다섯 시의 시계 수리공','The five o’clock clockmaker'),
 'moon-bridge':t('보름달을 향한 발걸음','Steps under the full moon'),
 'melon-market':t('달콤한 주말 장보기','A sweet weekend at the market'),
 'ivy-maze':t('비밀의 문을 찾는 탐험가','Explorer of the hidden gate'),
 'coral-reef':t('산호 궁전의 초대장','An invitation to the coral palace'),
 'cocoa-hill':t('따뜻한 코코아 한 잔','A cup of hot cocoa'),
 aurora:t('겨울밤의 특별한 파티','A winter night’s party'),
 'kite-field':t('내 연이 가장 높이 뜬 날','When my kite flew highest'),
 'rose-gate':t('장미 정원의 작은 음악회','A concert among roses'),
 meteor:t('별똥별에 소원을 빌어요','A wish on a shooting star'),
 'lemon-fair':t('레몬 퍼레이드의 주인공','Leading the lemon parade'),
 evergreen:t('마지막 런웨이의 초대 손님','Guest of the final runway')
};
const poses={wave:t('인사','Wave'),runway:t('워킹','Walk'),victory:t('환호','Cheer')};
function el(tag,css='',text=''){
 const n=document.createElement(tag);
 if(css)n.className=css;
 if(text)n.textContent=text;
 return n;
}
function button(text,css,fn){
 const b=el('button',css,text);
 b.type='button';b.onclick=fn;
 return b;
}
const poseLabel=(look,pose)=>[look.body==='male'?t('남성','Men'):t('여성','Women'),poses[pose]].join(' · ');
const ordinal=prize=>String(regionPrizes.indexOf(prize)+1).padStart(2,'0');
function paint(art,look,pose,mini,onReady){
 renderAvatar(art,{...look,fair:{style:look.fabric||0}},{outfit:look.equipped,pose,mini,floor:true,decorative:true,onReady});
}
function scene(prize){
 const backdrop=el('div','solo-sky');
 backdrop.setAttribute('aria-hidden','true');
 // Scenery only accepts known regions. No player text enters this SVG.
 backdrop.innerHTML=scenery(prize.id,'solo-'+prize.id);
 return backdrop;
}
async function request(owner,action,values,signal){
 const controller=new AbortController(),stop=()=>controller.abort(),timer=setTimeout(stop,12000);
 signal.addEventListener('abort',stop,{once:true});
 try{
  const r=await fetch('/api/covers',{method:'POST',signal:controller.signal,cache:'no-store',
   headers:{'Content-Type':'application/json','X-Player':owner},body:JSON.stringify({owner,action,...values})});
  if(r.status===401){window.runway.signOut();throw Error();}
  if(!r.ok)throw Object.assign(Error(),{status:r.status});
  return (await r.json()).covers;
 }finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
}
function nextTrip(){
 const {value:p}=readJourney(),id=currentLevel(p);
 const next=el('a','solo-secondary',t('다음 판으로','Play next'));
 next.href=p.records[id]?'#play?style=regions':stageEntry(p,id).href;
 return next;
}

// The gallery contains a snapshot for each region, not a pointer to a mutable
// saved outfit. No account data is put into the URL, history state or storage.
export function openAlbum(region,intent){
 if(!window.runway||document.getElementById('solo-album'))return;
 const member=window.runway,owner=member.owner;
 const opener=document.activeElement,events=new AbortController(),{signal}=events;
 const dialog=el('dialog'),head=el('div','solo-head'),title=el('h2'),note=el('output','solo-note'),
  body=el('div','solo-body'),close=button('×','solo-close',()=>dialog.close());
 dialog.id='solo-album';title.id='solo-title';dialog.setAttribute('aria-labelledby',title.id);
 close.setAttribute('aria-label',t('닫기','Close'));
 head.append(title,el('span','solo-private',t('나만 보기','Private')),close);
 note.setAttribute('role','status');
 dialog.append(head,body,note);document.body.append(dialog);
 dialog.showModal();guardDialog(dialog,()=>opener?.isConnected?opener:document.querySelector('#style-goals .goal-next'));
 window.addEventListener('hashchange',()=>dialog.close(),{signal});
 dialog.onclose=()=>{events.abort();releaseAvatar(dialog);dialog.remove();};
 let covers=[],redraw=()=>{},page=0,busy=false;
 const live=()=>dialog.open&&window.runway.owner===owner;
 const find=prize=>covers.find(c=>c.region===prize.id);
 const unlocked=prize=>unlockedPrizes({records:member.records}).some(p=>p.id===prize.id);
 function view(heading,mode,message=''){
  releaseAvatar(body);title.textContent=heading;note.textContent=message;
  dialog.dataset.mode=mode;dialog.scrollTop=0;redraw=()=>{};
 }
 // On a lost write acknowledgement, reread before offering another write.
 // An old revision requires a fresh wardrobe as well as the latest album.
 async function sync(action,values,done){
  if(busy)return;
  busy=true;
  body.inert=true;note.textContent=action==='list'?t('화보를 불러오는 중…','Loading…'):t('확인 중…','Checking…');
  try{
   const next=await request(owner,action,values,signal);
   if(!live())return;
   covers=next;done();
   if(action!=='list')window.dispatchEvent(new CustomEvent('runway-covers',{detail:new Set(covers.map(c=>c.region))}));
  }catch(error){
   if(!live())return;
   view(t('여행 앨범','Travel album'),'check');
   const stale=error.status===409;
   body.append(el('p','',stale?t('다른 곳에서 기록이 바뀌었어요. 최신 옷장과 화보를 불러오세요.','Something changed. Reload your closet and covers.'):
    action==='list'?t('연결을 확인한 뒤 다시 시도해 주세요.','Check the connection and try again.'):
    t('반영 여부를 확인하지 못했어요. 최근 화보를 확인해 주세요.','Please check your latest covers before trying again.')),
    button(stale?t('새로고침','Reload'):t('다시 확인','Check again'),'solo-primary',()=>stale?location.reload():load()));
  }finally{busy=false;body.inert=false;}
 }
 const load=()=>sync('list',{},()=>{
  const selected=regionPrizes.find(p=>p.id===region)||(!region&&intent==='restyle'?weeklyCover(covers):null);
  if(selected&&!unlocked(selected)){
   // A local boss finish can precede the server receipt while disconnected.
   view(selected.name,'check');
   body.append(el('p','',t('지역 완주 기록이 저장되면 화보를 만들 수 있어요.','Your cover unlocks once the server confirms the region clear.')),
    button(t('다시 확인','Check again'),'solo-primary',load));
  }else if(selected){
   page=Math.floor(regionPrizes.indexOf(selected)/4);
   if(find(selected)&&intent==='restyle')restyle(selected);
   else if(find(selected))detail(selected);
   else edit(selected);
  }else if(!unlocked(regionPrizes[0]))edit(regionPrizes[0]);
  else gallery();
 });
 function gallery(){
  view(t('여행 앨범','Travel album'),'gallery');
  const grid=el('div','solo-grid'),pager=el('div','solo-buttons'),draw=[];
  const pages=Math.ceil(regionPrizes.length/4);
  const previous=button('‹','solo-secondary',()=>{page--;gallery();});
  const next=button('›','solo-secondary',()=>{page++;gallery();});
  previous.disabled=page===0;next.disabled=page===pages-1;
  previous.setAttribute('aria-label',t('이전 화보','Previous page'));
  next.setAttribute('aria-label',t('다음 화보','Next page'));
  pager.append(previous,el('b','',(page+1)+' / '+pages),next);
  for(const prize of regionPrizes.slice(page*4,page*4+4)){
   const saved=find(prize),active=unlocked(prize);
   const tile=button('','solo-tile',()=>saved?detail(prize):edit(prize));
   tile.dataset.region=prize.id;
   const art=el('div','solo-art'),caption=el('span','solo-cap');
   caption.append(el('b','',prize.name),el('small','',saved?poseLabel(saved.look,saved.pose):
    active?t('＋ 화보 만들기','＋ Create cover'):t('완주 후 열림','Clear to unlock')));
   tile.append(scene(prize),art,caption);
   if(saved)draw.push(()=>paint(art,saved.look,saved.pose,true));
   else{
    const stamp=el('b','solo-id',ordinal(prize));
    stamp.setAttribute('aria-hidden','true');tile.append(stamp);
    tile.disabled=!active;
   }
   grid.append(tile);
  }
  const info=el('div','solo-souvenirs'),medals=el('div','solo-medals');
  const awards=tourMilestones(member.value,member.records);
  medals.append(el('span','solo-count',t('표지 ','Covers ')+covers.length+'/'+regionPrizes.length));
  for(const [key,label,alt] of [
   ['tour',t('156 완주','156 ✓'),t('156개 스테이지 완주','156 stages cleared')],
   ['perfect','★ 468',t('여행 별 468개 달성','All 468 stars')],
   ['closet',t('31세트','31 sets'),t('한 모델의 세트 31종 완성','31 sets complete for one model')]
  ]){
   if(!awards[key])continue;
   const medal=el('b','',label);
   medal.dataset.award=key;
   medal.setAttribute('aria-label',alt);
   medals.append(medal);
  }
  info.append(medals);
  const weekly=weeklyCover(covers);
  if(weekly)info.append(button(t('이번 주 · ','This week · ')+weekly.name+t(' 편집 ›',' edit ›'),'solo-weekly',()=>{
   page=Math.floor(regionPrizes.indexOf(weekly)/4);
   restyle(weekly);
  }));
  body.append(info,grid,pager);
  redraw=()=>draw.forEach(fn=>fn());redraw();
 }
 function preview(prize){
  const print=el('div','solo-cover'),art=el('div','solo-art');
  const marker=el('div','solo-marker');
  marker.append(el('strong','','Nº '+ordinal(prize)),el('span','',prize.background));
  print.append(scene(prize),art,marker);
  return {print,art};
 }
 function detail(prize,justSaved=false){
  view(prize.name,'detail',justSaved?t('나만의 표지를 저장했어요.','Private cover saved.'):'');
  const {print,art}=preview(prize),saved=find(prize);
  const tools=el('div','solo-tools'),actions=el('div','solo-buttons');
  actions.append(button(t('목록','Album'),'solo-secondary',gallery),
   button(t('다시 찍기','Retake'),'solo-secondary',()=>edit(prize)),
   button(t('화보 편집','Edit'),'solo-secondary solo-restyle',()=>restyle(prize)),
   button(t('삭제','Delete'),'solo-delete',async()=>{
    if(await confirmAction(t('이 화보만 삭제할까요? 저장 코디는 그대로 남아요.','Delete just this cover? Saved looks will remain.'),t('삭제','Delete'))&&live())
     sync('delete',{region:prize.id,previous:saved.at},gallery);
   }));
  const stamp=new Date(saved.at).toLocaleDateString(language==='en'?'en-US':'ko-KR');
  const continueRow=el('div','solo-buttons');
  // The album also opens on home and results. Wait for the lazy closet
  // before handing off a copy; no private look data goes in the route.
  async function useCover(exportPhoto){
   if(busy)return;
   busy=true;body.inert=true;
   try{
    const {readyCloset,openPanel}=await import('./fitting-tools.mjs');
    await readyCloset();
    if(!live()||!tools.isConnected)return;
    if(!canPhotograph(readAvatar().value,saved.look)){
     note.textContent=t('옷장에 없는 의상이 포함돼 있어요.','Some of these clothes are no longer owned.');return;
    }
    dialog.close();
    if(document.body.dataset.view!=='avatar')navigateTo('#avatar');
    if(exportPhoto)openPanel('outfit-export',{cover:saved});
    else window.dispatchEvent(new CustomEvent('teum-try-cover',{detail:structuredClone(saved.look)}));
   }catch{
    note.textContent=t('옷장을 열지 못했어요. 다시 시도해 주세요.','Could not open the closet. Please try again.');
   }finally{busy=false;body.inert=false;}
  }
  const tryOn=button(t('입어 보기','Try on'),'solo-secondary solo-try',()=>useCover(false));
  tryOn.setAttribute('aria-label',t('옷장에서 입어 보기','Try on in closet'));
  const printPhoto=button(t('사진 저장','Export'),'solo-secondary solo-export',()=>useCover(true));
  printPhoto.setAttribute('aria-label',t('지역 배경과 함께 사진 내보내기','Export photo with region background'));
  continueRow.append(tryOn,printPhoto,nextTrip());
  tools.append(el('h3','',prompts[prize.id]),el('p','',stamp+' · '+poseLabel(saved.look,saved.pose)),actions,continueRow);
  body.append(print,tools);
  redraw=()=>paint(art,saved.look,saved.pose,false);
  redraw();
 }
 // A second shoot keeps the same background and pose. The original is
 // immutable until the user confirms a replacement of that exact revision.
 function restyle(prize){
  const original=find(prize),wallet=readAvatar().value,rev=member.rev;
  const looks=runwayLooks(wallet),options=restyleOptions(wallet,looks);
  const week=calendar(memberNow()).week;
  const {print,art}=preview(prize),tools=el('div','solo-tools');
  const modes=el('div','solo-buttons'),controls=el('div','solo-picker'),swatches=el('div','solo-swatches');
  const category=el('select','solo-category'),option=el('select','solo-wardrobe');
  const actions=el('div','solo-buttons');
  view(prize.name,'restyle');
  const caption=el('span','solo-version');
  caption.setAttribute('aria-live','polite');
  print.append(caption);
  let source=false,tone=null;
  function compare(old){
   source=old;
   redraw();
  }
  const before=button(t('원본','Original'),'solo-secondary',()=>compare(true));
  const after=button(t('새 연출','New look'),'solo-secondary',()=>compare(false));
  modes.append(before,after);
  category.setAttribute('aria-label',t('의상 종류','Outfit type'));
  option.setAttribute('aria-label',t('보유한 옷과 코디','Owned clothes and looks'));
  const categories={sets:t('세트','Sets'),looks:t('코디','Looks'),tops:t('상의','Tops')};
  for(const [key,label] of Object.entries(categories)){
   if(!options[key].length)continue;
   const opt=el('option','',label);opt.value=key;category.append(opt);
  }
  const active=()=>options[category.value][option.selectedIndex];
  const fill=()=>{
   option.replaceChildren();
   const entries=options[category.value];
   const suitable=[];
   for(const [i,entry] of entries.entries()){
    const model=looks[entry.index];
    const name=entry.name||t('현재 코디','Current look');
    const label=(model.body==='male'?t('남','M'):t('여','F'))+' · '+name;
    const o=el('option','',label);
    o.value=entry.index+'/'+entry.id;
    option.append(o);
    if(model.body===original.look.body&&entry.id!=='set:'+prize.id&&
       entry.patch?.top!==original.look.equipped.top)suitable.push(i);
   }
   option.selectedIndex=suitable.length?suitable[week%suitable.length]:0;
  };
  category.onchange=()=>{fill();compare(false);};
  option.onchange=()=>compare(false);
  fill();
  controls.append(category,option);
  const colors=[t('유지','Keep'),t('분홍','Pink'),t('보라','Violet'),t('파랑','Blue'),t('민트','Mint')];
  swatches.setAttribute('role','group');
  swatches.setAttribute('aria-label',t('화보 상의 염색','Cover top dye'));
  for(const [i,value] of coverTones.entries()){
   const swatch=button(i?'':colors[i],'solo-swatch',()=>{tone=value;compare(false);});
   swatch.setAttribute('aria-label',t('상의 염색 · ','Top dye · ')+colors[i]);
   if(i)swatch.style.setProperty('--tone',palette[value]);
   swatches.append(swatch);
  }
  const save=button(t('표지 교체','Replace cover'),'solo-primary',async()=>{
   if(source||busy||save.disabled)return;
   const {id,index}=active();
   const payload={region:prize.id,index,rev,pose:original.pose,previous:original.at,restyle:{id,tone}};
   if(!await confirmAction(t('기존 표지를 새 연출로 교체할까요? 저장 코디와 옷장 염색은 그대로예요.',
    'Replace this cover? Saved looks and closet dyes stay unchanged.'),t('교체','Replace'),{opener:save}))return;
   if(live()&&save.isConnected)sync('save',payload,()=>detail(prize,true));
  });
  actions.append(button(t('원본 유지','Keep original'),'solo-secondary',()=>detail(prize)),save);
  tools.append(modes,controls,swatches,actions);
  body.append(print,tools);
  redraw=()=>{
   before.setAttribute('aria-pressed',String(source));
   after.setAttribute('aria-pressed',String(!source));
   for(const [i,b] of [...swatches.children].entries())b.setAttribute('aria-pressed',String(coverTones[i]===tone));
   const {index,id}=active();
   const look=source?original.look:restyledCover(wallet,looks,index,{id,tone});
   caption.textContent=source?before.textContent:after.textContent;
   save.disabled=true;
   paint(art,look,original.pose,false,()=>{save.disabled=source;});
  };
  redraw();
 }
 function edit(prize){
  const saved=find(prize),open=unlocked(prize);
  view(prize.name,'edit');
  const {print,art}=preview(prize),tools=el('div','solo-tools'),looks=runwayLooks(readAvatar().value),rev=member.rev;
  const select=el('select','solo-looks');
  select.setAttribute('aria-label',t('촬영할 코디','Look for the cover'));
  if(saved&&canPhotograph(readAvatar().value,saved.look)){
   const original=el('option','',t('사진 속 원본','Original from cover'));
   original.value='cover';select.append(original);
  }
  for(const [index,look] of looks.entries()){
   const name=look.slot?'#'+look.slot+' '+look.name:t('현재 코디','Current look');
   const opt=el('option','',(look.body==='male'?t('남성','Men'):t('여성','Women'))+' · '+name);
   opt.value=index;select.append(opt);
  }
  let pose=saved?.pose||'wave';
  const bar=el('div','solo-buttons'),actions=el('div','solo-buttons');
  const save=button(t('표지 저장','Save cover'),'solo-primary',async()=>{
   if(saved&&!(await confirmAction(t('이 지역의 기존 표지를 교체할까요?','Replace this region’s cover?'),t('교체','Replace'))))return;
   const choice=select.value==='cover'?{source:'cover'}:{index:Number(select.value)};
   if(live()&&save.isConnected)sync('save',{region:prize.id,pose,...choice,rev,previous:saved?.at||0},()=>detail(prize,true));
  });
  for(const [key,label] of Object.entries(poses)){
   const b=button(label,'solo-secondary',()=>{pose=key;redraw();});
   b.dataset.pose=key;
   bar.append(b);
  }
  if(open)actions.append(button(t('목록','Album'),'solo-secondary',gallery),save);
  else actions.append(nextTrip());
  tools.append(el('h3','',prompts[prize.id]),select,bar,actions);
  if(!open)note.textContent=t('연습 촬영 · 첫 지역을 완주하면 저장할 수 있어요.','Practice shoot · Clear this region to save.');
  select.onchange=()=>redraw();
  body.append(print,tools);
  redraw=()=>{
   for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.pose===pose));
   save.disabled=true;
   paint(art,select.value==='cover'?saved.look:looks[Number(select.value)],pose,false,()=>{save.disabled=false;});
  };
  redraw();
 }
 window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target&&live())redraw();},{signal});
 view(t('여행 앨범','Travel album'),'check');
 return load();
}
