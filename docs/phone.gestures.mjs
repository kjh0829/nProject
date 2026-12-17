// Keep native one-finger scrolling and normal clicks in all views and dialogs.
// WebKit can deliver gesture events even when CSS limits touch-action.
if(matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0){
 const options={capture:true,passive:false};
 function blockZoom(event){
  if(event.cancelable)event.preventDefault();
 }
 function blockPinch(event){
  if(event.touches.length>1)blockZoom(event);
 }
 for(const name of ['gesturestart','gesturechange','dblclick']){
  document.addEventListener(name,blockZoom,options);
 }
 document.addEventListener('touchstart',blockPinch,options);
 document.addEventListener('touchmove',blockPinch,options);
}
