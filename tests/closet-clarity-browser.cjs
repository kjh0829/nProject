// Navigation only. No real account, saved look, cover or payment.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29558,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'preview',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const created=await page.request.post(origin+'/api/register',{headers:{origin},data:{name:'코디정리',password:randomUUID()}});
  assert(created.ok());
  const wallet=()=>page.evaluate(()=>runway.value);
  const tap=sel=>page.locator(sel).first().tap();
  const fits=async sel=>{
   const bad=await page.locator(sel).evaluateAll(nodes=>nodes.filter(n=>{
    const r=n.getBoundingClientRect();
    return r.width<43||r.height<43||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||
     n.scrollWidth>n.clientWidth+1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(n=>[n.outerHTML.slice(0,100),n.getBoundingClientRect().toJSON()]));
   assert.deepEqual(bad,[],sel);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  for(const [width,height,lang] of [[393,648,'ko'],[320,568,'ko'],[667,315,'ko'],[320,568,'en']]){
   const shot=async name=>{
    if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,['closet',lang,width,name].join('-')+'.png'),scale:'css'});
   };
   await page.setViewportSize({width,height});
   await page.goto(origin+'/?lang='+lang+'#avatar');
   await page.waitForSelector('#runway-day:enabled');
   await page.waitForSelector('#avatar-stage canvas');
   const start=await wallet();
   await fits('#runway-day,#rack-studio-open,#avatar-preview-label,#mix-dye');
   await shot('wardrobe');
   await tap('#runway-day');
   await page.waitForSelector('#dress-code[open] #claim-stamp');
   assert.match(await page.innerText('#dress-code'),lang==='ko'?/오전 9시/:/9 AM KST/);
   await shot('daily');
   await page.evaluate(()=>history.back());
   await page.waitForSelector('#dress-code',{state:'hidden'});
   await tap('#rack-studio-open');
   await shot('studio');
   await fits('#rack-studio .studio-tools > :is(button,a):not([hidden])');
   const notes=await page.textContent('#rack-studio .rack-content > details');
   assert.match(notes,lang==='ko'?/광장/:/Plaza/);
   assert.doesNotMatch(notes,/브라우저에서만|this browser/);
   await tap('#rack-album');
   await page.waitForSelector('#solo-album[open] .solo-looks');
   assert.equal(await page.innerText('#solo-album .solo-private'),lang==='ko'?'나만 보기':'Private');
   await shot('album');
   await tap('.solo-close');
   await page.waitForSelector('#rack-studio[open] #rack-daily:enabled');
   await tap('#rack-daily');
   await page.waitForSelector('#dress-code[open] #claim-stamp');
   await tap('#dress-code .mix-head button');
   await tap('.studio-tools button:nth-of-type(3)');
   await page.waitForSelector('#fitting-sheet[open]');
   assert.equal(await page.innerText('#fitting-title'),lang==='ko'?'코디 저장·입기':'Saved looks');
   await tap('#fitting-sheet [data-dismiss]');
   await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
   await tap('#rack-studio-open');
   await tap('.studio-tools button:nth-of-type(4)');
   await page.waitForSelector('#duo-toggle',{state:'attached'});
   assert.equal(await page.innerText('#fitting-title'),lang==='ko'?'사진 내보내기':'Export photo');
   await tap('#fitting-sheet [data-dismiss]');
   await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
   await tap('[data-avatar-tab=shop]');
   await page.waitForSelector('#sale-link');
   await fits('#sale-link,#avatar-preview-label,#mix-dye');
   await shot('shop');
   await tap('#sale-link');
   await page.waitForSelector('#avatar-items .on-sale');
   assert.equal(await page.inputValue('#edition-picker'),await page.evaluate(()=>runway.pricing.themeId));
   await shot('sale');
   await tap('#sale-link');
   assert.equal(await page.inputValue('#edition-picker'),'');
   await tap('#lookbook-open');
   await tap('#lookbook .album-stats summary');
   await page.waitForSelector('.collection-rewards-link');
   assert.match(await page.innerText('.collection-rewards-link'),/5.*6/);
   await fits('.collection-rewards-link');
   await shot('collection');
   await tap('.collection-rewards-link');
   await page.waitForFunction(()=>location.hash==='#hub?tab=rewards&view=set');
   await page.waitForSelector('#lookbook',{state:'hidden'});
   assert.deepEqual(await wallet(),start);
   console.log('PASS',width,height,lang,'closet, daily, saved looks, export, private album, sale and collection link');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
