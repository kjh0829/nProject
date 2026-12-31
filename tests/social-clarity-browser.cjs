// Exercise the grouped destinations using two private accounts, one with a pending request.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29649';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 await new Promise(resolve=>app.listen(29649,'127.0.0.1',resolve));
 let browser;
 try{
  browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const errors=[];
  const signup=async name=>{
   const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
   p.setDefaultTimeout(8000);
   p.on('pageerror',error=>errors.push(error.message));
   const result=await p.request.post(origin+'/api/register',{headers:{origin},data:{name,password:'private-test-218'}});
   assert(result.ok());
   const {owner,currentStyle}=await (await p.request.get(origin+'/api/club')).json();
   return {p,owner,currentStyle};
  };
  const friend=await signup('Model101'),{p,owner,currentStyle}=await signup('Model102');
  const publish=style=>p.request.post(origin+'/api/publish',{headers:{origin},data:{owner,style}});
  assert((await publish(currentStyle)).ok());
  const request=await friend.p.request.post(origin+'/api/connect',{headers:{origin},data:{owner:friend.owner,kind:'friend',other:owner,on:true,intent:'request'}});
  assert(request.ok());
  assert((await publish(null)).ok());
  const active=key=>'.plaza-tabs a[href$="view='+key+'"][aria-current]';
  const period=key=>'.runway-period a[href$="view='+key+'"]';
  const layouts=async(name,buttons,lang)=>{
   for(const [width,height] of [[320,568],[393,648],[667,315]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(180);
    const failures=await p.evaluate(selector=>{
     const bad=[];
     const doc=document.documentElement;
     if(doc.scrollWidth>innerWidth+1)bad.push('page width');
     if(doc.scrollHeight>innerHeight+1)bad.push('page height +'+(doc.scrollHeight-innerHeight));
     for(const b of document.querySelectorAll(selector)){
      const r=b.getBoundingClientRect();
      if(r.y<0||r.x<0||r.width<43.9||r.height<43.9||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
        b.scrollWidth>b.clientWidth+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push((b.id||b.innerText)+' '+[r.x,r.y,r.width,r.height].map(Math.round));
     }
     return bad;
    },buttons);
    const key=[name,lang,width].join('-');
    if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,key+'.png')});
    if(failures.length)errors.push({key,failures});
   }
   await p.setViewportSize({width:393,height:648});
  };
  for(const lang of ['ko','en']){
   await p.goto(origin+'/?lang='+lang+'#hub?tab=social');
   await p.waitForSelector(period('week')+'[aria-current]');
   await p.waitForSelector('.contest-draft canvas[data-avatar-render-state="ready"]',{state:'attached'});
   assert.equal(await p.locator('.plaza-tabs a').count(),3);
   assert.equal(await p.locator('.plaza-tabs [data-incoming]').getAttribute('data-incoming'),'1');
   await p.waitForSelector(active('week'));
   const controls='.plaza-tabs a,.show-head a,.show-head button,.my-style button';
   await layouts('week',controls,lang);
   await p.tap(period('season'));
   await p.waitForSelector(period('season')+'[aria-current]');
   await p.waitForSelector(active('week'));
   await layouts('season',controls,lang);
   await p.goBack();
   await p.waitForSelector(period('week')+'[aria-current]');
   assert.equal(await p.locator('.showcase:visible').count(),1);
   await p.tap('.plaza-tabs [href$=looks]');
   await p.waitForSelector(active('looks'));
   const filter=p.locator('.show-head select');
   assert.deepEqual(await filter.evaluate(el=>[...el.options].map(o=>o.value)),['all','friends','received','sent']);
   assert.equal(await filter.inputValue(),'all');
   await p.tap('#hub .showcase>button');
   await p.waitForSelector('.request-tile .private-look');
   assert.equal(await filter.inputValue(),'received');
   await layouts('incoming',controls+',.show-head select,.request-tile button',lang);
   await p.evaluate(()=>location.hash='hub?tab=social&view=friends');
   await p.waitForSelector('#hub .showcase>button');
   assert.equal(await filter.inputValue(),'friends');
   await p.waitForSelector(active('looks'));
   await p.tap('.plaza-tabs [href$=ranks]');
   await p.waitForSelector('.rank-panel');
   await p.waitForSelector(active('ranks'));
   await p.tap('#rp-dock a:last-child');
   await p.waitForSelector('#pass-name');
   assert.equal(await p.locator('#rp-profile .rp-tools>*').count(),6);
   assert.equal(await p.locator('#rp-profile [data-panel]').count(),1);
   assert.equal(await p.locator('#rp-profile [data-backup]').count(),1);
   assert.deepEqual(await p.locator('#rp-profile a').evaluateAll(links=>links.map(a=>a.hash)),
    ['#hub?tab=history','#hub?tab=account','#read','#read?help=1']);
   assert.match(await p.locator('#pass-counts').textContent(),lang==='ko'?/지역 별/:/Stage stars/);
   assert.match(await p.locator('.pass-level span').textContent(),lang==='ko'?/레벨 XP/:/Level XP/);
   await layouts('records','#rp-profile button,#rp-profile a,#pass-name,#pass-title,#rp-dock a',lang);
   await p.tap('#rp-profile [data-panel]');await p.waitForSelector('.pass-goal');
   await p.tap('.pass-tabs button:nth-child(2)');await p.waitForSelector('.pass-locked');
   await p.tap('.pass-tabs button:nth-child(3)');await p.waitForSelector('.pass-stat');
   await p.tap('.profile-head>button');
   // The dialog returns focus before its same-URL history entry is popped.
   // Wait for both before starting the next language's navigation.
   await p.waitForFunction(()=>!history.state?.runwayDialog&&!document.querySelector('dialog[open]'));
   await p.waitForSelector('#rp-profile [data-panel]:focus');
   assert.equal(new URL(p.url()).hash,'#read?profile=1');
   assert.equal((await (await p.request.get(origin+'/api/club')).json()).style,null);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS KO/EN grouped plaza, private request, legacy routes and profile records');
 }finally{
  await browser?.close();
  app.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
