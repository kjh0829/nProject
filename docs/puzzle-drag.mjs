// Movement distance is a fallback for flicks. Landing on a neighbour always
// wins, even if the browser coalesced all intermediate pointermove events.
const PREVIEW=8, FLICK=22;
const inside=(rect,x,y)=>x>=rect.left&&x<rect.right&&y>=rect.top&&y<rect.bottom;
export function createPuzzleDrag(board,{canPlay,onSwap,onTap}) {
 let gesture=null;
 let suppressUntil=0;
 // A second finger can land outside the board, including on another control.
 function interrupt(event){
  if(event.pointerType!=='touch'||event.pointerId===gesture?.id)return;
  suppressUntil=performance.now()+450;
  cancel();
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
  cancel();
  const index=Number(tile.dataset.puzzleIndex),cols=Number(board.dataset.cols)||6;
  // Snapshot only the four adjacent slots before the dragged tile moves on
  // top of them. Pointer capture and touch hit testing can both hide the end tile.
  const neighbours=[];
  for(const step of [-1,1,-cols,cols]){
   const i=index+step,other=board.children[i];
   if(!other||Math.abs(step)===1&&Math.floor(i/cols)!==Math.floor(index/cols))continue;
   neighbours.push({index:i,step,tile:other,rect:other.getBoundingClientRect()});
  }
  if(event.isTrusted)board.setPointerCapture(event.pointerId);
  if(event.pointerType==='touch')document.addEventListener('pointerdown',interrupt,true);
  gesture={id:event.pointerId,tile,index,cols,neighbours,rect:tile.getBoundingClientRect(),
    x:event.clientX,y:event.clientY,swiped:false};
 });
 function locate(start,event){
  const x=event.clientX,y=event.clientY,dx=x-start.x,dy=y-start.y;
  const distance=Math.max(Math.abs(dx),Math.abs(dy));
  const hit=start.neighbours.find(n=>inside(n.rect,x,y));
  const horizontal=hit?Math.abs(hit.step)===1:Math.abs(dx)>=Math.abs(dy);
  const step=horizontal?Math.sign(dx):Math.sign(dy)*start.cols;
  const neighbour=hit||start.neighbours.find(n=>n.step===step);
  const target=neighbour&&!neighbour.tile.disabled?neighbour:null;
  return {target,horizontal,distance,dx,dy,hit,here:inside(start.rect,x,y)};
 }
 board.addEventListener('pointermove',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  if(!canPlay()){cancel();return;}
  const {target,horizontal,distance,dx,dy,hit}=locate(gesture,event);
  if(hit||distance>=FLICK)gesture.swiped=true;
  if(!gesture.swiped&&distance<PREVIEW)return;
  const axis=horizontal?'offsetLeft':'offsetTop';
  const limit=target?Math.abs(target.tile[axis]-gesture.tile[axis]):0;
  const offset=Math.max(-limit,Math.min(limit,horizontal?dx:dy));
  const scale=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1.05;
  gesture.tile.style.transform='translate('+(horizontal?offset:0)+'px,'+(horizontal?0:offset)+'px) scale('+scale+')';
  gesture.tile.classList.add('is-dragging');
  board.querySelector('.drag-target')?.classList.remove('drag-target');
  if(target)target.tile.classList.add('drag-target');
 });
 board.addEventListener('pointerup',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const start=gesture;
  const {target,distance,hit,here}=locate(start,event);
  cancel();
  suppressUntil=performance.now()+450;
  if(!canPlay()||start.tile.disabled||board.children[start.index]!==start.tile)return;
  if(hit||distance>=FLICK){
   if(target)onSwap(start.index,target.index);
  }else if(!start.swiped&&(here||distance<PREVIEW)){
   onTap(start.index);
  }
 });
 board.addEventListener('click',event=>{
  // Handle each new pointerup immediately. Only discard the compatibility
  // click that follows it, never keyboard or assistive activations.
  if(event.detail>0&&performance.now()<suppressUntil){
   event.preventDefault();event.stopImmediatePropagation();
  }
 },true);
 board.addEventListener('pointercancel',()=>{suppressUntil=performance.now()+450;cancel();});
 board.addEventListener('lostpointercapture',event=>{if(event.target===board&&event.pointerId===gesture?.id)cancel();});
 window.addEventListener('hashchange',cancel);
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 return {cancel};
}
