import {msg,language} from './locale.mjs';
import {bestHint,applyMove,configFor,legalMoves,pieces} from './puzzle-core.mjs';
import {firstRetry} from './star-assist.mjs';
// Derive the example from this exact board, including older resumed layouts.
// Show the opening exchange and, for a setup, the matching follow-up only.
// Never play a move or change the run.
export function retryExample(state){
 if(state.mode!=='journey'||state.level<6||state.level>19||state.turns.length||state.status!=='playing')return;
 const cfg=configFor(state),kind=cfg.mission?.kind;
 if(kind==='boss')return;
 const en=language==='en';
 const copy={
  lightning:en?'Line up 4 for lightning':'같은 색 4개로 번개 만들기',
  bomb:en?'Make a T or L for a bomb':'T자나 L자로 폭탄 만들기',
  rainbow:en?'Set up a line of 5':'5개를 이을 자리 만들기',
  activate:en?'Set up a special tile':'특수 조각을 만들어요'
 };
 let ice,setup;
 for(const pair of legalMoves(state.board)){
  const result=applyMove(state,...pair).state;
  if(kind){
   if(result.missionCount>0&&copy[kind])return {pair,text:copy[kind]};
   if(kind==='activate'&&result.board.some(tile=>tile?.special))setup??=pair;
  }else if(result.cleared>0){
   ice??=pair;
   if(result.collected>0)return {pair,text:en?'Collect and break ice':pieces[cfg.color].name+' 수집과 얼음 깨기를 한 번에'};
  }
 }
 if(ice)return {pair:ice,text:en?'Match on the ice':'얼음 위에서 맞춰요'};
 if(kind==='activate'&&setup)return {pair:setup,text:copy.activate,setup:kind};
 if(kind==='rainbow')return {pair:bestHint(state).pair,text:copy.rainbow,setup:kind};
}
const key='teum-puzzle-guide-v1';
const explanations={row:msg('가로 번개는 한 줄을 지워요. 옆 조각과 바꿔보세요.'),col:msg('세로 번개는 한 열을 지워요. 옆 조각과 바꿔보세요.'),bomb:msg('폭탄은 주변 3×3을 지워요. 번개와 합치면 더 넓게 터져요.'),rainbow:msg('무지개는 옆 조각과 같은 색을 모두 지워요.')};
export function createPuzzleGuide(board) {
 let learned={move:false,specials:[],off:false};
 try {
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved&&typeof saved.move==='boolean'&&typeof saved.off==='boolean'&&Array.isArray(saved.specials)&&saved.specials.every(s=>Object.hasOwn(explanations,s)))learned=saved;
 }catch{}
 const box=document.createElement('div');box.className='puzzle-guide';box.hidden=true;
 const copy=document.createElement('span');
 copy.setAttribute('role','status');
 const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent=msg('건너뛰기');
 dismiss.title=dismiss.textContent;
 box.append(copy,dismiss);
 const feedback=board.closest('.puzzle-box').querySelector('.puzzle-feedback');
 if(feedback)feedback.prepend(box);
 else board.closest('.puzzle-stage').after(box);
 let currentSpecial=null,lessonState,lesson,skipped;
 function save(){try{localStorage.setItem(key,JSON.stringify(learned));}catch{}}
 function clear() {
  box.hidden = true;
  for (const tile of board.querySelectorAll('.guide-tile')) {
   tile.classList.remove('guide-tile');
   delete tile.dataset.guideArrow;
  }
 }
 function update(state,selected=-1) {
  clear();currentSpecial=null;
  if(learned.off||state.moves<=3||state.status!=='playing'||document.body.dataset.view!=='challenge')return;
  if(state.turns.length>0&&!learned.move){learned.move=true;save();}
  // Leave the existing feedback strip free for the ice → delivery handoff.
  if(board.querySelector('.delivery-released'))return;
  let cells=[];
  if(window.runway&&firstRetry(state)&&lessonState!==state){
   lessonState=state;
   lesson=retryExample(state);
  }
  const practice=lessonState===state&&skipped!==state&&!state.assisted&&state.hintTurn===undefined&&lesson;
  if(practice||!learned.move){
   cells=practice?practice.pair:bestHint(state)?.pair||[];
   if (cells.length === 0) return;
   copy.textContent=practice?practice.text:msg('표시된 두 조각을 바꿔요.');
   dismiss.textContent=msg('건너뛰기');
   if(cells.includes(selected)){
    cells=cells.filter(index=>index!==selected);
    copy.textContent=language==='en'?'Tap the other glowing piece.':'이제 빛나는 옆 조각을 눌러요.';
   }
  }else {
   const index=state.board.findIndex(tile=>tile.special&&!learned.specials.includes(tile.special));
   if(index<0)return;
   currentSpecial=state.board[index].special;cells=[index];
   copy.textContent=explanations[currentSpecial];dismiss.textContent=msg('알겠어요');
  }
  dismiss.title=dismiss.textContent;
  box.hidden=false;
  for (const [position, index] of cells.entries()) {
   const tile = board.children[index];
   if (!tile) continue;
   tile.classList.add('guide-tile');
   if (cells.length === 2) {
    const adjacent = cells[1 - position] - index;
    tile.dataset.guideArrow = adjacent===1?'→':adjacent===-1?'←':adjacent>0?'↓':'↑';
   }
  }
 }
 dismiss.addEventListener('click',()=>{
  if(lessonState&&lesson)skipped=lessonState;
  if(currentSpecial)learned.specials.push(currentSpecial);
  // Skip this introduction only. Preserve existing opt-outs when loading.
  else learned.move=true;
  save();clear();
 });
 function moved(){
  learned.move=true;
  // A successful move dismisses the visible lesson even if another piece was used.
  if(currentSpecial&&!learned.specials.includes(currentSpecial))learned.specials.push(currentSpecial);
  currentSpecial=null;save();clear();
 }
 function used(state,first,second,next){
  if(lessonState===state&&lesson?.setup&&skipped!==state&&!state.assisted&&state.hintTurn===undefined&&
    lesson.pair.includes(first)&&lesson.pair.includes(second)&&next?.status==='playing'){
   const pair=legalMoves(next.board).find(p=>applyMove(next,...p).state.missionCount>next.missionCount);
   if(pair){
    const rainbow=lesson.setup==='rainbow';
    const text=rainbow?(language==='en'?'Match 5 to make a rainbow':'이제 5개를 이어 무지개 만들기'):
     (language==='en'?'Activate the special tile':'이번엔 특수 조각을 터뜨려요');
    lessonState=next;lesson={pair,text};
   }
  }
  for(const index of [first,second]){
   const special=state.board[index]?.special;
   if(special&&!learned.specials.includes(special))learned.specials.push(special);
  }
  save();
 }
 window.addEventListener('hashchange',clear);
 return {update,moved,used,clear};
}
