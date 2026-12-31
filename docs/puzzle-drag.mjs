// Capture the resting grid once. Buttons scale when pressed and the moving
// button covers its neighbour, so neither is a reliable release target.
const PREVIEW=8, CROSSING=10, RIM=.3;
// A reduced-motion win can open the result sheet between pointerup and
// the browser's synthetic click. That click may hit a link under the same
// thumb, outside the board. A fresh press must work immediately.
function consumeTouchClick(up){
 if(up.pointerType!=='touch'||!up.isTrusted)return;
 const controller=new AbortController();
 const options={capture:true,signal:controller.signal};
 const timer=setTimeout(release,500);
 function release(){clearTimeout(timer);controller.abort();}
 window.addEventListener('pointerdown',release,options);
 window.addEventListener('click',event=>{
  if(!event.isTrusted||event.detail===0)return;
  release();
  if(Math.hypot(up.clientX-event.clientX,up.clientY-event.clientY)>24)return;
  event.preventDefault();
  event.stopImmediatePropagation();
 },options);
}
function slots(board){
 const cols=Number(board.dataset.cols)||6,rows=board.children.length/cols;
 const first=board.firstElementChild.getBoundingClientRect();
 const last=board.lastElementChild.getBoundingClientRect();
 const x=first.left+first.width/2,y=first.top+first.height/2;
 const width=(last.left+last.width/2-x)/(cols-1);
 const height=(last.top+last.height/2-y)/(rows-1);
 // Split gutters between cells. Allow a little thumb drift across the rim,
 // without wrapping to another row or reaching into a distant control.
 function axis(pixel,centre,pitch,count){
  const n=(pixel-centre)/pitch;
  if(n<-.5-RIM||n>count-.5+RIM)return -1;
  return Math.max(0,Math.min(count-1,Math.round(n)));
 }
 function at(px,py){
  const col=axis(px,x,width,cols),row=axis(py,y,height,rows);
  return col<0||row<0?-1:row*cols+col;
 }
 return {cols,width,height,at};
}
export function createPuzzleDrag(board,{canPlay,onSwap,onTap}) {
 let gesture=null;
 let suppressUntil=0;
 // A second finger can land outside the board, including on another control.
 function interrupt(event){
  if(event.pointerType!=='touch'||event.pointerId===gesture?.id)return;
  suppressUntil=performance.now()+450;
  cancel();
 }
 function onVisibility(){if(document.hidden)cancel();}
 function cancel() {
  if(!gesture)return;
  const {tile,id}=gesture;
  tile.style.removeProperty('transform');
  tile.classList.remove('is-dragging');
  board.querySelector('.drag-target')?.classList.remove('drag-target');
  gesture=null;
  document.removeEventListener('pointerdown',interrupt,true);
  window.removeEventListener('hashchange',cancel);
  window.removeEventListener('blur',cancel);
  document.removeEventListener('visibilitychange',onVisibility);
  if(board.hasPointerCapture(id))board.releasePointerCapture(id);
 }
 board.addEventListener('pointerdown',event=>{
  if(gesture&&event.pointerId!==gesture.id){cancel();return;}
  if(!canPlay()||!event.isPrimary||event.button!==0||!board.firstElementChild)return;
  const grid=slots(board);
  const index=grid.at(event.clientX,event.clientY),tile=board.children[index];
  if(!tile||tile.disabled)return;
  cancel();
  if(event.isTrusted)board.setPointerCapture(event.pointerId);
  if(event.pointerType==='touch')document.addEventListener('pointerdown',interrupt,true);
  // Event boards are rebuilt every round. Keep global listeners only for
  // the active gesture so dismissed boards can be collected.
  window.addEventListener('hashchange',cancel);
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',onVisibility);
  gesture={id:event.pointerId,tile,index,grid,x:event.clientX,y:event.clientY,swiped:false};
 });
 function locate(start,event){
  const {grid,index}=start,{cols,width,height}=grid;
  const x=event.clientX,y=event.clientY,dx=x-start.x,dy=y-start.y;
  const distance=Math.max(Math.abs(dx),Math.abs(dy));
  const end=grid.at(x,y);
  const sameRow=i=>Math.floor(i/cols)===Math.floor(index/cols);
  const hit=end>=0&&(Math.abs(end-index)===cols||Math.abs(end-index)===1&&sameRow(end));
  const horizontal=hit?sameRow(end):Math.abs(dx)>=Math.abs(dy);
  const step=horizontal?Math.sign(dx):Math.sign(dy)*cols;
  const next=hit?end:index+step;
  // On compact boards 22px can exceed half a cell. Use a proportional
  // flick threshold and reserve the first 12px for in-cell tap jitter.
  const flick=Math.min(22,Math.max(12,(horizontal?width:height)*.38));
  // A fingertip resting on a seam can cross it by a few pixels. Treat
  // neither that release nor its compatibility click as a second tap.
  const swipe=hit?distance>=CROSSING:distance>=flick;
  const tile=board.children[next];
  const target=swipe&&tile&&!tile.disabled&&(!horizontal||sameRow(next))?{index:next,tile}:null;
  return {target,horizontal,distance,dx,dy,swipe,here:end===index};
 }
 // A fast swipe can suppress the tap immediately after it on mobile
 // Chromium. Only consume touch motion for a gesture owned by this board.
 board.addEventListener('touchmove',event=>{
  if(gesture&&event.cancelable)event.preventDefault();
 },{passive:false});
 board.addEventListener('pointermove',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  if(!canPlay()){cancel();return;}
  const {target,horizontal,distance,dx,dy,swipe}=locate(gesture,event);
  if(swipe)gesture.swiped=true;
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
  const {target,swipe,here}=locate(start,event);
  cancel();
  suppressUntil=performance.now()+450;
  if(!canPlay()||start.tile.disabled||board.children[start.index]!==start.tile)return;
  consumeTouchClick(event);
  if(swipe){
   if(target)onSwap(start.index,target.index);
  }else if(!start.swiped&&here){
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
 return {cancel};
}
