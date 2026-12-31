const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29408';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off',MEMBER_MODE:'preview'}});
 let b;
 try{
  await new Promise((go,fail)=>app.once('error',fail).listen(29408,'127.0.0.1',go));
  b=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  p.setDefaultTimeout(14000);
  const errors=[],scores=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(new URL(r.url()).pathname==='/api/score')scores.push(1);});
  const shot=async key=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'weekly-'+key+'.png')});};
  const go=async hash=>p.evaluate(h=>location.hash=h,hash);
  const api=async key=>(await p.request.get(origin+'/api/'+key)).json();
  const reg=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'주간개인목표',password:'solo-member-207'}});
  assert(reg.ok());
  await p.goto(origin+'/?lang=ko#play');
  await p.waitForSelector('#play .style-link');
  await shot('menu');await p.tap('#play .style-link');
  await p.waitForSelector('.style-postcard');
  for(const [width,height] of [[320,568],[393,648],[667,315],[844,390]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(240);
   await shot('goals'+width);
   const fit=await p.evaluate(()=>{
    const q=document.querySelector('#style-goals .style-feed');
    return [document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight,q.scrollWidth-q.clientWidth,
      ...[...document.querySelectorAll('#style-goals :is(button,a)')].map(a=>44-a.getBoundingClientRect().height)];
   });
   assert.ok(fit.every(n=>n<=1),width+' '+fit);
  }
  await p.setViewportSize({width:393,height:648});
  await p.tap('.style-tabs button');
  await p.waitForSelector('#solo-album .solo-close');await p.tap('#solo-album .solo-close');
  await p.waitForFunction(()=>!document.querySelector('#solo-album[open]')&&!history.state?.runwayDialog);
  await p.tap('.style-tabs a:nth-child(2)');await p.waitForSelector('.goal-next');await shot('region');
  assert.equal(await p.locator('.style-item.locked').count(),0);
  assert.match(await p.innerText('.goal-unlock'),/101/);
  await p.tap('.goal-next');await p.waitForSelector('#journey-current');
  await go('#hub?tab=rewards&view=season');await p.tap('.weekly-style-link');
  await p.waitForSelector('.style-postcard');
  await p.tap('#play .rp-heading [href="#play"]');
  await p.tap('#play [data-fair=daily]');
  for(let i=0;i<10;i++){
   await p.tap('#star-body .gold-btn');
   const pair=await p.locator('.festival-board .suggest').evaluateAll(els=>els.map(e=>e.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   for(const j of pair)await p.tap('.festival-board [data-puzzle-index="'+j+'"]');
  }
  await p.waitForSelector('.fair-finished .gold-btn');await shot('token');
  assert.match(await p.innerText('#star-status'),/별 토큰 \+1/);
  assert.deepEqual(scores,[]);
  assert.equal((await api('club')).stars,1);
  assert.equal((await api('community?section=ranks&period=day')).count,0);
  await p.tap('.fair-finished .gold-btn');
  await p.waitForFunction(()=>document.querySelector('#rp-stars')?.textContent==='1');
  assert.deepEqual(errors,[]);
  console.log('PASS solo tabs, six region goals, unranked daily token and 320/393/667/844 mobile');
 }finally{await b?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
