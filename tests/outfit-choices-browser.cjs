const assert=require('node:assert/strict');
const engines=require('playwright');
(async()=>{
 const browser=await engines[process.env.AVATAR_BROWSER||'chromium'].launch({headless:true});
 try{
  for(const lang of ['ko','en']){
   const page=await browser.newPage({viewport:{width:lang==='ko'?390:320,height:700},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const url=new URL(process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/');
   url.searchParams.set('lang',lang);
   const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
   await page.addInitScript(()=>{
    const records=Object.fromEntries(Array.from({length:5},(_,i)=>[i+1,{score:500,stars:3,moves:2}]));
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
   });
   await page.goto(url.href+'#avatar?item=citrus-lane-top&choose=1');
   await page.waitForSelector('#reward-choice[open] .choice-figure canvas[data-body=male]');
   const before=await wallet();
   assert(await page.isDisabled('.choice-confirm'));
   await page.click('[data-piece=citrus-lane-top]');
   await page.click('#reward-choice header button');
   assert.deepEqual(await wallet(),before);
   await page.click('#edition-set');
   await page.click('#avatar-item-action');
   await page.waitForFunction(()=>document.querySelectorAll('.choice-figure canvas').length===2);
   assert(await page.evaluate(()=>{
    const dialog=document.querySelector('#reward-choice');
    return dialog.scrollWidth<=dialog.clientWidth&&document.documentElement.scrollWidth<=innerWidth;
   }));
   if(lang==='en')assert.doesNotMatch(await page.innerText('#reward-choice'),/[가-힣]/);
   for(const id of ['citrus-lane-top','m-citrus-lane-top','citrus-lane-skirt','m-citrus-lane-shoe']){
    await page.click('[data-piece="'+id+'"]');
   }
   assert.equal(await page.locator('#reward-choice [aria-pressed=true]').count(),3);
   await page.click('.choice-confirm');
   await page.waitForSelector('#reward-choice',{state:'hidden'});
   await page.waitForSelector('.reward-runway.ready canvas[data-body=male]');
   assert(await page.isVisible('.reward-runway.ready canvas[data-body=female]'));
   assert.equal(await page.locator('.reward-runway').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
   assert(await page.isVisible('[data-avatar-item=citrus-lane-skirt]'),'Show the piece received by the current character');
   const picked=await wallet();
   assert.deepEqual(picked.choices,{'citrus-lane-top':'m-citrus-lane-top','citrus-lane-skirt':'citrus-lane-skirt','citrus-lane-shoe':'m-citrus-lane-shoe'});
   assert.deepEqual(picked.equipped,before.equipped);
   assert.equal(picked.spent,before.spent);
   await page.reload();
   await page.waitForSelector('#avatar-stage canvas');
   assert(!await page.isVisible('#reward-choice'));
   await page.click('#avatar .model-picker [data-body=male]');
   await page.waitForSelector('#avatar-stage canvas[data-body=male]');
   await page.click('[data-avatar-item=m-citrus-lane-top]');
   await page.click('#avatar-item-action');
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.top==='m-citrus-lane-top');
   await page.click('#avatar .model-picker [data-body=female]');
   await page.waitForSelector('#avatar-stage canvas[data-body=female]');
   assert.deepEqual((await wallet()).equipped,before.equipped);
   // Sample every cut combination in native studio coordinates. A shifted
   // sleeve or shoe can look plausible in isolation and leave a visible gap.
   if(lang==='ko')assert.equal(await page.evaluate(async()=>{
    const {mensItems}=await import('./avatar-data.mjs');
    const {renderAvatarCanvas}=await import('./avatar-wardrobe-renderer.mjs?v=44');
    const cuts=slot=>[...new Map(mensItems.filter(i=>i.slot===slot).map(i=>[i.plate,i.id])).values()];
    const frame=[528-340/.6183,1508-1015/.6183,680/.6183,1060/.6183];
    let count=0;
    for(const top of cuts('top'))for(const bottom of cuts('bottom'))for(const shoes of cuts('shoes')){
     const equipped={hair:'hair-part',top,bottom,shoes};
     const c=await renderAvatarCanvas({body:'male',equipped},{width:680,height:1060,frame});
     try{
      const pixels=c.getContext('2d').getImageData(0,0,680,1060).data;
      for(const [x,y0,y1] of [[330,210,290],[195,450,510],[453,450,510],[315,425,540],[225,895,970],[385,895,970]]){
       for(let y=y0;y<=y1;y++)if(pixels[(x+680*y)*4+3]<165)throw Error('Gap at '+x+','+y+' in '+JSON.stringify(equipped));
      }
      count++;
     }finally{c.width=c.height=0;}
    }
    return count;
   }),60);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(lang,'direct stage choice, cancel, mixed claims, reload and separate outfits PASS');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
