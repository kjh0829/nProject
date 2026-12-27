const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');

// Some Chromium builds let service worker traffic through during offline
// emulation. Disconnect at the server too and fail one asset on refresh.
const allowed=new Set([...require('../docs/offline-assets.json').files,'sw.js','offline-assets.json']);
const mime={html:'text/html',webmanifest:'application/manifest+json',js:'text/javascript',mjs:'text/javascript',
 css:'text/css',json:'application/json',png:'image/png',webp:'image/webp',svg:'image/svg+xml'};
for(const file of allowed)assert(mime[file.split('.').pop()], 'Missing offline test content type for '+file);
let offline=false,broken=false;
const server=createServer(async(req,res)=>{
 if(offline){req.socket.destroy();return;}
 const path=new URL(req.url,'http://localhost').pathname;
 const file=path.slice('/nProject/'.length)||'index.html';
 if(!path.startsWith('/nProject/')||!allowed.has(file)){res.writeHead(404).end();return;}
 if(broken&&file==='updates.json'){res.writeHead(503).end();return;}
 const bytes=await readFile(join(__dirname,'../docs',file));
 res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-cache'});
 res.end(bytes);
});
(async()=>{
 const browser=await chromium.launch();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/nProject/';
 try{
  for(const [width,lang] of [[360,'ko'],[390,'en']]){
   const ctx=await browser.newContext({viewport:{width,height:780},isMobile:true,hasTouch:true,reducedMotion:lang==='ko'?'no-preference':'reduce'});
   const p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(15000);
   const route=hash=>p.evaluate(hash=>{location.hash=hash;},hash);
   const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
   await p.goto(base+'?lang='+lang+'#home');
   await p.waitForSelector('[data-home-avatar] canvas');
   assert.equal(await p.evaluate(()=>localStorage.getItem('teum-playtest-v1')),null);
   assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0);
   if(lang==='ko'){
    const face=()=>p.evaluate(()=>document.querySelector('[data-home-avatar] canvas').toDataURL());
    const before=await face();
    await p.waitForSelector('[data-home-avatar] .greeting');
    assert.notEqual(await face(),before);
    await p.waitForSelector('.greeting',{state:'detached'});
    assert.equal(await face(),before);
   }
   await route('read?profile=1');await p.locator('.pass-tabs button').nth(2).click();
   await p.click('#playtest summary');
   await p.click('#playtest button');
   await route('read');await p.click('#offline summary');
   await p.click('#pack-save');
   await p.waitForSelector('#pack-remove',{timeout:60000}).catch(async e=>{throw Error((await p.innerText('#pack-status'))+' '+e);});
   await fits();
   if(lang==='en')assert.doesNotMatch((await p.innerText('#read')).replace('한국어',''),/[가-힣]/);
   await p.evaluate(()=>{
    const records=Object.fromEntries(Array.from({length:4},(_,i)=>[i+1,{score:400,moves:3,stars:2}]));
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
   });
   const cacheKeys=()=>p.evaluate(async()=>(await caches.keys()).sort());
   const original=await cacheKeys();
   broken=true;
   await p.click('#pack-save');
   await p.waitForFunction(()=>/확인한 뒤|Check your connection/.test(document.getElementById('pack-status').textContent));
   assert.deepEqual(await cacheKeys(),original);
   broken=false;offline=true;
   await ctx.setOffline(true);
   await p.reload({waitUntil:'domcontentloaded'});
   await route('avatar');
   await p.waitForSelector('html.illustrated #avatar-stage canvas');
   assert.equal(await p.locator('.avatar-room [data-pin]').count(),8);
   const wallet=()=>p.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
   const before=await wallet();
   await p.click('#lookbook-open');
   assert.equal(await p.locator('.album-row').count(),31);
   await fits();
   await p.click('.album-row[data-set=cafe]');
   await p.waitForSelector('#avatar-stage canvas');
   assert.equal(await p.inputValue('#edition-picker'),'cafe');
   assert.equal(await wallet(),before);
   // No network is available for the new male-only atlas, including the separate nape.
   await p.click('#avatar .model-picker [data-body=male]');
   await p.waitForSelector('#avatar-stage canvas[data-body=male]');
   await p.click('[data-avatar-slot=hair]');
   await p.click('[data-avatar-tab=shop]');
   const male=await wallet();
   for(const style of ['pomade','cloud','merlot','wolf']){
    await p.click('[data-avatar-item=hair-'+style+']');
    await p.waitForSelector('#avatar-stage [data-item=hair-'+style+']',{state:'attached'});
    await fits();
   }
   assert.equal(await wallet(),male);
   await route('challenge?journey=5');
   await p.waitForSelector('.weak-star');
   await fits();
   await p.click('#puzzle-settings summary');
   await p.click('#puzzle-music');
   assert.equal(await p.getAttribute('#profile-music','aria-pressed'),'true');
   await p.click('#play-menu .sheet-head button');
   await p.locator('.guide-tile').first().tap();
   await p.locator('.guide-tile').last().tap();
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[5]?.state.turns.length===1);
   await route('read?profile=1');await p.locator('.pass-tabs button').nth(2).click();
   await p.click('#playtest summary');
   await p.waitForFunction(()=>document.querySelector('#playtest output')?.textContent.match(/1수|1 moves?/));
   await p.click('#playtest button');
   assert.equal(await p.evaluate(()=>localStorage.getItem('teum-playtest-v1')),null);
   await route('read');await p.click('#offline summary');
   await p.waitForSelector('#pack-remove');
   await p.click('#pack-save');
   await p.waitForFunction(()=>/확인한 뒤|Check your connection/.test(document.getElementById('pack-status').textContent));
   await route('home');
   await p.reload();
   await p.waitForSelector('[data-home-avatar] canvas');
   offline=false;
   await ctx.setOffline(false);
   await route('read');await p.click('#offline summary');
   await p.click('#pack-remove');
   await p.waitForSelector('#pack-remove',{state:'hidden'});
   assert.equal(await p.evaluate(async()=>(await caches.keys()).length),0);
   assert(await p.evaluate(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[5].state.turns.length===1));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,lang);
   await ctx.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
