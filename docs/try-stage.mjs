// One disposable, local board. No avatar-store, member session, public
// progress, rewards, or replay queue is used by this entry point.
import {createCampaignPuzzle,configFor,applyMove,bestHint,pieces} from './puzzle-core.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {guardDialog} from './dialog-back.mjs';

export function openTrial(en,opener,onJoin){
 if(document.getElementById('try-room'))return;
 const t=(ko,english)=>en?english:ko;
 function make(tag,copy='',className=''){
  const el=document.createElement(tag);
  el.textContent=copy;el.className=className;
  return el;
 }
 function button(copy,action){
  const b=make('button',copy);b.type='button';b.onclick=action;return b;
 }
 const dialog=make('dialog'),head=make('header'),title=make('h2'),body=make('div');
 let backToPuzzle;
 const close=button('×',()=>backToPuzzle?backToPuzzle():dialog.close());
 dialog.addEventListener('cancel',event=>{
  if(!backToPuzzle)return;
  event.preventDefault();backToPuzzle();
 });
 close.setAttribute('aria-label',t('닫기','Close'));
 head.append(title,close);
 title.id='try-title';dialog.id='try-room';body.id='try-body';
 dialog.setAttribute('aria-labelledby',title.id);
 dialog.append(head,body);document.body.append(dialog);
 let generation=0,release=()=>{},model='female',chosen='lagoon';
 dialog.onclose=()=>{generation++;release();dialog.remove();};
 dialog.showModal();guardDialog(dialog,opener);
 function start(){
  generation++;
  release();
  const initial=createCampaignPuzzle(1),{target}=configFor(initial);
  let state=initial,selected=null,drag=null,pair=null;
  title.textContent=t('귤빛 골목 · 체험','Citrus Lane · Trial');
  const bar=make('div','','try-bar'),goal=make('b'),left=make('b');
  bar.className='goal';bar.innerHTML=pieceArt(0);bar.append(goal,left);
  const board=make('div','','try-board'),status=make('p');
  status.setAttribute('role','status');
  const note=make('p',t('체험 기록과 보상은 저장되지 않아요.','Trial progress and rewards aren’t saved.'));
  const actions=make('div','','try-bar try-actions');
  const preview=button(t('코디 구경','See looks'),()=>compare(()=>{
   title.textContent=t('귤빛 골목 · 체험','Citrus Lane · Trial');
   resume();preview.focus({preventScroll:true});
  }));
  actions.append(button(t('힌트','Hint'),hint),preview);
  function resume(){body.replaceChildren(bar,board,status,actions,note);}
  resume();
  const cells=state.board.map((_,i)=>{
   const b=button('',()=>tap(i));
   b.dataset.tryCell=i;
   b.onpointerdown=e=>{drag=[i,e.clientX,e.clientY];};
   board.append(b);return b;
  });
  // Swaps can be entered by two taps, one short swipe or keyboard.
  board.onpointercancel=()=>{drag=null;};
  board.onpointerup=e=>{
   if(!drag)return;
   const [i,x,y]=drag;drag=null;
   const dx=e.clientX-x,dy=e.clientY-y;
   if(Math.max(Math.abs(dx),Math.abs(dy))<14)return;
   const next=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):6*Math.sign(dy));
   if(!cells[next])return;
   // A touch can generate a synthetic click after pointerup.
   const swallow=event=>{event.stopImmediatePropagation();event.preventDefault();};
   board.addEventListener('click',swallow,{capture:true,once:true});
   setTimeout(()=>board.removeEventListener('click',swallow,true),240);
   selected=i;tap(next);
  };
  function paint(){
   goal.textContent=t('별 단추 ','Stars ')+Math.min(target,state.collected)+' / '+target;
   left.textContent=t('남은 이동 ','Moves ')+state.moves;
   cells.forEach((b,i)=>{
    const tile=state.board[i];
    b.innerHTML=pieceArt(tile.color)+(tile.special?'<i>✦</i>':'');
    b.setAttribute('aria-pressed',selected===i);
    const tip=pair?.includes(i)&&(selected===null||pair.includes(selected)&&selected!==i);
    if(tip)b.dataset.tip=selected===null?'pair':'next';else delete b.dataset.tip;
    const name=t(pieces[tile.color].name,['Star','Clover','Heart','Diamond','Flower'][tile.color]);
    b.setAttribute('aria-label',Math.floor(i/6)+1+' · '+(i%6+1)+' '+name+(tile.special?t(' 특수',' Special'):'')+(tip?t(' 추천',' Hint'):''));
   });
  }
  function tap(i){
   if(state.status!=='playing')return;
   if(selected===null||selected===i){
    selected=selected===null?i:null;
    paint();
    status.textContent=pair?.includes(selected)?t('이제 빛나는 옆 조각을 누르세요.','Now tap the glowing neighbor.'):
     t('옆 조각과 바꿔 같은 모양 3개를 이어요.','Swap neighbors to match three.');
    return;
   }
   const move=applyMove(state,selected,i);
   selected=null;
   if(!move.valid){paint();status.textContent=t('다른 조각을 골라 보세요.','Try another pair.');return;}
   const gain=move.state.collected-state.collected;
   pair=null;state=move.state;paint();
   status.textContent=(gain?t('별 단추 +','Stars +')+gain+' · ':'')+state.score+t('점',' pts');
   if(state.status!=='playing'){
    if(state.status==='won'){compare(null,'won');return;}
    title.textContent=t('한 번 더 해볼까요?','Try again?');
    actions.replaceChildren(button(t('다시 하기','Try again'),start),button(t('코디 비교','Compare looks'),()=>compare(null,'lost')));
   }
  }
  function hint(){
   pair=bestHint(state)?.pair;
   if(!pair)return;
   selected=null;paint();
   status.textContent=t('노란 테두리 두 칸을 차례로 눌러 보세요.','Tap both outlined pieces, one at a time.');
  }
  hint();
 }
 async function compare(onReturn,outcome){
  const ticket=++generation;
  title.textContent=outcome==='won'?t('완주! 첫 코디 고르기','Cleared! Pick a look'):t('첫 코디 미리보기','Preview a first look');
  const models=make('div','','try-bar models'),pair=make('div','','try-looks');
  const msg=make('p',t('불러오는 중…','Loading…'));
  const join=button(t('이 코디로 가입하기','Join with this look'),()=>{
   dialog.close();
   onJoin({body:model,set:chosen});
  });
  join.className='press';join.disabled=true;
  if(onReturn){
   close.setAttribute('aria-label',t('닫고 퍼즐로 돌아가기','Close and return to the puzzle'));
   backToPuzzle=()=>{
    generation++;release();release=()=>{};backToPuzzle=null;
    close.setAttribute('aria-label',t('닫기','Close'));onReturn();
   };
  }
  const back=button(onReturn?t('‹ 퍼즐로 돌아가기','‹ Back to this puzzle'):t('한 판 더 체험하기','Play another round'),backToPuzzle||start);
  back.className='back';
  body.replaceChildren(models,pair,msg,join,back);
  try{
   const [art,{starterPatch},{emptyAvatar,firstCuts},{maleStarter}]=await Promise.all([
    import('./avatar-runtime.mjs?canvas=studio-wrap-v20'),import('./debut.mjs'),import('./avatar-core.mjs'),import('./avatar-data.mjs')
   ]);
   if(ticket!==generation||!dialog.open)return;
   release=()=>art.releaseAvatar(pair);
   for(const [id,label] of [['female',t('여성복','Women')],['male',t('남성복','Men')]]){
    const b=button(label,()=>{model=id;paint();});b.value=id;models.append(b);
   }
   const select=()=>{
    for(const b of pair.children)b.setAttribute('aria-pressed',b.value===chosen);
   };
   function paint(){
    release();
    for(const b of models.children)b.setAttribute('aria-pressed',b.value===model);
    const v=emptyAvatar(),base=model==='male'?maleStarter:v.equipped;
    for(const [id,label,hair] of [['lagoon',t('라군','Lagoon'),1],['dusk',t('별빛','Starlight'),2]]){
     const box=button('',()=>{chosen=id;select();}),stage=make('span');
     box.value=id;box.append(stage,label);pair.append(box);
     const outfit={...base,...starterPatch(model,id),hair:firstCuts(model)[hair]};
     art.renderAvatar(stage,{...v,body:model,equipped:outfit},{outfit,pose:'runway',floor:true,decorative:true});
    }
    select();
   }
   paint();
   await art.ensureAvatarArt();
   if(ticket!==generation||!dialog.open)return;
   msg.textContent=t('가입 후 세 벌 중 한 벌과 헤어를 골라요.','Join to choose one of three looks and a hairstyle.');
   join.disabled=false;
  }catch{
   if(ticket===generation)msg.textContent=t('연결을 확인하고 다시 열어 주세요.','Check your connection and try again.');
  }
 }
 start();
}
