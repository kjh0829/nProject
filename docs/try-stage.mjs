// One disposable, local board. No avatar-store, member session, public
// progress, rewards, or replay queue is used by this entry point.
import {createCampaignPuzzle,configFor,applyMove,bestHint,pieces} from './puzzle-core.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {guardDialog} from './dialog-back.mjs';

export function openTrial(en,opener){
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
 const close=button('×',()=>dialog.close());
 close.setAttribute('aria-label',t('닫기','Close'));
 head.append(title,close);
 title.id='try-title';dialog.id='try-room';body.id='try-body';
 dialog.setAttribute('aria-labelledby',title.id);
 dialog.append(head,body);document.body.append(dialog);
 let generation=0,release=()=>{};
 dialog.onclose=()=>{generation++;release();dialog.remove();};
 dialog.showModal();guardDialog(dialog,opener);
 function start(){
  generation++;
  release();
  const initial=createCampaignPuzzle(1),{target}=configFor(initial);
  let state=initial,selected=null,drag=null;
  title.textContent=t('귤빛 골목 · 체험','Citrus Lane · Trial');
  const bar=make('div','','try-bar'),goal=make('b'),left=make('b');
  bar.append(goal,left);
  const board=make('div','','try-board'),status=make('p');
  status.setAttribute('role','status');
  const note=make('p',t('체험 기록과 보상은 저장되지 않아요.','Trial progress and rewards aren’t saved.'));
  const actions=make('div','','try-bar');
  actions.append(button(t('힌트','Hint'),hint),button(t('코디 비교','Compare looks'),compare));
  body.replaceChildren(bar,board,status,actions,note);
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
    b.setAttribute('aria-label',Math.floor(i/6)+1+' · '+(i%6+1)+' '+pieces[tile.color].name+(tile.special?t(' 특수',' Special'):''));
    delete b.dataset.tip;
   });
  }
  function tap(i){
   if(state.status!=='playing')return;
   if(selected===null||selected===i){
    selected=selected===null?i:null;
    paint();
    status.textContent=t('옆 조각과 바꿔 같은 모양 3개를 이어요.','Swap neighbors to match three.');
    return;
   }
   const move=applyMove(state,selected,i);
   selected=null;
   if(!move.valid){paint();status.textContent=t('다른 조각을 골라 보세요.','Try another pair.');return;}
   const gain=move.state.collected-state.collected;
   state=move.state;paint();
   status.textContent=(gain?t('별 단추 +','Stars +')+gain+' · ':'')+state.score+t('점',' pts');
   if(state.status!=='playing'){
    if(state.status==='won'){compare(true);return;}
    title.textContent=t('한 번 더 해볼까요?','Try again?');
    actions.replaceChildren(button(t('다시 하기','Try again'),start),button(t('코디 비교','Compare looks'),compare));
   }
  }
  function hint(){
   const pair=bestHint(state)?.pair;
   if(!pair)return;
   selected=null;paint();
   for(const i of pair)cells[i].dataset.tip='';
   status.textContent=t('테두리가 있는 두 조각을 바꿔요.','Swap the two outlined pieces.');
  }
  paint();hint();
 }
 async function compare(won){
  const ticket=++generation;
  title.textContent=won===true?t('완주! 내 스타일은?','Cleared! Pick a look'):t('첫 코디 비교','Compare looks');
  const pair=make('div','','try-looks'),buttons=make('div','','try-bar');
  const msg=make('p',t('첫 코디 두 벌을 입어 보세요.','Preview two starter outfits.'));
  const gender=button('',()=>{male=!male;paint();});
  let male=false,art,starter,emptyAvatar;
  buttons.append(gender,button(t('한 판 더','Play again'),start));
  body.replaceChildren(msg,pair,buttons,button(t('로그인 화면으로','Back to sign in'),()=>dialog.close()));
  gender.disabled=true;gender.textContent=t('준비 중…','Loading…');
  function paint(){
   release();gender.textContent=male?t('여성복 보기','Show women'):t('남성복 보기','Show men');
   const model=male?'male':'female';
   const v=emptyAvatar();
   for(const [id,label] of [['lagoon',t('민트 산책','Mint walk')],['dusk',t('별빛 무대','Star stage')]]){
    const box=make('div'),stage=make('span');
    box.append(stage,label);pair.append(box);
    const outfit={...v.equipped,...starter(model,id)};
    if(male)outfit.hair=maleHair;
    art.renderAvatar(stage,{...v,body:model,equipped:outfit},{outfit,pose:id==='lagoon'?'wave':'runway',floor:true,decorative:true});
   }
  }
  let maleHair;
  try{
   const [renderer,debut,avatar,data]=await Promise.all([import('./avatar-runtime.mjs?canvas=studio-wrap-v20'),import('./debut.mjs'),import('./avatar-core.mjs'),import('./avatar-data.mjs')]);
   if(ticket!==generation||!dialog.open)return;
   art=renderer;starter=debut.starterPatch;emptyAvatar=avatar.emptyAvatar;maleHair=data.maleStarter.hair;
   release=()=>art.releaseAvatar(pair);
   gender.disabled=false;paint();
   await renderer.ensureAvatarArt();
  }catch{if(ticket===generation)msg.textContent=t('연결을 확인하고 다시 열어 주세요.','Check your connection and try again.');}
 }
 start();
}
