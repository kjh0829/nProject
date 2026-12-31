import {msg,language} from './locale.mjs';
import {bestHint} from './puzzle-core.mjs';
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
 let currentSpecial=null;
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
  let cells=[];
  if(!learned.move){
   cells=bestHint(state)?.pair||[];
   if (cells.length === 0) return;
   copy.textContent=msg('표시된 두 조각을 바꿔요.');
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
 function used(state,first,second){
  for(const index of [first,second]){
   const special=state.board[index]?.special;
   if(special&&!learned.specials.includes(special))learned.specials.push(special);
  }
  save();
 }
 window.addEventListener('hashchange',clear);
 return {update,moved,used,clear};
}
