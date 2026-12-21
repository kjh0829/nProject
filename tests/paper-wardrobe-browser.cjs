const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await ({chromium,webkit}[process.env.AVATAR_BROWSER||'chromium']).launch();
 try{
  for(const [width,height,lang] of [[320,568,'en'],[390,844,'ko']]){
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400&&r.url().includes('studio-wardrobe'))errors.push(r.url());});
   const click=s=>p.locator(s).click({timeout:10000});
   const wait=s=>p.waitForSelector(s,{timeout:10000});
   const applyMix=async()=>{
    // The old stage can still be visible while the wallet lock is pending.
    await click('.mix-primary');
    await p.waitForSelector('#mix-room',{state:'hidden'});
    await wait('#avatar-stage canvas');
   };
   const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
   const fits=async()=>assert(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(n=>n.scrollWidth<=n.clientWidth+1)));
   await p.goto(base+'?lang='+lang+'#avatar');
   await wait('#avatar-stage canvas');
   const original=await read();
   // Only the visible skirt may take its dye, even against a similarly
   // colored shirt. Check two boxes inside the real photographic overlap.
   const pixels=await p.evaluate(async()=>{
    const {renderAvatarCanvas}=await import('./avatar-wardrobe-renderer.mjs?v=16');
    const equipped={top:'top-stripe',bottom:'bottom-check'};
    async function sample(bottom){
     const frame=[528-40/.6183,1508-575/.6183,100/.6183,100/.6183];
     const c=await renderAvatarCanvas({equipped,dyes:{top:3,bottom}},{frame,width:100,height:100});
     try{return c.getContext('2d').getImageData(0,0,100,100).data;}
     finally{c.width=c.height=0;}
    }
    const a=await sample(5),b=await sample(9);
    const diff=(y,h)=>a.slice(400*y,400*(y+h)).filter((n,i)=>n!==b[400*y+i]).length;
    return [diff(0,30),diff(64,25)];
   });
   assert.equal(pixels[0],0,'Skirt dye escaped onto the shirt');
   assert(pixels[1]>5000,'Skirt failed to take the dye');
   await click('#mix-dye');await wait('.mix-model canvas');
   await fits();
   assert.equal(await p.locator('.mix-swatches button').count(),12);
   const colors={hair:7,tips:8,eyes:3,top:4,bottom:1,shoes:2};
   for(const [id,index] of Object.entries(colors)){
    await click('.mix-parts [value='+id+']');
    await click('.mix-swatches [value="'+index+'"]');await wait('.mix-model canvas');
   }
   await click('.mix-compare');assert(await p.locator('.mix-primary').isDisabled());
   await click('.mix-compare');await applyMix();
   assert.deepEqual((await read()).dyes,colors);
   await click('[data-sheet=collection-looks]');
   await click('[data-save-look="5"]');await wait('.look-stamp canvas');await fits();
   await click('#fitting-sheet [data-dismiss]');
   await click('#mix-random');await click('[data-lock=hair]');
   await click('.mix-shuffle');await wait('.mix-model canvas');await fits();
   assert.equal(await p.locator('.mix-model [data-item="hair-cocoa"]').count(),1);
   await applyMix();
   await click('#avatar-before');await wait('#avatar-stage canvas');
   assert(await p.locator('#avatar-item-action').isDisabled()||await p.locator('#avatar-item-action').isHidden());
   await click('#avatar-before');await click('#avatar-undo');
   assert(await p.isHidden('#avatar-item-detail'));
   await click('#lookbook-open');await wait('.album-stamp canvas');
   const set=p.locator('.album-row[data-set=nocturne]');
   await set.scrollIntoViewIfNeeded();await wait('.album-row[data-set=nocturne] canvas');
   assert(await p.locator('.album-stamp canvas').count()<15);
   await set.click();await wait('#avatar-stage canvas');
   assert.equal(await p.locator('#avatar-stage [data-item=bottom-nocturne]').count(),1);
   await click('[data-avatar-tab=wardrobe]');await wait('#avatar-resume');
   assert(await p.isHidden('#avatar-item-detail'));
   await p.reload();await click('#avatar-resume');await wait('#avatar-stage canvas');
   assert.equal(await p.locator('#avatar-stage [data-item=bottom-nocturne]').count(),1);
   assert.deepEqual((await read()).equipped,original.equipped);
   assert.equal((await read()).spent,0);
   await click('#avatar-preview-cancel');await wait('#avatar-stage canvas');
   await click('#mix-dye');await click('.mix-actions button:nth-child(2)');await applyMix();
   assert.deepEqual((await read()).dyes,{});
   await click('[data-sheet=collection-looks]');await click('[data-load-look="5"]');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).dyes.hair===7);
   await click('#fitting-sheet [data-dismiss]');await fits();
   assert.deepEqual((await read()).dyes,colors);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log(lang,width,'colors, locks, comparison, undo, album, session preview, look #6 PASS');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
