import {language} from './locale.mjs';
import {petArt,propArt} from './fair-art.mjs';
import {readAvatar,saveFair} from './avatar-store.mjs';
import {readJourney} from './journey-saves.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v11';
import {currentFair,rewards,targets,passRewards,bossHP,roundKey,startRound,starAt,advance,bestMove} from './fair-core.mjs';
import {catalog} from './wardrobe-core.mjs';
import {styleCode,decodeStyle} from './style-code.mjs';
import {guardianPortrait} from './guardian.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {specialMarks} from './puzzle-specials.mjs';
import {pieces} from './puzzle-core.mjs';
import {createPuzzleDrag} from './puzzle-drag.mjs?v=2';

const t=(ko,en)=>language==='en'?en:ko;
const $=id=>document.getElementById(id);
const dialog=$('star-fair'),body=$('star-body'),status=$('star-status');
const seasons=[t('눈꽃 정원','Snow garden'),t('꽃비 산책','Petal walk'),t('산호 해변','Coral beach'),t('단풍 언덕','Maple hill')];
const bosses=[t('귤빛 파도','Citrus wave'),t('새싹 기둥','Sprout pillars'),t('별의 그물','Star net'),t('수정 고리','Crystal ring')];
const names={daily:t('오늘의 퍼즐','Daily puzzle'),boss:t('주간 보스','Weekly boss'),season:t('계절 스테이지','Season stages'),endless:t('무한 도전','Endless climb')};
const make=(tag,txt='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el;};
const button=(txt,fn,cls='')=>{const b=make('button',txt,cls);b.type='button';b.onclick=fn;return b;};
function art(svg){const el=make('span','','fair-art');el.innerHTML=svg;el.setAttribute('aria-hidden','true');return el;}
let version=0,preview,locked=false;
function release(){
 if(preview){releaseAvatar(preview);preview=null;}
 version++;
}
dialog.addEventListener('close',release);
function page(title,back){
 release();body.replaceChildren();status.textContent='';$('star-title').textContent=title;
 if(back)body.append(button('‹ '+t('축제로','Festival'),()=>show('play'),'star-back'));
 dialog.scrollTop=0;
}
function data(){
 const w=readAvatar().value,f=currentFair(w);
 f.unlocked=rewards(f,readJourney().value.records);
 return {w,f};
}
async function commit(action,after){
 if(locked)return;
 locked=true;
 const id=version;
 try{
  const result=await saveFair(action);
  if(id!==version||!dialog.open)return;
  if(!result.ok){status.textContent=t('기록이 바뀌었거나 저장할 수 없어요. 다시 열어 주세요.','Save failed or progress changed. Reopen the festival.');return;}
  after(result);
  if(result.pay)status.textContent='✦ +'+result.pay+' P';
 }finally{locked=false;}
}
export function show(tab){
 if(!dialog.open)dialog.showModal();
 page(tab==='play'?t('별빛 축제','Star Festival'):tab==='style'?t('나의 스튜디오','My studio'):t('무료 시즌 패스','Free season pass'));
 const tabs=make('div','','star-tabs');
 for(const [key,txt]of [['play',t('도전','Play')],['pass',t('보상 · 상점','Pass & shop')],['style',t('꾸미기','Studio')]]){
  const b=button(txt,()=>show(key));b.setAttribute('aria-pressed',tab===key);tabs.append(b);
 }
 body.append(tabs);
 const {w,f}=data();
 if(!w.fair)void saveFair({type:'visit'});
 if(tab==='style')studio(w,f);else if(tab==='pass')pass(w,f);else hub(f);
}
function hub(f){
 if(f.returning)body.append(button(t('7일 만의 복귀 선물 +40 P','Welcome back after 7 days · +40 P'),()=>commit({type:'return'},()=>show('play')),'gold-btn'));
 const entries=[
 ['daily',f.daily?t('오늘 최고 ','Best today ')+f.daily:t('전 세계 같은 판 · 첫 완주 +20 P','Same worldwide · First finish +20 P')],
 ['boss',bosses[f.week%4]+' · '+t('남은 체력 ','HP ')+(bossHP-f.damage)+' / '+bossHP],
 ['season',seasons[f.season%4]+' · '+f.stages+'/4 · '+t('한 판당 +25 P','+25 P per clear')],
 ['endless',t('다음 ','Next ')+(f.run+1)+t('층 · 최고 ',' · Best ')+f.best+t('층','')]
 ];
 for(const [i,[mode,copy]]of entries.entries()){
  const el=button('',()=>play(mode),'star-entry');
  el.dataset.mode=mode;el.disabled=mode==='boss'&&f.damage===bossHP;
  const group=make('span');group.append(make('b',names[mode]),make('small',copy));
  el.append(art([pieceArt(f.day%4),guardianPortrait(f.week%4),pieceArt((f.season+1)%4),petArt(2)][i]),group,make('b',el.disabled?'✓':'›'));
  body.append(el);
 }
 body.append(button(t('무료 시즌 패스 · ','Free pass · ')+f.pass+'/5   ✦ '+f.xp+' ›',()=>show('pass'),'gold-btn'),
 make('p',t('UTC 0시 갱신 · 주간 보스는 월요일에 바뀌어요. 축제는 완료한 판만 저장해요.','Resets at 00:00 UTC. Boss rotates on Monday. Only finished rounds are saved.')));
}
function pass(w,f){
 const seasonEnd=new Date(Date.UTC(Math.floor((f.season+1)/4),((f.season+1)%4)*3-1,1));
 body.append(make('h3',seasons[f.season%4]+' · ✦ '+f.xp),make('p',t('축제 성공 +3, 실패 +1 · 다음 시즌 ','Finish +3, loss +1 · Next season ')+seasonEnd.toISOString().slice(0,10)+' UTC'));
 for(const [i,n]of targets.entries()){
  const row=button('',()=>commit({type:'pass',step:i},()=>show('pass')),'star-step');
  row.append(make('b','✦ '+n),make('span','+'+passRewards[i]+' P'+(i===0?t(' · 화분',' · Plant'):'')),
   make('b',i<f.pass?'✓':i===f.pass&&f.xp>=n?t('받기','Claim'):'—'));
  row.disabled=i!==f.pass||f.xp<n;
  body.append(row);
 }
 body.append(make('h3',t('오늘의 상점','Today’s shop')),make('p',t('매일 세 벌을 골라 보여드려요. 눌러서 입어 보세요.','Three daily picks. Tap to try one on.')));
 const stock=catalog.filter(i=>i.price>0&&!i.reward);
 for(let k=0;k<3;k++){
  const it=stock[(f.day*7+k*17)%stock.length];
  const row=button('',()=>{dialog.close();location.hash='avatar?item='+it.id;},'star-step');
  const dot=make('i');dot.style.background=it.color||'#af8bd2';
  row.append(dot,make('span',it.name),make('b',w.owned.includes(it.id)?'✓':it.price+' P'));body.append(row);
 }
}
function studio(w,f){
 preview=make('div','','star-model');body.append(preview);
 const render=(value,style=f.style)=>renderAvatar(preview,{...value,fair:{style}},{decorative:true});
 render(w);
 const tools=make('div','','star-tools'),code=make('input');
 code.placeholder=t('코드 붙여넣기','Paste a code');code.setAttribute('aria-label',code.placeholder);code.maxLength=260;
 const copy=button(t('내 코드 복사','Copy my code'),async()=>{
  code.value=styleCode(w);code.select();
  try{await navigator.clipboard.writeText(code.value);status.textContent=t('복사했어요.','Copied.');}
  catch{status.textContent=t('선택한 코드를 복사하세요.','Copy the selected code.');}
 });
 const note=make('p',t('기본 착장과 외모만 공유돼요.','Only the base outfit and appearance are shared.'));
 const apply=button(t('미리보기','Preview'),()=>{
  const v=decodeStyle(code.value);
  if(!v){note.textContent=t('코드를 확인해 주세요.','Check the code.');return;}
  render(v,0);note.textContent=t('코디 미리보기 · 소유권과 착장은 그대로예요.','Preview only. Your outfit is unchanged.');
 });
 tools.append(code,copy,apply);body.append(tools,note);
 const groups=[
  ['pet',t('동료','Pets'),[t('귤냥','Citrus'),t('달토끼','Luna'),t('새싹이','Bud')],[t('기본','Starter'),t('축제 1승','Win once'),t('보스 격파','Beat boss')]],
  ['decor',t('홈 소품','Home decor'),[t('화분','Plant'),t('램프','Lamp'),t('책장','Shelf')],[t('패스 1단계','Pass 1'),t('5판 클리어','5 stages'),t('무한 3층','Floor 3')]],
  ['style',t('특별 의상 · 상하의와 신발에 적용','Special looks · Tops, bottoms & shoes'),[t('봄비','Rain'),t('석양','Dusk'),t('흑진주','Pearl')],[t('계절 4판','Season 4'),t('별 3개 10판','10 triples'),t('80판 별 3','3★ on 80')]]
 ];
 for(const [i,[key,title,list,hints]]of groups.entries()){
  body.append(make('h3',title));
  const grid=make('div','','star-choices');
  [t('해제','Off'),...list].forEach((name,id)=>{
   const available=!id||!!(f.unlocked&(1<<(i*3+id-1)));
   const el=button('',()=>{
    if(!available&&key==='style'){render(w,id);note.textContent=hints[id-1]+' · '+t('미리보기','Preview');preview.scrollIntoView({block:'center'});return;}
    commit({type:key,id},()=>show('style'));
   });
   el.disabled=!available&&key!=='style';el.setAttribute('aria-pressed',id===f[key]);
   if(id&&key!=='style')el.append(art(i?propArt(id):petArt(id)));
   if(id&&key==='style'){const dot=make('i');dot.style.background=['','#3ba98f','#ee8056','#493773'][id];el.append(dot);}
   el.append(make('b',name),make('small',available?(id===f[key]?'✓':''):hints[id-1]));
   grid.append(el);
  });
  body.append(grid);
 }
 body.append(make('p',t('옷장 등급 · 일반 / ◆ 희귀 / ★ 특별','Wardrobe tiers · Common / ◆ Rare / ★ Special')));
}
function play(mode){
 const {f}=data(),key=roundKey(mode,f),serial=f.serial;
 if(mode==='boss'&&f.damage>=bossHP){show('play');return;}
 page(names[mode],true);
 const token=version;
 let r=startRound(mode,key),active=-1,busy=false;
 const board=make('div','','festival-board'),bar=make('div','','fair-count'),text=make('p','','fair-rule'),alert=make('div','','fair-alert');
 const hint=button(t('다음 수 힌트','Hint'),()=>{
  const pair=bestMove(r);
  if(!pair)return;
  active=-1;draw();for(const i of pair)board.children[i].classList.add('suggest');
 },'gold-btn');
 board.dataset.cols=6;
 const hero=make('div','','fair-lead');
 hero.append(art(mode==='boss'?guardianPortrait(r.theme):petArt(f.pet||1)),bar);
 const attacks=[t('가로 봉인','Row seal'),t('세로 봉인','Column seal'),t('대각선 봉인','Diagonal seal'),t('십자 봉인','Cross seal')];
 text.textContent={
  daily:t('같은 시작판에서 10수로 최고 점수를 올리세요.','Score as much as you can in 10 moves.'),
  boss:bosses[r.theme]+' · '+t('한 수마다 피해 1, ★ 제거 +4, 연쇄 +1~4. 피해는 누적돼요.','1 damage per move, +4 for ★, +1–4 for chains. Damage carries over.'),
  season:seasons[r.theme]+' · '+t('이동하는 ★ 제거 +2, 특수 조각 발동 +1.','Hit moving ★ for +2. Trigger a special for +1.'),
  endless:t('목표마다 한 층씩 올라요. 실패하면 1층부터 다시 시작해요.','Meet the target to climb. A loss resets your run.')
 }[mode];
 body.append(hero,text,board,alert,hint);
 const drag=createPuzzleDrag(board,{canPlay:()=>!busy&&r.status==='playing',onSwap:move});
 function draw(){
  drag.cancel();
  const score=mode==='boss'?t('체력 ','HP ')+Math.max(0,r.goal-r.progress):
   (mode==='endless'?(key+1)+t('층 · ','F · '):'')+r.progress+(r.goal?' / '+r.goal:'');
  bar.replaceChildren(make('b',score),make('b',(r.moves-r.path.length)+t('수',' left')));
  board.replaceChildren();
  for(const [i,tile]of r.state.board.entries()){
   const lock=r.shield.includes(i),star=mode!=='daily'&&i===starAt(r);
   const el=button('',()=>{if(busy)return;if(active<0||active===i){active=active===i?-1:i;draw();board.children[i].focus({preventScroll:true});}else move(active,i);});
   el.dataset.puzzleIndex=i;el.dataset.color=tile.color;
   el.disabled=lock||r.status!=='playing';
   el.innerHTML=pieceArt(tile.color);
   if(tile.special)el.append(make('strong',specialMarks[tile.special]));
   if(star)el.append(make('i','★'));
   el.setAttribute('aria-label',pieces[tile.color].name+(star?' ★':'')+(lock?t(' 봉인',' Sealed'):'')+(tile.special?' '+specialMarks[tile.special]:''));
   el.classList.toggle('selected',active===i);el.classList.toggle('marked',r.marks.includes(i));el.classList.toggle('sealed',lock);
   board.append(el);
  }
  alert.textContent=r.marks.length?attacks[r.theme]+t(' 예고 · ★를 지우면 막아요!',' incoming · clear ★ to block!'):
   r.shield.length?t('잠긴 칸은 한 수 동안 바꿀 수 없어요.','Sealed tiles cannot swap for one move.'):
   mode==='daily'?'':t('★로 다음 봉인을 막아 보세요.','Clear ★ on a warning turn to block the seal.');
 }
 async function move(a,b){
  if(busy||token!==version)return;
  const step=advance(r,a,b);
  active=-1;
  if(!step){draw();alert.textContent=t('다른 조합을 찾아보세요.','Try another match.');return;}
  busy=true;
  hint.disabled=true;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.classList.contains('gentle')){
   for(const frame of step.frames.slice(0,5)){
    if(token!==version)return;
    for(const i of frame.clear)board.children[i].animate?.([{scale:1},{scale:1.15,filter:'brightness(2)'},{scale:.45,opacity:.3}],{duration:165});
    alert.textContent=frame.combo+t('연쇄 · +',' chain · +')+frame.clear.length;
    await new Promise(done=>setTimeout(done,120));
   }
  }
  if(token!==version)return;
  r=step.next;draw();busy=false;hint.disabled=false;
  if(r.status==='playing')return;
  hint.remove();
  const win=r.status==='won';
  alert.textContent=win?(mode==='boss'?t('이번 공격 · 피해 ','Damage dealt · ')+Math.min(r.progress,r.goal)+(r.progress>=r.goal?t(' · 격파!',' · Defeated!'):''):t('도전 완료!','Finished!')):t('아쉬워요 · ','So close · ')+(r.goal-r.progress)+t(' 부족',' short');
  await commit({type:'round',mode,key,path:r.path,serial},()=>{
   body.append(button(mode==='endless'&&win?t('다음 층','Next floor'):t('축제로 돌아가기','Back to festival'),
    ()=>mode==='endless'&&win?play(mode):show('play'),'gold-btn'));
   window.dispatchEvent(new CustomEvent('star-finished',{detail:{mode,key,path:r.path,score:r.progress}}));
  });
 }
 draw();
}
