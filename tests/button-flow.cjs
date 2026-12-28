// Fresh browser contexts only. These controls must remain usable even when the
// sprite fails, and neither an introductory label nor a locale may move a pin.
const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function buttonFlow(browser, base, out) {
 const options = {viewport:{width:320,height:568}, isMobile:true, hasTouch:true,
  reducedMotion:'reduce', serviceWorkers:'block'};
 const url = new URL(base);
 url.hash = 'avatar?view=shop';
 let reference;
 for (const lang of ['ko','en']) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const toggle = page.locator('#avatar [data-tool-labels]');
  const pins = page.locator('.avatar-room [data-pin]');
  const positions = () => pins.evaluateAll(nodes => nodes.map(el => {
   const r = el.getBoundingClientRect();
   return [r.x,r.y,r.width,r.height].map(Math.round);
  }));
  const checkTargets = async selector => {
   const bad = await page.locator(selector).evaluateAll(nodes => nodes.filter(el => {
    const r = el.getBoundingClientRect();
    return r.width<43.99 || r.height<43.99 || ![2,r.height/2,r.height-2].every(y =>
     el.contains(document.elementFromPoint(r.x+r.width/2,r.y+y)));
   }).map(el => el.id || el.dataset.pin || el.outerHTML.slice(0,80)));
   assert.deepEqual(bad,[],lang+' · '+bad);
  };
  try {
   url.searchParams.set('lang',lang);
   await page.goto(url.href);
   await page.waitForSelector('html.tool-names #avatar-stage canvas');
   await checkTargets('[data-pin], #avatar [data-tool-labels], [data-avatar-slot]');
   const tools = await pins.evaluateAll(nodes => nodes.map(el => ({
    label:el.ariaLabel, short:el.dataset.caption,
    sprite:getComputedStyle(el,'::before').backgroundImage,
    cell:getComputedStyle(el,'::before').backgroundPosition
   })));
   assert.equal(tools.length,8);
   assert.equal(new Set(tools.map(t=>t.cell)).size,8);
   for (const t of tools) {
    assert.match(t.sprite,/controls\.svg/);
    assert(t.label && t.short && t.short.length<=6);
    assert.equal(/[가-힣]/.test(t.label+t.short),lang==='ko');
   }
   reference ??= await positions();
   assert.deepEqual(await positions(),reference);
   await page.tap('[data-pin=shuffle]');
   await page.waitForSelector('html.tool-art .mix-locks');
   await checkTargets('.mix-locks button,.mix-compare');
   await page.tap('[data-lock=hair]');
   assert.match(await page.locator('[data-lock=hair]').evaluate(el=>getComputedStyle(el,'::after').backgroundImage),/controls\.svg/);
   await page.tap('#mix-room .mix-head button');
   await page.tap('[data-pin=camera]');
   await page.waitForSelector('.photo-live canvas');
   await checkTargets('.photo-tools button');
   await checkTargets('.photo-create button');
   await page.tap('[data-photo-tool=scene]');
   assert(await page.isDisabled('[data-photo-value=studioAurora]'));
   await page.tap('#fitting-sheet [data-dismiss]');
   await page.tap('[data-sheet=collection-looks]');
   await page.waitForSelector('#fitting-sheet[open] .collection-looks');
   await page.tap('#fitting-sheet [data-dismiss]');
   await page.click('nav a[href="#home"]');
   await page.waitForSelector('#home .quest-row');
   const oneClose = async selector => {
    const b=page.locator(selector);
    await b.waitFor();
    await checkTargets(selector);
    assert(await b.evaluate(el=>getComputedStyle(el).fontSize==='0px'&&
     getComputedStyle(el,'::before').backgroundImage.includes('controls.svg')));
    await b.tap();
   };
   await page.tap('#star-open');
   await oneClose('#star-close');
   await page.tap('header .profile-link');
   await page.tap('#open-settings');
   await page.tap('#backup-open');
   await oneClose('#backup-close');
   await page.goto(url.href);
   await page.waitForSelector('html.illustrated:not(.tool-names) #avatar-stage canvas');
   assert.deepEqual(await positions(),reference);
   assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   await page.screenshot({path:path.join(out,lang+'-pins.png'),animations:'disabled'});
   await toggle.tap();
   assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   assert.deepEqual(await positions(),reference);
   await page.tap('#avatar-preview-label');
   assert.equal(await page.getAttribute('#avatar-preview-label','data-pin'),'full');
   await page.tap('#avatar-zoom');
   await page.tap('#avatar-zoom-dialog[open] #avatar-zoom-close');
   await page.tap('#filter-toggle');
   await page.tap('[data-availability=affordable]');
   await page.tap('#rack-apply');
   await checkTargets('.avatar-tabs [data-avatar-tab], #avatar-slots button, .garment:first-child .avatar-item');
   await page.tap('#filter-toggle');
   await page.tap('#rack-reset');
   await page.tap('[data-avatar-item=top-night]:enabled');
   await page.waitForSelector('#avatar-go');
   const before=await page.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
   await page.tap('[data-pin=camera]');
   await page.waitForSelector('.try-proof canvas [data-item=top-night]',{state:'attached'});
   await page.waitForSelector('.saved-proof canvas');
   // The temporary coat can be compared, but never enters the print.
   await page.evaluate(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
     if(this.canvas.width===900&&source.dataset?.avatarRenderer)
      window.printItems=Array.from(source.querySelectorAll('[data-item]'),e=>e.dataset.item);
     return draw.call(this,source,...args);
    };
   });
   await page.tap('#outfit-export-button');
   await page.waitForSelector('#outfit-export-preview img');
   const printed=await page.evaluate(()=>window.printItems);
   assert(printed.includes(JSON.parse(before).equipped.top)&&!printed.includes('top-night'));
   await page.tap('#duo-toggle');
   await page.tap('[data-photo-tool=filter]');
   await page.tap('[data-photo-value=mono]');
   await page.waitForSelector('.photo-live[aria-busy=false] canvas');
   assert(await page.isHidden('.try-proof'));
   assert(await page.locator('.photo-live').evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.y>=document.querySelector('#fitting-sheet .sheet-head').getBoundingClientRect().bottom-1&&
     r.height>90&&r.bottom<innerHeight;
   }));
   await page.tap('#fitting-sheet [data-dismiss]');
   assert.equal(await page.evaluate(()=>localStorage.getItem('teum-avatar-v1')),before);
   await page.waitForSelector('#avatar-stage [data-item=top-night]',{state:'attached'});
   await page.tap('#avatar-preview-cancel');
   await checkTargets('.avatar-tabs [data-avatar-tab], #avatar-undo, .garment:first-child .avatar-item');
   await page.tap('[data-avatar-item=top-night]:enabled');
   await page.waitForSelector('#avatar-go');
   await page.setViewportSize({width:667,height:315});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await checkTargets('[data-pin], #avatar-undo, #avatar-before, #avatar-preview-cancel, #avatar-go');
   await page.tap('#avatar-before');
   assert.equal(await page.getAttribute('#avatar-before','aria-pressed'),'true');
   await page.tap('#avatar-preview-cancel');
   await page.reload();
   await page.waitForSelector('html.tool-names #avatar-stage canvas');
   assert.deepEqual(errors,[]);
  } finally { await page.close(); }
 }
 const fallback = await browser.newPage(options);
 try {
  await fallback.route('**/icons/controls.svg', route=>route.abort());
  await fallback.goto(url.href);
  await fallback.waitForSelector('#avatar-stage canvas');
  assert(await fallback.locator('[data-pin]').evaluateAll(buttons=>buttons.length===8 &&
   buttons.every(button=>button.innerText && parseFloat(getComputedStyle(button).fontSize)>0 ||
    getComputedStyle(button,'::after').content.includes(button.dataset.mode))));
  await fallback.tap('[data-sheet=outfit-export]');
  await fallback.waitForSelector('#fitting-sheet[open] .outfit-export');
  await fallback.waitForSelector('.photo-controls select');
  assert.equal(await fallback.locator('.photo-controls select:visible').count(),6);
 } finally { await fallback.close(); }
 console.log('Localized pins, first visit, persistence, landscape fitting and text fallback PASS');
};
