// A same-URL history entry lets Back cancel only the frontmost sheet. Keep all
// fields, player data and focus references out of history, including on Forward.
const sheets=[];
let serial=0,waiting=false;

// The browser keeps same-URL entries on reload, while native dialogs close.
// Unwind only our own transient stack before recording a newly opened sheet.
if(globalThis.runway&&history.state?.runwayDialog&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
 const depth=history.state.runwayDepth||1;
 if(history.length>depth){
  waiting=true;
  window.addEventListener('popstate',back);
  history.go(-depth);
 }
}

function reconcile(){
 if(waiting)return;
 // Closing a confirmation may also dismiss its parent. Unwind in stack order
 // even if their asynchronous close events arrive in the opposite order.
 while(sheets.at(-1)?.closed){
  const sheet=sheets.pop();
  if(sheet.url!==location.href)continue;
  const target=typeof sheet.opener==='function'?sheet.opener():sheet.opener;
  if(target?.isConnected&&(target.closest('dialog[open]')||!document.querySelector('dialog[open]'))){
   target.focus({preventScroll:true});
  }
  if(history.state?.runwayDialog===sheet.id){
   waiting=true;
   history.back();
   return;
  }
 }
 if(!sheets.length)window.removeEventListener('popstate',back);
 // A new sheet can open while history.back() is still queued, including in
 // response to a cancelled attempt to leave an unfinished game.
 for(const sheet of sheets){
  if(sheet.recorded||!sheet.dialog.open||sheet.url!==location.href)continue;
  try{
   history.pushState({...history.state,runwayDialog:sheet.id,runwayDepth:sheets.indexOf(sheet)+1},'',sheet.url);
   sheet.recorded=true;
  }catch{/* The close button still works when history is unavailable. */}
 }
}

function back(){
 const top=sheets.at(-1);
 if(!waiting&&top?.dialog.open&&top.url===location.href&&history.state?.runwayDialog!==top.id){
  waiting=true;
  top.recorded=false;
  if(top.dialog.dispatchEvent(new Event('cancel',{cancelable:true})))top.dialog.close();
  // close() changes open immediately, but the close event may come after
  // another Back. Retire this sheet now so the next Back reaches its parent.
  // A cancelled dismissal or a synchronously reopened sheet stays active.
  if(!top.dialog.open)top.onClose();
 }
 waiting=false;
 reconcile();
}

export function guardDialog(dialog,opener=document.activeElement){
 if(!dialog.open||sheets.some(s=>s.dialog===dialog&&!s.closed))return;
 const sheet={dialog,opener,id:++serial,url:location.href,onClose:closed};
 sheets.push(sheet);
 function closed(){
  if(dialog.open)return; // Recovery codes and vote prompts replace a sheet in the same task.
  dialog.removeEventListener('close',closed);
  sheet.closed=true;
  reconcile();
 }
 window.addEventListener('popstate',back);
 dialog.addEventListener('close',closed);
 reconcile();
}
