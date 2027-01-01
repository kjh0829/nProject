// Touch the actual offer, compare it with the original price, cancel once,
// then buy. The disposable member owns no production equipment or records.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29882';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{MEMBER_MODE:'fixture',ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29882,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:390,height:680},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(14000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const post=async(k,data)=>{
   const r=await p.request.post(origin+'/api/'+k,{headers:{origin},data});
   assert(r.ok(),k+' '+r.status());
   return r.json();
  };
  await post('register',{name:'한벌할인',password:randomUUID()});
  const profile=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const top='night-sky-top',info='#avatar-item-detail button[aria-haspopup]',action='#avatar-item-action';
  let visit=0;
  const open=async(lang='ko')=>{
   // Closing a guarded dialog asynchronously unwinds a same-URL entry.
   // Wait for that navigation before requesting the next server snapshot.
   await p.waitForFunction(()=>!history.state?.runwayDialog&&!document.querySelector('dialog[open]'));
   await p.goto(origin+'/?lang='+lang+'&visit='+(++visit)+'#avatar?item='+top);
   await p.waitForSelector('#avatar-stage canvas');
   await p.waitForSelector(info);
  };
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')})};
  const points=async amount=>{
   const {owner,rev}=await profile();
   await post('club',{owner,rev,action:'points',amount,target:owner,reason:'한 벌 구매 시험',request:randomUUID()});
  };
  await p.goto(origin+'/?lang=ko#home');
  await p.waitForFunction(()=>window.runway?.value.routine);
  await p.evaluate(async()=>{
   const store=await import('/avatar-store.mjs');
   const result=await store.saveFirstLook({body:'female',hair:'hair-peach',skin:'peach',face:'smile',set:'dusk'});
   if(!result.ok)throw Error('first look '+result.reason);
  });
  const {value}=await profile();
  await points(315-value.welcome-value.earned+value.spent);
  for(const [width,height,lang] of [[320,568,'ko'],[360,640,'ko'],[430,812,'ko'],[320,568,'en'],[667,315,'ko'],[390,680,'ko']]){
   await p.setViewportSize({width,height});
   await open(lang);
   await p.tap(info);
   await p.waitForSelector('#rack-detail .wish-sale');
   const text=await p.innerText('#rack-detail .wish-sale');
   assert(text.includes('500 → 400 P')&&text.includes('85 P')&&text.includes(lang==='ko'?'2~3판':'2–3 rounds'),text);
   await shot('wish-'+width+lang);
   const fits=await p.evaluate(()=>{
    const wish=document.querySelector('#avatar-wish'),summary=document.querySelector('#rack-detail .rack-content');
    const r=wish.getBoundingClientRect(),center=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return summary.scrollWidth<=summary.clientWidth+1&&summary.scrollHeight<=summary.clientHeight+1&&document.documentElement.scrollWidth<=innerWidth&&r.height>=44&&
      wish.contains(center)&&r.bottom<=innerHeight;
   });
   assert(fits,width+' '+lang);
   if(width!==390)await p.tap('#rack-detail .sheet-head button');
  }
  await p.tap('#avatar-wish');
  await p.waitForFunction(id=>runway.pricing.wishSale.id===id,top);
  assert.equal((await profile()).pricing.wishSale.used,false);
  await shot('wish-selected');
  await p.tap('#rack-detail .sheet-head button');
  await points(85);
  await open();
  await p.tap(action);
  await p.waitForSelector('#wear-checkout .wish-sale-applied');
  assert.match(await p.innerText('#wear-confirm'),/400 P/);
  await shot('wish-payment');
  await p.tap('#wear-checkout button[value=cancel]');
  const before=await profile();
  assert(!before.pricing.wishSale.used&&!before.value.owned.includes(top));
  // Identical amount, but an offer starting after confirmation changes which
  // entitlement is consumed. Check the live quote before a second purchase.
  await p.tap(action);
  await p.waitForSelector('#wear-checkout .wish-sale-applied');
  const operator={owner:before.owner,sku:top,reason:'동일 가격 전환'};
  await post('club',{...operator,action:'offer',request:randomUUID(),days:1,enabled:true,amount:400});
  await p.tap('#wear-confirm');
  await p.waitForFunction(()=>runway.pricing.wishSale.id===null);
  assert.deepEqual((await profile()).value,before.value);
  await post('club',{...operator,request:randomUUID(),action:'endoffer'});
  await open();
  await p.tap(action);
  await p.tap('#wear-confirm');
  await p.waitForFunction(id=>runway.value.equipped.top===id,top);
  const after=await profile();
  assert.equal(after.value.spent-before.value.spent,400);
  assert(after.pricing.wishSale.used&&after.value.owned.includes(top));
  assert.deepEqual(after.value.dyes,before.value.dyes);
  assert.deepEqual(after.value.collection.looks,before.value.collection.looks);
  assert.deepEqual(errors,[]);
  console.log('PASS weekly goal offer, mobile estimate, cancellation, amount and one debit');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
