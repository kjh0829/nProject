export function createPuzzleDrag(board,{canPlay,onSwap}) {
 let gesture=null;
 let suppressUntil=0;
 // A second finger can land outside the board, including on another control.
 function interrupt(event){
  if(event.pointerType!=='touch'||event.pointerId===gesture?.id)return;
  suppressUntil=performance.now()+450;
  cancel();
 }
 function targetFor(start,dx,dy) {
  const horizontal=Math.abs(dx)>=Math.abs(dy);
  const cols=Number(board.dataset.cols)||6;
  const target=start+(horizontal?(dx>0?1:-1):(dy>0?cols:-cols));
  if(target<0||target>=board.children.length||board.children[target].disabled||horizontal&&(start/cols|0)!==(target/cols|0))return null;
  return target;
 }
 function cancel() {
  if(!gesture)return;
  const {tile,id}=gesture;
  tile.style.removeProperty('transform');
  tile.classList.remove('is-dragging');
  board.querySelector('.drag-target')?.classList.remove('drag-target');
  gesture=null;
  document.removeEventListener('pointerdown',interrupt,true);
  if(board.hasPointerCapture(id))board.releasePointerCapture(id);
 }
 board.addEventListener('pointerdown',event=>{
  if(gesture&&event.pointerId!==gesture.id){cancel();return;}
  if(!canPlay()||!event.isPrimary||event.button!==0)return;
  const tile=event.target.closest('[data-puzzle-index]');
  if(!tile||tile.disabled)return;
  cancel();suppressUntil=0;
  if(event.pointerType==='touch')document.addEventListener('pointerdown',interrupt,true);
  gesture={id:event.pointerId,tile,index:Number(tile.dataset.puzzleIndex),x:event.clientX,y:event.clientY,dragging:false};
 });
 board.addEventListener('pointermove',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  if(!canPlay()){cancel();return;}
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(!gesture.dragging&&Math.max(Math.abs(dx),Math.abs(dy))<8)return;
  gesture.dragging=true;
  if(!board.hasPointerCapture(event.pointerId))board.setPointerCapture(event.pointerId);
  const target=targetFor(gesture.index,dx,dy);
  const horizontal=Math.abs(dx)>=Math.abs(dy);
  // Measure untransformed grid offsets. Never pull a piece out of the board.
  const axis=horizontal?'offsetLeft':'offsetTop';
  const limit=target===null?0:Math.abs(board.children[target][axis]-gesture.tile[axis]);
  const distance=Math.max(-limit,Math.min(limit,horizontal?dx:dy));
  const scale=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1.05;
  gesture.tile.style.transform=`translate(${horizontal?distance:0}px,${horizontal?0:distance}px) scale(${scale})`;
  gesture.tile.classList.add('is-dragging');
  board.querySelector('.drag-target')?.classList.remove('drag-target');
  if(target!==null)board.children[target].classList.add('drag-target');
 });
 board.addEventListener('pointerup',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const start=gesture,dx=event.clientX-start.x,dy=event.clientY-start.y;
  const wasDragging=start.dragging;
  cancel();
  if(!wasDragging)return;
  suppressUntil=performance.now()+450;
  const target=targetFor(start.index,dx,dy);
  if(canPlay()&&target!==null&&Math.max(Math.abs(dx),Math.abs(dy))>=22)onSwap(start.index,target);
 });
 board.addEventListener('click',event=>{
  if(performance.now()<suppressUntil){event.preventDefault();event.stopImmediatePropagation();suppressUntil=0;}
 },true);
 board.addEventListener('pointercancel',()=>{suppressUntil=performance.now()+450;cancel();});
 board.addEventListener('lostpointercapture',event=>{if(event.target===board)cancel();});
 window.addEventListener('hashchange',cancel);
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 return {cancel};
}
