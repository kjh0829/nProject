// Tap through a real fitting and return. Keep this separate from the previous
// build comparison so the historical layout doesn't have to support the feature.
const assert=require('node:assert/strict');
const path=require('node:path');
module.exports=async function goalFlow(browser,url,out){
 for(const [width,height] of [[320,568],[360,640],[390,844]])for(const lang of ['ko','en']){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale:lang,reducedMotion:'reduce',serviceWorkers:'block'});
  const tag=lang+'-'+width,errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const shot=async name=>p.screenshot({path:path.join(out,tag+'-'+name+'.png'),animations:'disabled'});
  async function visible(...selectors){
   const failures=await p.evaluate(selectors=>{
    const errors=[];
    for(const selector of selectors){
     const nodes=document.querySelectorAll(selector);
     if(!nodes.length)errors.push('missing '+selector);
     for(const node of nodes){
      const r=node.getBoundingClientRect();
      if(r.width<43.9||r.height<43.9||r.left<-.5||r.right>innerWidth+.5||
       ![2,r.height/2,r.height-2].every(d=>node.contains(document.elementFromPoint(r.x+r.width/2,r.y+d))))
       errors.push(selector+' '+[r.x,r.y,r.width,r.height].join(','));
     }
    }
    return errors;
   },selectors);
   assert.deepEqual(failures,[],tag+' · '+failures);
  }
  try{
   await p.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-31T12:30:00Z');});
   await p.goto(url+'?lang='+lang+'#home');
   await p.waitForSelector('[data-home-avatar] canvas');
   const resources=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname.split('/').at(-1)));
   assert.equal(resources.includes('en.mjs'),lang==='en');
   for(const module of ['avatar.mjs','puzzle-lab.mjs','outfit-export.mjs'])assert(!resources.includes(module),module);
   await p.tap('#first-open');await p.waitForSelector('#first-art canvas');
   await p.tap('#first-save');await p.waitForSelector('#first-dialog',{state:'hidden'});
   const tab=async key=>{await p.tap('nav a[href="#'+key+'"]');await p.waitForSelector(key==='avatar'?'#avatar-stage canvas':'[data-home-avatar] canvas');};
   await tab('avatar');await p.tap('[data-avatar-tab=shop]');
   await p.waitForSelector('[data-avatar-item=top-night] canvas');
   await p.tap('[data-avatar-item=top-night]');await p.waitForSelector('#avatar-go');
   await p.tap('[data-avatar-slot=hair]');await p.tap('[data-avatar-item=hair-milktea]');
   await p.waitForSelector('#avatar-stage [data-item=hair-milktea]',{state:'attached'});
   await shot('bundle');
   await visible('#avatar-slots button','#avatar-bundle','#outfit-goal','#avatar-go');
   await p.tap('#avatar-bundle');await p.waitForSelector('#avatar-item-name button');
   assert.equal(await p.locator('#avatar-item-name button').count(),2);
   await p.tap('#avatar-bundle');
   await p.tap('#avatar-go');
   await shot('earn');
   const routes=await p.locator('#earn-dialog .earn-option').evaluateAll(links=>links.map(a=>a.hash));
   assert.equal(routes[0],'#challenge?journey=1');
   assert(routes.includes('#challenge?quest=3')&&routes.includes('#challenge?quest=2'));
   assert.match(await p.innerText('.earn-plan'),/160 P/);
   await p.keyboard.press('Escape');
   await p.tap('#outfit-goal');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).collection?.target);
   await tab('home');await p.waitForSelector('.goal-portrait canvas');
   await shot('goal');
   await visible('#home .goal-funds','#home .collection-wish-inspect','#home .collection-wish-clear','a.quest-row');
   assert.equal(await p.locator('a.quest-row').count(),3);
   await tab('avatar');await p.waitForSelector('#avatar-items canvas');
   await shot('return');
   await visible('#avatar-slots button','[data-avatar-tab]');
   assert.equal(await p.locator('.avatar-shopping').evaluate(el=>el.scrollTop),0);
   await tab('home');await p.tap('#home .collection-wish-inspect');
   await p.waitForSelector('#avatar-stage [data-item=top-night]',{state:'attached'});
   await visible('#avatar-slots button','#avatar-bundle');
   await p.tap('#avatar-bundle');await p.locator('#avatar-item-name button').first().tap();
   assert(await p.isHidden('#avatar-bundle'));
   assert.equal(await p.locator('#avatar-item-name button').count(),1);
   assert.deepEqual(errors,[]);
   console.log(tag,'goal, checkout, reward plan and return PASS');
  }finally{await p.close();}
 }
 // A missing lazy chunk must leave a visible recovery action and usable navigation.
 const offline=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 try{
  await offline.route('**/avatar.mjs?wardrobe=*',route=>route.abort());
  await offline.goto(url+'?lang=en#avatar');
  await offline.waitForSelector('.closet-retry');
  assert.match(await offline.innerText('.closet-retry'),/Reload/);
  await offline.tap('nav a[href="#home"]');
  await offline.waitForSelector('[data-home-avatar] canvas');
  await offline.unrouteAll();
  await offline.tap('nav a[href="#avatar"]');
  await offline.tap('.closet-retry');
  await offline.waitForSelector('#avatar-stage canvas');
 }finally{await offline.close();}
};
