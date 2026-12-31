// Small member screens. Fixtures and votes live only in this process.
const assert=require('node:assert/strict');
const {chromium,webkit,request}=require('playwright');
const {join}=require('node:path');
const origin='http://127.0.0.1:37949';
const names=['햇살이비치는런웨이코디왕','하늘을걷는런웨이패션스타','여름바닷가의푸른옷장친구','밀크티라떼와함께하는산책','초코케이크','패션의정석','별빛아이돌'];

async function entries(){
 for(const [index,nick] of names.entries()){
  const c=await request.newContext({baseURL:origin,extraHTTPHeaders:{origin}});
  try{
   const post=async(path,data)=>assert.ok((await c.post('/api/'+path,{data})).ok(),path+' '+nick);
   await post('register',{name:'코디회원'+index,password:'test-phone-2026'});
   const {owner,currentStyle,week}=await (await c.get('/api/club')).json();
   await post('club',{owner,action:'nick',nick});
   await post('publish',{owner,style:currentStyle});
   await post('club',{owner,action:'entry',week});
  }finally{await c.dispose();}
 }
}

// Read all original sizes before changing any of them to avoid compounding inherited sizes.
function enlargeText(){
 const labels=[...document.body.querySelectorAll('*')].filter(e=>e.offsetWidth&&e.offsetHeight&&
  [...e.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()));
 const sizes=labels.map(e=>parseFloat(getComputedStyle(e).fontSize));
 labels.forEach((e,i)=>e.style.setProperty('font-size',sizes[i]*1.3+'px','important'));
}

