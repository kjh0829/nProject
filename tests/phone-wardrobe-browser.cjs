// Member only, no disk database. The public wardrobe has a different layout.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:29053';
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29053,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  let checked=0;
  for(const body of ['male','female']){
   const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR',viewport:{width:393,height:648}});
   page.setDefaultTimeout(12000);
   page.on('dialog',dialog=>dialog.accept());
   const tap=s=>page.locator(s).first().tap();
   await page.goto(origin);
   await page.tap('#open-register');
   await page.fill('#user','fitting'+body);await page.fill('#pass','fitting-phone-139');
   await tap('[value=register]');await tap('#join-accept');await page.waitForSelector('#first-open');
   if(body==='male'){
    await tap('#first-open');await tap('#first-model [value=male]');await tap('#first-save:enabled');
    await page.waitForFunction(()=>runway.value.body==='male');
   }else await tap('#first-skip');
   await page.waitForFunction(()=>!runway.value.welcomeLook);
   await page.goto(origin+'/?lang=ko#avatar?view=shop');await page.waitForSelector('.avatar-item:enabled');
   // Read the live rack, including locked clothing. No fixed page counts or sale prices.
   const {count,issues}=await page.evaluate(async()=>{
    const {wearables}=await import('/wardrobe-core.mjs');
    const originals=new Set(wearables.map(item=>item.name));
    const ids=new Set(),issues=[];
    for(const slot of document.querySelectorAll('[data-avatar-slot]')){
     slot.click();
     for(;;){
      const cards=[...document.querySelectorAll('.avatar-item')];
      for(const card of cards){
       const id=card.dataset.avatarItem,name=card.querySelector('strong');
       if(ids.has(id))throw Error('repeated card '+id);
       ids.add(id);
       if(name.textContent!==name.title&&originals.has(name.textContent))issues.push(id+' ambiguous name');
       if(!name.title||!card.getAttribute('aria-label').includes(name.title))issues.push(id+' full name');
       for(const el of card.querySelectorAll('strong,small')){
        const size=parseFloat(getComputedStyle(el).fontSize);
        for(const scale of [1,1.3]){
         if(scale>1)el.style.setProperty('font-size',size*scale+'px','important');
         const b=el.getBoundingClientRect(),r=card.getBoundingClientRect();
         if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1||b.bottom>r.bottom+1)issues.push(id+' '+scale);
        }
       }
      }
      const next=document.querySelector('.rack-pages [aria-label="다음 페이지"]');
      if(!next||next.disabled)break;
      next.click();
     }
    }
    return {count:ids.size,issues};
   });
   assert(count>100,body+' rack incomplete');checked+=count;assert.deepEqual(issues,[]);
   if(body==='male'){await page.close();continue}
   await page.goto(origin+'/?selection#avatar?item=top-night');await page.waitForSelector('#rack-heart[data-favorite=top-night]');
   await tap('[data-avatar-slot=bottom]');await tap('.avatar-item:enabled');
   const value=()=>page.evaluate(()=>JSON.stringify([runway.value.owned,runway.value.equipped,runway.value.dyes,runway.value.spent]));
   const before=await value();
   const cdp=process.env.BROWSER!=='webkit'&&await page.context().newCDPSession(page);
   const panels=async selector=>{
    for(const [width,height,notch] of [[320,568],[393,648],[390,844],[667,315],[390,844,true],[844,390,true]]){
     const insets=notch&&cdp?(width>height?{top:0,bottom:21,left:47,right:47}:{top:47,bottom:34,left:0,right:0}):{top:0,bottom:0,left:0,right:0};
     if(cdp)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets});
     await page.setViewportSize({width,height});
     const errors=await page.locator(selector).evaluate(async (root,insets)=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const errors=[];
      const labels=[...root.querySelectorAll('*')].filter(e=>e.clientWidth&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
      const sizes=labels.map(e=>parseFloat(getComputedStyle(e).fontSize));
      for(const scale of [1,1.3]){
       if(scale>1)labels.forEach((e,i)=>e.style.setProperty('font-size',sizes[i]*scale+'px','important'));
       for(const e of [root,...root.querySelectorAll('.mix-tools,.rack-content,button,select,.compare-name')]){
        const b=e.getBoundingClientRect();
        if(!b.height||!b.width)continue;
        if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)errors.push([e.id||e.className||e.innerText,scale,'overflow']);
        if(e.matches('button,select')&&(b.top<insets.top-1||b.bottom>innerHeight-insets.bottom+1||b.left<insets.left-1||b.right>innerWidth-insets.right+1))
         errors.push([e.id||e.innerText,scale,'unsafe',b.toJSON()]);
        if(e.matches('button,select')&&!e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))errors.push([e.className,scale,'obscured']);
       }
      }
      labels.forEach(e=>e.style.removeProperty('font-size'));
      return errors;
     },insets);
     assert.deepEqual(errors,[],selector+' '+width+' '+JSON.stringify(errors));
    }
   };
   await tap('#avatar-item-detail button[aria-haspopup]');
   assert.equal(await page.locator('#avatar-bundle').getAttribute('aria-expanded'),'false');
   assert.match(await page.locator('#avatar-bundle').innerText(),/부족/);
   await panels('#rack-detail');
   await tap('#avatar-bundle');await page.waitForSelector('#avatar-item-name button');
   assert.equal(await page.locator('#avatar-item-name button').count(),2);
   await tap('#avatar-item-name button');await page.waitForSelector('#avatar-bundle',{state:'hidden'});
   await tap('#rack-detail .sheet-head button');await tap('#mix-dye');
   await panels('#mix-room');
   await tap('.mix-swatches button[aria-label=체리]');await tap('#mix-room .mix-head button');
   assert.equal(await value(),before);
  }
  console.log('PASS',checked,'member rack names, enlarged type, price disclosure and landscape dyes');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
