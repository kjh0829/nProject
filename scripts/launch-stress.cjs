const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {mkdtempSync,rmSync}=require('node:fs');
 const dir=mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'launch-demo-'));
 const path=dir+'/game.sqlite';
 const server=createApp({path,origin:'http://127.0.0.1',env:{}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch();
 try{
  const url='http://127.0.0.1:'+server.address().port+'/';
  const p=await browser.newPage({viewport:{width:320,height:730},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const c=await p.context().newCDPSession(p);
  await c.send('Emulation.setCPUThrottlingRate',{rate:3});
  for(const lang of ['ko','en']){
   await p.goto(url+'about/?lang='+lang);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.locator('.play:visible').click();
   await p.waitForSelector('body[data-view=home]');
   assert.equal(await p.evaluate(()=>document.documentElement.lang),lang);
  }
  await p.waitForSelector('#backup-open[data-state=saved]',{state:'attached'});
  const wallet=await p.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
  const memory=[];console.log('Rounds, live JS KiB after GC, canvases');
  for(let i=0;i<=40;i++){
   for(const [hash,selector] of [['avatar','#avatar-stage canvas'],['read','body[data-view=read]'],['home','body[data-view=home]']]){
    await p.evaluate(h=>location.hash=h,hash); await p.waitForSelector(selector);
   }
   if(i%10===0){
    await c.send('HeapProfiler.collectGarbage');
    memory.push([i,Math.round((await c.send('Runtime.getHeapUsage')).usedSize/1024),await p.locator('canvas').count()]);
    console.log(memory.at(-1));
   }
  }
  assert(memory.at(-1)[2]<=memory[0][2]+1);
  assert.deepEqual(errors,[]);
  assert.equal(wallet,await p.evaluate(()=>localStorage.getItem('teum-avatar-v1')));
  console.log('PASS');
 }finally{await browser.close();server.close(()=>rmSync(dir,{recursive:true,force:true}));}
})().catch(e=>{console.error(e);process.exitCode=1;});
