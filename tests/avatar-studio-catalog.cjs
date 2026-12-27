// Use the production painter. Track actual layer reads, even if its cached
// texture never makes a network request in this particular combination.
module.exports=async function inspectStudio(page,cases,checkpoint){
 const results=[];
 for(let start=0;start<cases.length;start+=40){
  checkpoint('studio',cases[start].id,results);
  const batch=await page.evaluate(async tests=>{
   const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
   const rows=[];
   for(const {id,outfit,look,focus} of tests){
    const reads=new Set(),failures=[];
    let canvas;
    try{
     canvas=await renderAvatarCanvas(look,{outfit,width:144,height:300,
      ...(focus?{framing:'slot',focusSlot:focus,highResolution:true}:{}),
      observePlate:key=>reads.add(key.replace(/^male-(?=hair-)/,'').replace(/@\d+$/,''))});
     if(canvas.dataset.avatarRenderer!=='studio-canvas-v1'||canvas.dataset.body!==look.body||
      canvas.dataset.skin!==look.skin||canvas.dataset.face!==look.face||!reads.size)throw Error('Unexpected render or appearance');
     for(const [slot,item] of Object.entries(outfit)){
      const actual=canvas.querySelector('[data-layer="'+slot+'"]')?.dataset.item??null;
      if(actual!==item)throw Error('Unexpected '+slot+': '+actual+' expected '+item);
     }
     const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
     let opaque=0;
     for(let n=3;n<data.length;n+=4)if(data[n]>128)opaque++;
     if(opaque<100)throw Error('Empty studio image');
    }catch(e){failures.push({rule:'studio-render',message:String(e),outfit,look,focus});}
    finally{if(canvas)canvas.width=canvas.height=0;}
    rows.push({id,renderers:{canvas:!failures.length},plates:[...reads].sort(),failures,passed:!failures.length});
   }
   return rows;
  },cases.slice(start,start+40));
  results.push(...batch);
  for(const row of batch)if(!row.passed)console.error(row.id,JSON.stringify(row.failures));
 }
 return results;
};
