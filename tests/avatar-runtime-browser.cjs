const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const engine=process.env.AVATAR_BROWSER||'chromium';
const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
(async()=>{
 const {studioItems:avatarItems}=await import('../docs/avatar-data.mjs');
 const browser=await({chromium,webkit}[engine]).launch({headless:true});
 fs.mkdirSync('test-results',{recursive:true});
 try{for(const width of [360,390]){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await context.newPage(),errors=[],crashes=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>crashes.push('renderer crashed'));page.on('request',r=>requests.push(r.url()));
  const {emptyAvatar}=await import('../docs/avatar-core.mjs');
  const checkedIn=await require('./avatar-visit.cjs')(emptyAvatar());
  await page.addInitScript(start=>{
   if(!localStorage.getItem('teum-avatar-v1'))localStorage.setItem('teum-avatar-v1',JSON.stringify(start));
   localStorage.setItem('teum-fire-quick-v1','{"test":"preserve"}');
  },checkedIn);
  await page.goto(base+'#read');
  await page.waitForFunction(()=>localStorage.getItem('teum-avatar-v1'));
  assert.equal(await page.locator('canvas.avatar-raster').count(),0);
  assert.equal(requests.some(url=>url.includes('/avatar-wardrobe-renderer.mjs')||url.includes('/studio-wardrobe/')||url.includes('/wardrobe-v1/')),false,'Direct records entry must not load avatar textures or renderer');
  const wallet=await page.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
  const nav=view=>page.locator(view==='read'?'header .profile-link':`header nav a[href="#${view}"]`).click();
  await nav('avatar');await page.waitForSelector('#avatar-stage canvas');
  for(const slot of ['hair','hat','top','bottom','shoes','accessory']){
   await page.locator(`[data-avatar-slot="${slot}"]`).click();
   for(const item of avatarItems.filter(i=>i.slot===slot&&!i.body)){
    await page.click(!checkedIn.owned.includes(item.id)?'[data-avatar-tab=shop]':'[data-avatar-tab=wardrobe]');
    await page.locator(`[data-avatar-item="${item.id}"]`).click();
    await page.waitForSelector(`#avatar-stage [data-item="${item.id}"]`,{state:'attached'});
    const stats=await page.evaluate(async()=>{const {avatarCanvasStats}=await import('./avatar-wardrobe-renderer.mjs?v=41');const {avatarPreviewStats}=await import('./avatar-runtime.mjs?canvas=studio-wrap-v20');return{...avatarCanvasStats(),...avatarPreviewStats(),svg:document.querySelectorAll('#avatar-stage svg,#avatar-items svg').length};});
    assert.equal(stats.svg,0);assert(stats.texturePixels<=stats.limits.texturePixels);assert(stats.canvasPixels<4_000_000,'Visible preview buffers exceeded 16 MB');
   }
  }
  for(const skin of ['peach','honey','cocoa','rose'])for(const face of ['smile','sparkle','calm']){
   await page.evaluate(async({skin,face})=>{const {renderAvatarCanvas}=await import('./avatar-wardrobe-renderer.mjs?v=41');const c=await renderAvatarCanvas({skin,face},{width:400,height:900});const ctx=c.getContext('2d'),data=ctx.getImageData(0,0,c.width,c.height).data;let opaque=0;for(let i=3;i<data.length;i+=4)if(data[i]>180)opaque++;c.width=c.height=0;if(opaque<5000)throw Error('Empty native Canvas artwork');},{skin,face});
  }
  for(let n=0;n<12;n++){
   await nav('avatar');await page.waitForSelector('#avatar-stage canvas');
   await page.evaluate(async()=>{const image=document.querySelector('#avatar-stage canvas');const {navigateTo}=await import('./navigation.mjs');navigateTo('#read');await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(image.width!==0||image.height!==0)throw Error('Hidden preview retained its backing buffer');});
   await nav('home');await page.waitForSelector('[data-home-avatar] canvas');await nav('journey');
   await page.waitForSelector('.map-player canvas');
   // The map displays both the player and the chapter's unlock sample.
   await page.waitForSelector('.sewn-sample canvas');
   assert.equal(await page.locator('.map-player canvas,.sewn-sample canvas').count(),2);
   assert.equal(await page.locator('canvas.avatar-raster').count(),2);
   assert.equal(await page.locator('#avatar canvas,[data-home-avatar] canvas').count(),0);
  }
  await nav('avatar');await page.waitForSelector('#avatar-stage canvas');
  await page.waitForFunction(async()=>!(await import('./avatar-wardrobe-renderer.mjs?v=41')).avatarCanvasStats().queued);
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.equal(await page.locator('canvas.avatar-raster').count(),0);
  const unloaded=await page.evaluate(async()=> (await import('./avatar-wardrobe-renderer.mjs?v=41')).avatarCanvasStats());
  assert.equal(unloaded.texturePixels,0);
  assert.equal(unloaded.portraitPixels,0);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await page.waitForSelector('#avatar-stage canvas');
  await page.click('[data-sheet=outfit-export]');await page.locator('#outfit-export-button').click();await page.waitForSelector('#outfit-export-preview img');
  assert.deepEqual(await page.locator('#outfit-export-preview img').evaluate(async image=>{await image.decode();return[image.naturalWidth,image.naturalHeight];}),[900,1200]);
  await page.click('#fitting-sheet [data-dismiss]');
  assert.equal(await page.evaluate(()=>localStorage.getItem('teum-avatar-v1')),wallet);
  assert.equal(await page.evaluate(()=>localStorage.getItem('teum-fire-quick-v1')),'{"test":"preserve"}');
  assert.equal(requests.some(url=>url.includes('/avatar-art.mjs')),false,'Production must never import the recursive SVG renderer');
  assert.deepEqual(errors,[]);assert.deepEqual(crashes,[]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  // Use the real picker for all male cuts. The login-free wallet
  // may acquire the male starter kit, but previews must never spend points.
  const fitted=avatarItems.filter(i=>i.slot==='hair'&&i.body==='male');
  assert.equal(fitted.length,10);
  await page.click('#avatar .model-picker [data-body=male]');
  await page.waitForSelector('#avatar-stage canvas[data-body=male]');
  await page.click('[data-avatar-slot=hair]');
  const man=await page.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
  const seen=[];
  for(const tab of ['wardrobe','shop']){
   await page.click('[data-avatar-tab='+tab+']');
   const ids=await page.locator('[data-avatar-item]').evaluateAll(nodes=>nodes.map(n=>n.dataset.avatarItem));
   for(const id of ids){
    assert(fitted.some(h=>h.id===id),id);
    await page.locator('[data-avatar-item="'+id+'"]').click();
    await page.waitForSelector('#avatar-stage [data-item="'+id+'"]',{state:'attached'});
    seen.push(id);
   }
  }
  assert.deepEqual(seen.sort(),fitted.map(i=>i.id).sort());
  assert.equal(await page.evaluate(()=>localStorage.getItem('teum-avatar-v1')),man);
  await page.click('#avatar .model-picker [data-body=female]');
  await page.waitForSelector('#avatar-stage canvas[data-body=female]');
  await page.click('[data-avatar-slot=hair]');
  await page.click('[data-avatar-tab=shop]');
  for(const {id} of fitted)assert.equal(await page.locator('[data-avatar-item="'+id+'"]').count(),0);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:`test-results/avatar-canvas-${engine}-${width}.png`,fullPage:true});
  await context.close();console.log(`${engine} ${width}px DPR3: direct records, all ${avatarItems.length} studio items/12 looks, bounded buffers, 12 navigation cycles, pagehide/restore and PNG; wallet unchanged PASS`);
 }
 await require('./avatar-motion-browser.cjs')(browser,base);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
