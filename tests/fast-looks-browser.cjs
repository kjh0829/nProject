// 185–187. Six looks differ only by dye. Keep their actual canvases and
// reconcile a lost load response without ever repeating a wallet write.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=Number(process.env.FAST_LOOKS_PORT||29210),origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({locale:'ko-KR',timezoneId:'Asia/Seoul',isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:393,height:648}});
  const errors=[];
  p.setDefaultTimeout(20000);
  p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
  const tap=q=>p.locator(q).first().tap(),load=i=>'[data-load-look="'+i+'"]';
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'looks-'+name+'.png')});};
  const waitWorn=async i=>{
   await p.waitForSelector(load(i)+'[aria-current=true]:disabled');
   await p.waitForSelector('#avatar-stage canvas');
   assert.equal(await p.evaluate(()=>runway.value.dyes.top),i);
   assert.equal(await p.locator('[data-load-look][aria-current]').count(),1);
  };
  const open=async()=>{
   await p.waitForSelector('#avatar-stage canvas');
   await tap('#rack-studio-open');await tap('.studio-tools button:nth-of-type(3)');
   await p.waitForFunction(()=>document.querySelectorAll('#collection-looks canvas').length===6);
  };
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user','코디속도');await p.fill('#pass','look-test-185');
  await tap('[value=register]');await tap('#join-accept');await tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.value&&!runway.value.welcomeLook);
  const initial=await p.evaluate(async()=>{
   const {setDyes,saveLook}=await import('./avatar-store.mjs');
   for(let i=0;i<6;i++){
    if(!(await setDyes({top:i})).ok||!(await saveLook(i,'코디 '+(i+1),{})).ok)throw Error('Unable to save look');
   }
   const {owned,collection:{looks}}=runway.value;
   return {owned,looks};
  });
  await tap('#rp-dock [href="#avatar"]');await open();await waitWorn(5);
  await p.evaluate(()=>{
   window.stamps=[...document.querySelectorAll('#collection-looks canvas')];
  });
  let count=0,mode='pause',blocked=false,resume;
  const pause=new Promise(r=>resume=r);
  await p.route('**/api/profile',r=>blocked?r.abort('internetdisconnected'):r.continue());
  await p.route('**/api/wallet',async r=>{
   if(r.request().postDataJSON().action!=='loadLook')return r.continue();
   count++;
   if(mode==='offline')return r.abort('internetdisconnected');
   if(mode==='ok')return r.continue();
   const response=await r.fetch();
   assert((await response.json()).ok);
   if(mode==='lost')return r.abort('internetdisconnected');
   await pause;await r.fulfill({response});
  });
  await tap(load(0));await p.waitForSelector(load(0)+':disabled:has-text("입는 중")');
  await p.evaluate(()=>document.querySelector('[data-load-look="0"]').click());
  await shot('waiting');resume();await waitWorn(0);
  await p.evaluate(()=>document.querySelector('[data-load-look="0"]').click());
  assert.equal(count,1);
  await shot('worn');
  for(const [width,height] of [[320,568],[360,640],[390,844],[667,315],[844,390],[393,648]]){
   await p.setViewportSize({width,height});
   const layout=await p.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const buttons=[...document.querySelectorAll('[data-load-look]')];
    const list=document.querySelector('#fitting-sheet .sheet-content').getBoundingClientRect();
    const clipped=buttons.filter(b=>{
     const r=b.getBoundingClientRect();
     return r.height<44||r.width<44||r.top<list.top-1||r.bottom>list.bottom+1||
      r.left<0||r.right>innerWidth||!b.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-4));
    });
    return [buttons.length,document.documentElement.scrollWidth>innerWidth,clipped.map(b=>b.dataset.loadLook)];
   });
   if(layout[2].length)await shot('clipped-'+width);
   assert.deepEqual(layout,[6,false,[]],width+'×'+height+' '+JSON.stringify(layout));
  }
  mode='lost';blocked=true;
  await tap(load(2)+':enabled');const retry=load(2)+':enabled:has-text("다시 확인")';
  await p.waitForSelector(retry);await shot('retry');
  await tap(retry);await p.waitForSelector(retry);
  assert.equal(count,2);
  blocked=false;await p.evaluate(()=>dispatchEvent(new Event('online')));
  await waitWorn(2);assert.equal(count,2);
  assert.match(await p.innerText('.wear-notice'),/3번 코디를 입었어요/);
  assert.equal(await p.innerText('#fitting-message'),'');
  await shot('confirmed');
  mode='offline';
  await tap(load(3)+':enabled');await p.waitForSelector('.wear-notice:has-text("착용을 확인하지 못")');
  await waitWorn(2);assert.equal(count,3);
  mode='ok';await tap(load(4)+':enabled');await waitWorn(4);
  assert.equal(count,4);
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#collection-looks canvas')].map((node,i)=>node===stamps[i])),Array(6).fill(true));
  await p.reload();await open();await waitWorn(4);
  assert.deepEqual(await p.evaluate(()=>({owned:runway.value.owned,looks:runway.value.collection.looks})),initial);
  // Overwriting one slot must repaint just that slot, even when the name is unchanged.
  assert(await p.evaluate(async()=>{
   window.stamps=[...document.querySelectorAll('#collection-looks canvas')];
   const {saveLook}=await import('./avatar-store.mjs');
   return (await saveLook(0,'코디 1',{})).ok;
  }));
  await p.waitForFunction(()=>document.querySelectorAll('#collection-looks canvas').length===6);
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#collection-looks canvas')].map((node,i)=>node===stamps[i])),[false,true,true,true,true,true]);
  assert.deepEqual(errors,[]);
  console.log('PASS six looks, six phone layouts, canvas identity, load once, recover and verify, offline failure, preserved data');
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
