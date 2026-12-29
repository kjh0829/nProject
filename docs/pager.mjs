// Keep positions for the current member page only. No writes to game saves.
const pages=new Map();
function pageSlice(key,count,size,focus=-1){
 const total=Math.max(1,Math.ceil(count/size));
 // A temporary change of column count must not round away the first visible
 // item's offset. Only an explicit page change or deep link moves this anchor.
 const offset=Math.min(Math.max(0,count-1),focus>=0?focus:pages.get(key)||0);
 const index=Math.floor(offset/size);
 if(offset)pages.set(key,offset);else pages.delete(key);
 return {index,total,start:index*size};
}
export function pager(control,surface,state,change){
 const {index,total}=state;
 control.classList.add('rp-pager');
 control.hidden=total<=1;
 control.replaceChildren();
 const go=step=>{
  const next=index+step;
  if(next>=0&&next<total)change(next);
 };
 function arrow(step){
  const b=document.createElement('button');
  b.type='button';
  b.setAttribute('aria-label',document.documentElement.lang==='en'?(step<0?'Previous page':'Next page'):step<0?'이전 페이지':'다음 페이지');
  b.textContent=step<0?'‹':'›';
  b.disabled=index+step<0||index+step>=total;
  b.onclick=()=>go(step);
  control.append(b);
 }
 arrow(-1);
 const output=document.createElement('span');
 output.setAttribute('aria-live','polite');
 output.textContent=(index+1)+' / '+total;
 control.append(output);
 arrow(1);
 if(!surface)return;
 let start;
 surface.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
 surface.ontouchcancel=()=>{start=null;};
 surface.ontouchend=e=>{
  if(!start||e.touches.length)return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){
   // Prevent a synthetic tap on the card moving beneath the finger.
   if(e.cancelable)e.preventDefault();
   go(dx<0?1:-1);
  }
 };
}
export function pageItems(key,items,size,control,surface,render,focus=-1){
 const state=pageSlice(key,items.length,size,focus);
 pager(control,surface,state,index=>{
  pages.set(key,index*size);
  render();
 });
 return items.slice(state.start,state.start+size);
}
