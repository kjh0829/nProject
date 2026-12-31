const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29665';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29665,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[];
  const make=async()=>{
   const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
   p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   p.setDefaultTimeout(15000);return p;
  };
  const post=async(p,route,data)=>{
   const r=await p.request.post(origin+'/api/'+route,{headers:{origin},data});
   assert(r.ok(),route+' '+r.status());return r.json();
  };
  const profile=async p=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const a=await make();
  await post(a,'register',{name:'SoloTester',password:randomUUID()});
  const {owner}=await profile(a);
  const admin=(action,extra={})=>post(a,'club',{owner,action,reason:'화보 보존 모바일 시험',request:randomUUID(),...extra});
  const {name,password}=await admin('tester');
  const p=await make();
  await post(p,'login',{name,password});
  const player=await profile(p);
  assert(player.testing);
  const target=player.owner;
  await admin('unlock',{target,amount:156,rev:player.rev});
  await admin('allitems',{target,rev:(await profile(p)).rev});
  const list=async()=>(await post(p,'covers',{owner:target,action:'list'})).covers;
  const album=(region,intent)=>p.evaluate(async([region,intent])=>
   (await import('/solo-studio.mjs')).openAlbum(region,intent),[region,intent]);
  const wait=s=>p.waitForSelector('#solo-album '+s);
  const tap=s=>p.tap('#solo-album '+s);
  const close=async()=>{
   await tap('.solo-close');
   await p.waitForFunction(()=>!document.querySelector('#solo-album')&&!history.state?.runwayDialog);
  };
  const check=async(label,sizes=[[320,568],[360,600],[390,680],[393,648],[667,315]])=>{
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(180);
    const bad=await p.locator('#solo-album[open]').evaluate(panel=>{
     const problems=[];
     const {bottom}=panel.getBoundingClientRect();
     if(panel.scrollWidth>panel.clientWidth+1||panel.scrollHeight>panel.clientHeight+1||bottom>innerHeight+1)
      problems.push([panel.scrollHeight,panel.clientHeight,panel.scrollWidth,panel.clientWidth,bottom]);
     for(const el of panel.querySelectorAll('button,a,select')){
      const r=el.getBoundingClientRect();
      if(!r.width)continue;
      if(r.height<43.9||r.width<43.9||r.top<0||r.bottom>innerHeight+1||
         !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(el.className);
     }
     return problems;
    });
    if(process.env.RUNWAY_SHOTS)await p.screenshot({path:process.env.RUNWAY_SHOTS+'/keepsake-'+label+width+'.png'});
    assert.deepEqual(bad,[],label+' '+width+' '+JSON.stringify(bad));
   }
  };
  const writes=[];
  p.on('request',r=>{
   if(r.url()===origin+'/api/covers'&&r.postDataJSON().action!=='list')writes.push(r.postDataJSON().action);
  });
  await p.goto(origin+'/?lang=ko#home');
  await p.waitForFunction(()=>window.runway?.summary?.level>0);
  await p.evaluate(async()=>{
   const store=await import('/avatar-store.mjs');
   const {order}=await import('/campaign.mjs');
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(order[155]);
   while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
   if(!(await store.claimAvatarGame({kind:'journey',state})).ok)throw Error('final');
   const reward=await store.claimWardrobeRewards(['evergreen-top','evergreen-skirt','evergreen-shoe']);
   if(!reward.ok)throw Error('outfit '+reward.reason);
   if(!(await store.setDyes({top:4,bottom:8})).ok||!(await store.saveLook(0,'봄 코디',{})).ok)throw Error('look');
  });
  const region='lemon-fair';
  const prior=await profile(p);
  assert.equal(Object.keys(prior.records).length,156);
  await album(region);
  await tap('.solo-primary:enabled');
  await wait('.solo-restyle');
  const [original]=await list();
  assert.equal(original.look.dyes.top,4);
  await tap('.solo-buttons button:first-child');
  await wait('.solo-weekly');
  assert.equal(await p.locator('[data-award=tour]').count(),1);
  assert.equal(await p.locator('[data-award=closet]').count(),0);
  assert.equal(await p.locator('[data-award=perfect]').count(),0);
  await check('album');
  await tap('.solo-weekly');
  await wait('.solo-wardrobe');
  const select=(cls,value)=>p.selectOption('#solo-album .'+cls,value);
  await select('solo-category','sets');
  await select('solo-wardrobe','0/set:evergreen');
  await tap('.solo-swatch:nth-child(5)');
  await wait('.solo-primary:enabled');
  await check('restyle');
  await tap('.solo-tools .solo-buttons:first-child button:first-child');
  await wait('canvas');
  assert(await p.locator('#solo-album .solo-primary').isDisabled());
  await check('original',[[393,648]]);
  await tap('.solo-tools .solo-buttons:first-child button:nth-child(2)');
  await tap('.solo-primary:enabled');
  await p.tap('.action-confirm [value=cancel]');
  await p.waitForSelector('.action-confirm',{state:'detached'});
  assert.deepEqual(await list(),[original]);
  assert.deepEqual(writes,['save']);
  await tap('.solo-tools .solo-buttons:last-child button:first-child');
  await wait('.solo-restyle');await close();
  assert.deepEqual(await list(),[original]);
  // One-star unlock fixtures cannot cover the perfect tour. Present
  // synthetic records in memory for one read-only album render, then
  // restore the real test member without sending them to the service.
  await p.evaluate(async()=>{
   const {setsFor}=await import('/wardrobe-core.mjs');
   const {openAlbum}=await import('/solo-studio.mjs');
   const {value,records}=runway;
   try{
    const extra=setsFor({body:'male'}).flatMap(s=>Object.values(s.patch));
    runway.value={...value,owned:[...new Set([...value.owned,...extra])]};
    runway.records=Object.fromEntries(Object.entries(records).map(([id,r])=>[id,{...r,stars:3}]));
    await openAlbum();
   }finally{runway.value=value;runway.records=records;}
  });
  assert.equal(await p.locator('#solo-album [data-award]').count(),3);
  await check('perfect',[[320,568],[393,648],[667,315]]);
  await close();
  assert.deepEqual(await list(),[original]);
  await p.waitForLoadState('networkidle');
  await p.goto(origin+'/?lang=en#home');
  await p.waitForFunction(()=>window.runway?.summary?.level>0);
  await album(undefined,'restyle');
  await select('solo-category','sets');
  await select('solo-wardrobe','2/set:rose-silk');
  await tap('.solo-swatch:nth-child(4)');
  await wait('.solo-primary:enabled');
  await check('men',[[320,568],[393,648],[667,315]]);
  await tap('.solo-primary:enabled');
  await p.tap('.action-confirm [value=ok]');
  await wait('.solo-restyle');
  const [saved]=await list();
  assert(saved.at>original.at);
  assert.equal(saved.region,region);assert.equal(saved.pose,original.pose);
  assert.equal(saved.look.body,'male');
  assert.equal(saved.look.equipped.top,'m-rose-silk-top');
  assert.equal(saved.look.dyes.top,8);
  await close();
  const current=await profile(p);
  assert.deepEqual(current.value,prior.value);
  assert.deepEqual(current.records,prior.records);
  assert.deepEqual(writes,['save','save']);
  assert.deepEqual(errors,[]);
  console.log('PASS endgame keepsakes, private weekly cover, original compare, cancellation, confirmed replacement, saved look and dye isolation');
 }finally{await browser?.close();app.closeAllConnections();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