function layout({controls,labels}){
 const errors=[],doc=document.documentElement;
 const box=e=>e.getBoundingClientRect();
 const dock=box(document.querySelector('#rp-dock'));
 if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)errors.push('page '+doc.scrollWidth+'×'+doc.scrollHeight);
 for(const el of document.querySelectorAll(controls)){
  const r=box(el),label=el.innerText||el.getAttribute('aria-label');
  if(r.width<43.9||r.height<43.9)errors.push('small '+label);
  if(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||
   (r.bottom>dock.top&&r.right>dock.left&&r.left<dock.right&&r.top<dock.bottom))errors.push('obscured '+label);
  if(!el.matches(':disabled')&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push('covered '+label);
 }
 for(const el of document.querySelectorAll(labels)){
  if(!el.clientWidth||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)errors.push('clipped '+el.innerText);
 }
 return errors;
}

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(37949,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568},locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // The first member has the extra operator button. Defer the first outfit to the reward hub.
  assert.ok((await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'모바일검수',password:'test-phone-2026'}})).ok());
  await p.goto(origin);
  await p.tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.value.welcomeLook===false);
  const nick='별빛런웨이의주인공다람쥐',owner=await p.evaluate(()=>runway.owner);
  assert.ok((await p.request.post(origin+'/api/club',{headers:{origin},data:{owner,action:'nick',nick}})).ok());
  let visit=0;
  const open=async(hash,ready,large=false)=>{
   // Force a new document so the previous view's enlarged dock is not enlarged again.
   await p.goto(origin+'/?lang=ko&visit='+(++visit)+'#'+hash);
   await p.waitForSelector(ready);
   await p.waitForFunction(()=>window.runway?.summary?.level>0);
   if(large)await p.evaluate(enlargeText);
  };
  const check=async(name,controls,labels)=>{
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});
   assert.deepEqual(await p.evaluate(layout,{controls,labels}),[],name);
  };
  await open('read?profile=1','#pass-avatar canvas',true);
  const tools='#rp-profile a,#rp-profile button';
  assert.equal(await p.locator('#pass-name strong').textContent(),nick);
  assert.equal(await p.locator(tools).count(),9);
  await check('profile-large',tools+',#pass-name',tools);
  assert(await p.locator('#rp-profile [data-backup]').evaluate(e=>{
   const label=[...e.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
   const range=document.createRange();range.selectNodeContents(label);
   const tops=[...range.getClientRects()].filter(r=>r.width).map(r=>r.top);
   return tops.length>0&&Math.max(...tops)-Math.min(...tops)<parseFloat(getComputedStyle(e).lineHeight)/2;
  }),'data management fits on one line');
  await open('hub?tab=rewards','.reward-grid+.actions',true);
  assert.equal(await p.locator('.reward-grid a').count(),6);
  assert.equal(await p.locator('.reward-grid+.actions a').count(),2);
  await check('rewards-large','.reward-top button,.reward-grid a,.reward-grid+.actions a','.reward-grid b,.reward-grid small,.reward-grid+.actions a');

  // Exercise a full first page of maximum-length Korean nicknames plus the viewer's name.
  // The prize and the model underneath go to different destinations. A corner
  // inside the card must select the garment, not open the general wardrobe.
  await open('home','#home-prize strong');
  const prize=p.locator('#home-prize'),sku=await prize.getAttribute('data-sample');
  const card=await prize.boundingBox();
  await p.touchscreen.tap(Math.round(card.x+3),Math.round(card.y+card.height-3));
  await p.waitForFunction(sku=>location.hash.includes('item='+sku),sku);
  await p.waitForSelector('#avatar-stage canvas');
  await open('journey','.journey-node');
  await p.waitForSelector('#journey-map .map-player canvas');
  const summary=p.locator('.region-gift summary'),locate=p.locator('#journey-current');
  for(const expanded of [false,true]){
   const prize=await summary.boundingBox(),current=await locate.boundingBox();
   assert.ok(current.x-prize.x-prize.width>=7.9,'map actions separated');
   assert.equal(await summary.evaluate(e=>e.parentElement.open),expanded);
   await p.touchscreen.tap(Math.round(prize.x+prize.width-5),Math.round(prize.y+prize.height/2));
   await p.waitForFunction(open=>document.querySelector('.region-gift').open!==open,expanded);
  }
  for(const [width,height] of [[667,315],[844,390]]){
   await p.setViewportSize({width,height});
   for(const group of ['week','season','set']){
    const hash='hub?tab=rewards&view='+group;
    await open(hash,'.mission-pager button:enabled');
    await check('mission-'+group+'-'+width,'.mission-tools button,.mission-panel .row:not([hidden]) a,.reward-top button,header .logo','.mission-heading h2');
    const next=p.locator('.mission-pager button:last-child');
    const r=await next.boundingBox();
    await p.touchscreen.tap(Math.round(r.x+r.width/2),Math.round(r.y+r.height/2));
    await p.waitForFunction(()=>document.querySelector('.mission-pager span')?.textContent.startsWith('2 /'));
    assert.equal(new URL(p.url()).hash,'#'+hash);
    if(group==='week'){
     const third=p.locator('.mission-rows>.row').nth(2);
     assert(await third.isVisible());
     await p.setViewportSize({width:390,height:844});
     await p.waitForSelector('.mission-pager[hidden]',{state:'attached'});
     assert(await third.isVisible());
     await p.setViewportSize({width,height});
     await p.waitForSelector('.mission-pager button:first-child:enabled');
     assert(await third.isVisible());
    }
   }
  }
  await p.setViewportSize({width:320,height:568});
  await entries();
  await open('hub?tab=social','.showcase .rp-pager');
  const cards=p.locator('.gallery .tile');
  assert.equal(await cards.count(),4);
  await p.waitForFunction(()=>document.querySelectorAll('.gallery .tile .art canvas').length===4);
  const weeklyControls='.my-style button,.show-head button,.gallery [role=button],.gallery button,.showcase .rp-pager button';
  const weeklyLabels='.my-style b,.gallery .tile b,.gallery button,.gallery .rank-tag';
  await check('weekly-small',weeklyControls,weeklyLabels);
  assert.equal(await p.locator('.my-style b').innerText(),nick);
  assert.deepEqual(await cards.locator('b').allTextContents(),names.slice(0,4));
  assert.deepEqual(await cards.locator('.rank-tag').allTextContents(),['1위','2위','3위','4위']);
  const first=cards.first(),art=first.locator('.art');
  const image=await art.boundingBox(),vote=await first.locator('button').boundingBox();
  assert(vote.x-image.x-image.width>=7.9);
  await art.tap();
  const forward=p.locator('.look-nav [aria-label="다음 코디"]');
  await forward.tap();
  await p.waitForFunction(()=>document.querySelector('.look-nav b')?.textContent==='2 / 7');
  assert(await forward.evaluate(el=>el===document.activeElement),'keep focus on next');
  await p.keyboard.press('Enter');
  await p.waitForFunction(()=>document.querySelector('.look-nav b')?.textContent==='3 / 7');
  await p.tap('#cancel');
  await p.waitForFunction(()=>document.activeElement===document.querySelector('.gallery .art'));
  await p.tap('.my-style button');
  await p.tap('#hub footer .solid');
  await p.waitForSelector('.my-style button+button');
  await check('weekly-published',weeklyControls,weeklyLabels);
  await p.getByText('대표 코디 출품',{exact:true}).tap();
  await p.getByText('이 코디로 출품',{exact:true}).tap();
  await p.getByText('출품 취소',{exact:true}).waitFor();
  await check('weekly-entered',weeklyControls,weeklyLabels);
  assert(await p.locator('.contest-info output').innerText());
  assert(!await p.locator('#rp-notice').isVisible());
  await p.tap('.showcase [aria-label="다음 페이지"]');
  await p.getByText(names[4],{exact:true}).waitFor();
  await cards.first().locator('button').tap();
  await p.waitForSelector('.gallery button[aria-pressed=true]');
  assert((await p.locator('.gallery button[aria-pressed=true]').getAttribute('aria-label')).includes(names[4]));

  await p.setViewportSize({width:667,height:315});
  await open('hub?tab=social&view=ranks','#hub section button');
  await p.getByText('이 기기에서 순위 참가',{exact:true}).waitFor();
  await check('ranks-landscape','#hub article nav a,#hub section button','#hub section button');
  assert.deepEqual(errors,[]);
  console.log('PASS large profile and rewards, touch targets, rotation, gallery focus and voting, landscape ranks');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
