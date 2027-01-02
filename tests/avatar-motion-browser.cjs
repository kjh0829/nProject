// The animated canvas is a preview. Compare it with independent, static
// renders using the same outfit, frame and camera density.
const assert=require('node:assert/strict');
module.exports=async function motionTest(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(base+'#home');
  const home='[data-home-avatar] canvas';
  await page.waitForSelector(home+'.greeting');
  const stats=()=>page.evaluate(async()=>(await import('./avatar-runtime.mjs?canvas=studio-wrap-v20')).avatarPreviewStats());
  assert((await stats()).motionPixels>0);
  // The greeting class also disappears between natural blinks. Wait for
  // the browser to dispatch the actual preference change before reading
  // the buffer count, even if that quiet interval has already started.
  await page.evaluate(()=>{
   const preference=matchMedia('(prefers-reduced-motion: reduce)');
   preference.addEventListener('change',event=>{window.motionReduced=event.matches},{once:true});
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>window.motionReduced);
  await page.waitForSelector('.greeting',{state:'detached'});
  assert.equal((await stats()).motionPixels,0);
  await page.click('header nav a[href="#avatar"]');
  await page.waitForSelector('#avatar-stage canvas');
  await page.evaluate(()=>document.body.classList.add('gentle'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  const counts=await page.evaluate(async()=>{
   const {renderAvatarCanvas,prepareAvatarMotion}=await import('./avatar-wardrobe-renderer.mjs?v=44');
   const options={frame:[528-160/.6183,1508-945/.6183,300/.6183,450/.6183],width:600,height:900,zoom:true};
   let count=0;
   for(const body of ['female','male'])for(const face of ['smile','sparkle','calm']){
    const value={body,face,skin:body==='male'?'cocoa':'porcelain',dyes:{hair:1,tips:6,eyes:9},
     equipped:{hair:body==='male'?'hair-ronin':'hair-chocolate',hat:'hat-starlit',accessory:'acc-glasses',top:'starlight-station-couture'}};
    const c=await renderAvatarCanvas(value,options);
    const data=()=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const before=data();
    const motion=await prepareAvatarMotion(c,value,options);
    try{
     if(!motion.active||motion.blink!==(face!=='calm')||motion.pixels>1600000)throw Error('Unexpected active motion');
     for(const lid of [1,2]){
      motion.draw(.4,lid);
      const current=data();
      function changed(x,y,w,h){
       let points=0;
       for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
        const k=4*((j-70)*2*c.width+(i-180)*2);
        if(Math.abs(current[k]-before[k])+Math.abs(current[k+1]-before[k+1])+Math.abs(current[k+2]-before[k+2])>35)points++;
       }
       return points;
      }
      if(changed(244,75,184,74)||changed(256,153,43,61)||changed(313,151,28,6)||changed(346,165,9,15)||changed(328,200,33,14))
       throw Error('Hat, brow, glasses bridge or mouth moved '+body+'/'+face);
      if((changed(310,163,31,16)>15)!==motion.blink)throw Error('Eyelids '+body+'/'+face);
      if(changed(191,270,80,205)<100)throw Error('Missing wave '+body+'/'+face);
     }
     motion.restore();
     if(!data().every((v,i)=>v===before[i]))throw Error('Rest pose changed');
     count++;
    }finally{motion.close();c.width=c.height=0;}
   }
   // Short cuts may have no movable ends beneath a hat. Even then the
   // eyes must close, without moving the crown or the bridge of the glasses.
   const {mensHair}=await import('./menswear.mjs');
   for(const {id:hair} of mensHair){
    const value={body:'male',face:'smile',skin:'honey',equipped:{
     hair,hat:'hat-forest',accessory:'acc-glasses',top:'m-top-stripe'}};
    const c=await renderAvatarCanvas(value,options);
    const capture=()=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const before=capture();
    const motion=await prepareAvatarMotion(c,value,options);
    try{
     motion.draw(.42,2);
     const after=capture();
     let eyes=0;
     for(let y=0;y<244;y++)for(let x=0;x<c.width;x++){
      const i=4*(y*c.width+x);
      if(Math.abs(after[i]-before[i])<24)continue;
      if(y<160||x>=332&&x<350)throw Error('Moving crown or bridge '+hair);
      if(y>=188&&y<=228&&x>=258&&x<328)eyes++;
     }
     if(eyes<60)throw Error('Missing blink '+hair);
     if(hair==='hair-wolf'){
      // The short front piece must not restrict the nape to the near temple.
      for(const [left,right] of [[260,303],[366,401]]){
       let movement=0;
       for(let y=226;y<257;y++)for(let x=left;x<right;x++){
        const i=4*((y-70)*2*c.width+(x-180)*2);
        if(Math.abs(after[i]-before[i])+Math.abs(after[i+3]-before[i+3])>10)movement++;
       }
       if(movement<8)throw Error('Clipped wolf nape at '+left);
      }
     }
     motion.restore();
     if(!capture().every((v,i)=>v===before[i]))throw Error('Rest pose changed '+hair);
    }finally{motion.close();c.width=c.height=0;}
   }
   return count;
  });
  assert.equal(counts,6);
  assert.equal((await stats()).motionPixels,0);
  await page.evaluate(()=>document.body.classList.remove('gentle'));
  await page.waitForSelector('#avatar-stage canvas.greeting');
  await page.click('#avatar-zoom');
  await page.waitForSelector('#avatar-zoom-stage canvas.greeting');
  assert.equal(await page.locator('#avatar-stage .greeting,#avatar-items .greeting').count(),0);
  await page.click('#avatar-zoom-close');
  await page.click('header nav a[href="#journey"]');
  await page.waitForSelector('#avatar-stage canvas',{state:'detached'});
  assert.equal((await stats()).motionPixels,0);
  assert.deepEqual(errors,[]);
  console.log('Both heads, three expressions, fixed glasses and hat, hair, rest, reduced effects and zoom cleanup PASS');
 }finally{await page.close();}
};
