// Exercise the native Storage methods before member-init.js wraps them. All
// accounts, sessions and game writes are confined to this disposable service.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29231,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const context=await browser.newContext({viewport:{width:393,height:648},locale:'ko-KR',isMobile:true,hasTouch:true,timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  const p=await context.newPage();
  context.setDefaultTimeout(20000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  const request=async(path,data)=>{
   const r=await context.request.post(origin+'/api/'+path,{headers:{origin,connection:'close'},data});
   assert(r.ok(),path+' '+r.status());return r.json();
  };
  const member=async()=>{
   const r=await context.request.get(origin+'/api/profile',{headers:{connection:'close'}});
   assert(r.ok());return (await r.json()).member;
  };
  async function register(name){
   await request('register',{name,password:'test-runway-limited-storage'});
   const {owner,rev}=await member();
   assert((await request('wallet',{owner,rev,action:'skipFirstLook',args:[]})).ok);
   return owner;
  }
  const logout='.member-account button:not(.sync-state)',warning='#member-storage-warning';
  const signOut=async()=>{
   await p.tap(logout);
   await p.waitForSelector('#access:visible, #open-login:visible');
   if(await p.isVisible('#open-login'))await p.tap('#open-login');
   await p.waitForSelector('#user');
   assert.equal(await member(),null);
  };
  const settings=async(lang='ko')=>{
   await p.goto(origin+'/?lang='+lang+'#read');
   assert.deepEqual(errors,[]);
   await p.waitForSelector(logout);
   assert(await p.evaluate(()=>{
    const actions=[...document.querySelectorAll('.member-account a,.member-account button:not(.sync-state)')];
    return document.documentElement.scrollWidth<=innerWidth&&actions.length>=2&&actions.every(el=>{
     const r=el.getBoundingClientRect();
     return r.width>=44&&r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
   }));
  };
  const owner=await register('저장시험가');
  await settings();
  assert.equal(await p.locator(warning).count(),0);
  const original=await p.evaluate(async()=>{
   const {createCampaignPuzzle}=await import('./puzzle-core.mjs');
   const {saveJourney}=await import('./journey-saves.mjs');
   if(!saveJourney({state:createCampaignPuzzle(1)}))throw Error('initial save failed');
   localStorage.setItem('member-boundary','first');
   sessionStorage.setItem('member-boundary','session');
   return localStorage.getItem('teum-journey-v1');
  });
  await p.addInitScript(()=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(k.endsWith('teum-journey-v1')||k.includes(':reward:')){
     throw new DOMException('Full device','QuotaExceededError');
    }
    return set.call(this,k,v);
   };
  });
  await p.reload();
  assert.deepEqual(errors,[]);
  assert.match(await p.innerText(warning),/진행 중인 판과 미전송 보상/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('teum-journey-v1')),original);
  assert.equal(await p.evaluate(async()=>{
   const {saveJourney,readJourney}=await import('./journey-saves.mjs');
   return saveJourney(readJourney().value.slots[1]);
  }),false);
  if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'fast-storage.png')});
  // A failed replay queue write stays volatile until server confirmation.
  await p.route('**/api/wallet',r=>r.request().postDataJSON().action==='saveFair'?r.abort('internetdisconnected'):r.continue());
  const reward=await p.evaluate(async()=>{
   const {saveFair}=await import('./avatar-store.mjs');
   const result=await saveFair({type:'round',mode:'boss',serial:runway.value.fair?.serial||0,path:[]});
   return [result.ok,result.volatile,runway.pendingFair().volatile];
  });
  assert.deepEqual(reward,[false,true,true]);
  await p.unroute('**/api/wallet');
  await signOut();
  assert.notEqual(await register('저장시험나'),owner);
  await p.setViewportSize({width:360,height:640});
  await p.addInitScript(()=>{
   Storage.prototype.setItem=()=>{throw new DOMException('No space','QuotaExceededError');};
   Storage.prototype.removeItem=()=>{throw new DOMException('Unavailable','SecurityError');};
  });
  await settings('en');
  assert.match(await p.innerText(warning),/Device storage is limited/);
  assert.deepEqual(await p.evaluate(()=>[
   localStorage.getItem('member-boundary'),sessionStorage.getItem('member-boundary'),
   Object.keys(JSON.parse(localStorage.getItem('teum-journey-v1')).slots).length
  ]),[null,null,0]);
  // When the storage marker can't change, the other tab must still leave.
  const sibling=await context.newPage();
  await sibling.goto(origin+'/?lang=en#read');
  await sibling.waitForSelector(logout);
  await signOut();
  await sibling.waitForSelector('#user');
  await sibling.close();
  await register('저장시험다');
  await p.setViewportSize({width:390,height:722});
  await p.addInitScript(()=>{
   for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{
    configurable:true,get(){throw new DOMException('Denied','SecurityError');}
   });
  });
  await settings();
  assert(await p.isVisible(warning));
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1'))), (await member()).value);
  await signOut();
  // Re-enable native storage and verify the original member can resume.
  const recovered=await context.newPage();
  await request('login',{name:'저장시험가',password:'test-runway-limited-storage'});
  await recovered.goto(origin+'/?lang=ko#read');
  await recovered.waitForSelector(logout);
  assert.equal(await recovered.locator(warning).count(),0);
  assert.equal(await recovered.evaluate(()=>localStorage.getItem('teum-journey-v1')),original);
  assert.equal(await recovered.evaluate(()=>localStorage.getItem('member-boundary')),'first');
  await recovered.close();
  assert.deepEqual(errors,[]);
  console.log('PASS quota failure, progress preservation, volatile reward, owner isolation, blocked storage, account and sign out in KO/EN');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
