// Register before loading the selected language so the first message cannot be lost.
self.onmessage=async event=>{
 try{
  const {solveCart}=await import('./cart-core.mjs');
  self.postMessage({ok:true,result:solveCart(event.data)});
 }catch(error){self.postMessage({ok:false,message:error.message});}
};
