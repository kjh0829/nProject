const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [lang,width] of [['ko',360],['en',390]]){
   const p=await browser.newPage({viewport:{width,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const shot=async id=>{
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+lang+'-'+id+'.png'});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),id);
   };
   await p.goto(base+'?lang='+lang+'#home');
   await p.click('#first-open');
   await p.click('#first-model [value=male]');
   await p.click('#first-sets [value=dusk]');
   await p.waitForSelector('#first-art canvas[data-body=male]');
   await shot('first');
   await p.click('#first-play');
   await p.waitForSelector('.puzzle-tile');
   assert.match(p.url(),/#challenge\?journey=1/);
   await p.goto(base+'?lang='+lang+'#avatar');
   await p.waitForSelector('#avatar-stage canvas[data-body=male]');
   await p.click('#runway-day');
   await p.waitForSelector('.catwalk canvas');
   await shot('runway');
   await p.click('#dress-code .mix-head button');
   await p.click('[data-sheet=outfit-export]');
   await p.click('#duo-toggle');
   await p.selectOption('#photo-format','cover');
   await p.selectOption('#photo-light','warm');
   await p.selectOption('#photo-face','sparkle');
   await p.fill('#outfit-card-name','After Hours');
   await shot('studio');
   for(const format of ['cover','phone','card']){
    await p.selectOption('#photo-format',format);
    if(format==='phone')await p.click('#duo-toggle');
    if(format==='card')await p.selectOption('#photo-camera','portrait');
    await p.click('#outfit-export-button');
    await p.waitForSelector('#outfit-export-preview img');
    const img=p.locator('#outfit-export-preview img');
    assert.deepEqual(await img.evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight];}),[900,format==='phone'?1600:1200]);
    if(process.env.SHOTS&&lang==='ko'){
     const save=p.waitForEvent('download');
     await p.click('#outfit-export-preview a[download]');
     await (await save).saveAs(process.env.SHOTS+'/'+format+'.png');
    }
   }
   await p.click('#fitting-sheet [data-dismiss]');
   await p.click('#avatar .model-picker [data-body=female]');
   await p.waitForSelector('#avatar-stage canvas[data-body=female]');
   await p.goto(base+'?lang='+lang+'#avatar?view=shop');
   await p.click('[data-avatar-slot=top]');
   await p.click('[data-avatar-item=top-mint]');
   await p.click('[data-avatar-slot=hat]');
   await p.click('[data-avatar-item=hat-beret]');
   await p.waitForSelector('#avatar-stage [data-item=hat-beret]',{state:'attached'});
   await shot('goal');
   await p.click('#outfit-goal');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).collection?.target);
   await p.click('nav a[href="#home"]');
   const inspect=p.locator('#home .collection-wish-inspect');
   await inspect.scrollIntoViewIfNeeded();
   await shot('home');
   await inspect.click();
   for(const item of ['top-mint','hat-beret'])await p.waitForSelector('#avatar-stage [data-item="'+item+'"]',{state:'attached'});
   assert.deepEqual(errors,[]);
   await p.close();
   console.log(lang,width,'debut, runway, print formats, whole outfit target PASS');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
