// Isolated 167/171/172 regression checks. Drop responses only on the test page.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {join}=require('node:path');

async function catalogCheck(){
 const {cardName,garmentQuery,matchesItem,visibleItems,wearables}=await import('../docs/wardrobe-core.mjs');
 const {avatarSlots}=await import('../docs/avatar-data.mjs');
 const {emptyAvatar}=await import('../docs/avatar-core.mjs');
 const {salePrice}=await import('../docs/collection-core.mjs');
 const brief=new Set();
 for(const item of wearables){
  const title=cardName(item);
  if(title!==item.name)brief.add(item.id);
  for(const name of [title,item.name,item.legacyName].filter(Boolean)){
   const term=garmentQuery('  '+name.toUpperCase().replaceAll(' ','   ')+' ');
   assert(matchesItem(item,term),item.id+' '+name);
  }
 }
 for(const body of ['female','male'])for(const {id:slot} of avatarSlots)for(const themed of [true,false]){
  const value={...emptyAvatar(),body};
  const list=(sort,query='',filter='all')=>visibleItems({value,slot,tab:'shop',sort,query,filter,balance:110,themed});
  const catalog=list('catalog'),rewards=catalog.filter(i=>i.reward);
  assert.deepEqual(list('price-up','','rewards'),rewards);
  for(const item of catalog){
   assert(list('catalog',cardName(item)).includes(item),item.name);
  }
  for(const sort of ['price-up','price-down']){
   const items=list(sort);
   assert.deepEqual(items.map(i=>i.id).sort(),catalog.map(i=>i.id).sort());
   assert.deepEqual(items.slice(items.length-rewards.length),rewards);
   const prices=items.filter(i=>!i.reward).map(salePrice);
   assert.deepEqual(prices,[...prices].sort((a,b)=>sort==='price-up'?a-b:b-a));
  }
 }
 console.log('Catalog',wearables.length,'including',brief.size,'short labels');
}

(async()=>{
 await catalogCheck();
 const {createApp}=await import('../server/main.mjs');
 const port=Number(process.env.EASE_CLOSET_PORT||29821),origin='http://127.0.0.1:'+port;
 const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({viewport:{width:393,height:648},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.setDefaultTimeout(12000);
  p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
  const tap=q=>p.locator(q).first().tap();
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'ease-'+name+'.png')});};
  const look='#collection-look-name';
  const waitForName=(index,name)=>p.waitForFunction(([i,s])=>runway.value.collection?.looks[i]?.name===s,[index,name]);
  const save=i=>tap('[data-save-look="'+i+'"]:enabled');
  const open=async()=>{
   await p.waitForSelector('.avatar-item:enabled');
   await tap('#rack-studio-open');await tap('.studio-tools button:nth-of-type(3)');
   await p.waitForSelector('#fitting-sheet[open] .collection-looks');
  };
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user','코디검색');await p.fill('#pass','session-outfit-167');
  await tap('[value=register]');await tap('#join-accept');await tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.value&&!runway.value.welcomeLook);
  await tap('#rp-dock [href="#avatar"]');await p.waitForSelector('.avatar-item:enabled');
  await tap('[data-avatar-tab=shop]');await tap('[data-avatar-slot=bottom]');
  await tap('#filter-toggle');await p.selectOption('#avatar-sort','price-up');await tap('#rack-apply');
  const cards=p.locator('.avatar-item');
  await p.waitForSelector('.garment.priced');
  assert.equal(await cards.count(),await p.locator('.garment.priced').count());
  await shot('price');
  const query=async text=>{
   await tap('#filter-toggle');await p.fill('#avatar-search',text);await tap('#rack-apply');
  };
  await query('파도');
  const match=cards.filter({hasText:'파도 물결 미디'});
  const id=await match.getAttribute('data-avatar-item');
  for(const text of ['파도 물결 미디','파도   물결  미디','파도 런웨이 물결 미디']){
   await query(text);
   assert.equal(await cards.count(),1);
   assert.equal(await cards.getAttribute('data-avatar-item'),id);
   if(text==='파도 물결 미디')await shot('search');
  }
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  await p.reload();await open();
  let release,started,writes=0,network='delayed',block=false;
  const delayed=new Promise(r=>release=r),saved=new Promise(r=>started=r);
  await p.route('**/api/profile',r=>block?r.abort('internetdisconnected'):r.continue());
  await p.route('**/api/wallet',async r=>{
   if(r.request().postDataJSON().action!=='saveLook')return r.continue();
   writes++;
   if(network==='offline')return r.abort('internetdisconnected');
   if(network==='ok')return r.continue();
   const response=await r.fetch();
   assert((await response.json()).ok);
   if(network==='lost')return r.abort('internetdisconnected');
   started();await delayed;await r.fulfill({response});
  });
  await p.fill(look,'데이트 코디');await save(0);await saved;
  await p.fill(look,'영화관 코디');
  assert.match(await p.innerText('#fitting-message'),/1번 칸에 저장 중/);
  await shot('typing');release();await waitForName(0,'데이트 코디');
  assert.equal(await p.inputValue(look),'영화관 코디');
  network='ok';await save(1);await waitForName(1,'영화관 코디');
  await p.waitForFunction(()=>!document.getElementById('collection-look-name').value);
  await shot('names');
  // The server completed the save, but both its acknowledgement and the
  // subsequent read failed. Manual retry and reconnect must only read the slot.
  const dye=async top=>assert(await p.evaluate(async top=>{
   const {setDyes}=await import('./avatar-store.mjs');
   return (await setDyes({top})).ok;
  },top));
  await dye(5);
  network='lost';block=true;
  await p.fill(look,'겨울 산책');await save(2);
  const check='[data-save-look="2"]:enabled:has-text("다시 확인")';
  await p.waitForSelector(check);await shot('waiting');
  await tap(check);await p.waitForSelector(check);assert.equal(writes,3);
  block=false;await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await waitForName(2,'겨울 산책');
  await p.waitForFunction(()=>document.getElementById('fitting-message').textContent.includes('3번 칸에 코디를 저장'));
  assert.equal(writes,3);
  assert.equal(await p.evaluate(()=>runway.value.collection.looks[2].dyes.top),5);
  await shot('recovered');
  // A lost request must leave the entered name and old look untouched.
  network='offline';await p.fill(look,'미저장 코디');await save(3);
  await p.waitForFunction(()=>document.getElementById('fitting-message').textContent.includes('확인되지'));
  assert.equal(await p.inputValue(look),'미저장 코디');assert.equal(writes,4);
  // Same name and newer wallet revision alone do not prove the dye was saved.
  // Losing an overwrite request must preserve the actual older slot.
  block=true;await p.fill(look,'데이트 코디');await save(0);
  await tap('.action-confirm[open] button[value=ok]');
  const recheck='[data-save-look="0"]:enabled:has-text("다시 확인")';
  await p.waitForSelector(recheck);await dye(6);block=false;
  await tap(recheck);
  await p.waitForFunction(()=>document.getElementById('fitting-message').textContent.includes('확인되지'));
  assert.equal(await p.inputValue(look),'데이트 코디');assert.equal(writes,5);
  await p.reload();await open();
  assert.deepEqual(await p.evaluate(()=>[runway.value.collection.looks[0].dyes.top??null,runway.value.collection.looks[2].dyes.top,runway.value.dyes.top]),[null,5,6]);
  assert.deepEqual(await p.evaluate(()=>runway.value.collection.looks.map(l=>l?.name||null)),['데이트 코디','영화관 코디','겨울 산책',null,null,null]);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile search, point items before rewards, delayed saves, lost acknowledgement, offline slot and reload');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
