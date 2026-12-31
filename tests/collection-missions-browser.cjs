// One private player, one model, no operator grants or production data.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:28623';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'preview',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(28623,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const created=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'테마수집',password:randomUUID()}});
  assert(created.ok());
  await p.goto(origin+'/?lang=ko#home');
  await p.waitForFunction(()=>window.runway?.value.routine);
  await p.evaluate(async()=>{
   const api=await import('/avatar-store.mjs');
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   async function save(name,arg){
    const result=await api[name](arg);
    if(!result.ok)throw Error(name+' '+result.reason);
   }
   await save('saveFirstLook',{body:'male',hair:'hair-part',skin:'peach',face:'smile',set:'berry'});
   for(let id=1;id<=5;id++){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    await save('claimAvatarGame',{kind:'journey',state});
   }
   await save('claimWardrobeRewards',['citrus-lane-shoe','m-citrus-lane-skirt','m-citrus-lane-top']);
   for(const id of ['m-top','m-bottom','m-shoes','hat','acc'])await save('purchaseAvatar',id+'-blossom');
  });
  const snapshot=()=>p.evaluate(()=>[runway.value.body,runway.value.owned,runway.value.equipped,runway.value.spent]);
  // Hydrate journey records from the server after skipping the local puzzle UI.
  await p.reload();await p.waitForFunction(()=>window.runway?.records?.[5]);
  const original=await snapshot();
  const row='[data-mission="set:blossom"]';
  const fits=async selector=>{
   const bad=await p.locator(selector).evaluateAll(controls=>controls.filter(el=>{
    const r=el.getBoundingClientRect();
    return r.width<43.9||r.height<43.9||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
     el.scrollWidth>el.clientWidth+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(el=>[el.innerText,el.getBoundingClientRect().toJSON()]));
   assert.deepEqual(bad,[],selector);
  };
  for(const [width,height,lang] of [[320,568,'ko'],[393,680,'ko'],[667,315,'ko'],[320,568,'en'],[667,315,'en']]){
   const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,[name,lang,width].join('-')+'.png'),scale:'css'})};
   await p.setViewportSize({width,height});
   const url=origin+'/?lang='+lang;
   await p.goto(url+'#hub?tab=rewards&view=set');
   await p.waitForSelector(row+' .collection-next');
   assert.match(await p.innerText(row),/5 \/ 6/);
   assert.equal(await p.getAttribute(row+' a','href'),'#avatar?item=hair-cloud&theme=blossom');
   await fits('.collection-next:visible');
   await shot('missions');
   await p.tap(row+' .collection-next');
   await p.waitForSelector('#avatar-stage [data-item="hair-cloud"]',{state:'attached'});
   assert.equal(await p.inputValue('#edition-picker'),'blossom');
   await p.waitForSelector('#avatar-item-detail');
   await shot('hair');
   await p.goto(url+'#avatar?book=citrus-lane');
   await p.waitForSelector('#lookbook .album-info');
   assert.match(await p.innerText('#lookbook .album-info .album-ratio'),/2\/3/);
   assert.match(await p.innerText('#lookbook .album-route'),lang==='ko'?/리본 5개/:/5 ribbons/);
   await fits('#lookbook .album-choice button');
   assert(await p.locator('#lookbook .album-body').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
   await shot('pair');
   await p.tap('#lookbook .album-box');
   await p.waitForSelector('#theme-box[open]');
   await p.waitForFunction(()=>[...document.querySelectorAll('.bx-item')].every(b=>b.querySelector('canvas')));
   assert.equal(await p.getAttribute('#theme-box [aria-pressed=true][data-box-item]','data-box-item'),'m-citrus-lane-shoe');
   await fits('#theme-box .bx-open');
   assert(await p.locator('#theme-box .bx-rule').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.bx-actions').getBoundingClientRect().top+1));
   await shot('opposite');
   await p.tap('#theme-box .bx-close');await p.tap('#lookbook .album-close');
   assert.deepEqual(await snapshot(),original);
  }
  await p.evaluate(async()=>{const api=await import('/avatar-store.mjs');if(!(await api.purchaseAvatar('hair-cloud')).ok)throw Error('purchase')});
  await p.goto(origin+'/?lang=ko#hub?tab=rewards&view=set');
  await p.waitForSelector(row+' [data-claim]');
  assert.match(await p.innerText(row),/6 \/ 6/);
  assert.equal((await snapshot())[0],'male');
  assert.deepEqual(errors,[]);
  console.log('PASS KO/EN collection 5/6 → male hair → 6/6, mixed prize cuts, preview-only box focus');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
