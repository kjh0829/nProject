const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29652';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29652,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[];
  const make=async()=>{
   const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(20000);return p;
  };
  const post=async(p,route,data)=>{
   const r=await p.request.post(origin+'/api/'+route,{headers:{origin},data});
   assert(r.ok(),route+' '+r.status());return r.json();
  };
  const profile=async p=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const shot=async(p,name)=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'lane-'+name+'.png')});
  };
  const a=await make();
  await post(a,'register',{name:'SoloTester',password:randomUUID()});
  const {owner}=await profile(a);
  const admin=(action,extra={})=>post(a,'club',{owner,action,reason:'선물 배달 모바일 시험',request:randomUUID(),...extra});
  const {order}=await import('../docs/campaign.mjs');
  const {createCampaignPuzzle,applyMove,bestHint,configFor,legalMoves}=await import('../docs/puzzle-core.mjs');
  for(const [stage,lang] of [[25,'ko'],[69,'en'],[135,'ko']]){
   const id=order[stage-1];
   const {name,password}=await admin('tester');
   const p=await make();
   await post(p,'login',{name,password});
   const player=await profile(p);
   assert(player.testing);
   await admin('unlock',{target:player.owner,amount:stage,rev:player.rev});
   await p.goto(origin+'/?lang='+lang+'#challenge?journey='+id);
   let state=createCampaignPuzzle(id);
   const config=configFor(state);
   const ready=()=>p.waitForSelector('#puzzle-hint:enabled');
   async function move(pair=bestHint(state).pair){
    await p.evaluate(pair=>{
     for(const i of pair)document.querySelector('#puzzle-board [data-puzzle-index="'+i+'"]').click();
    },pair);
    state=applyMove(state,...pair).state;
    if(state.status==='playing'){
     await p.waitForFunction(n=>Number(document.getElementById('puzzle-moves').textContent)===n,state.moves);
     await ready();
    }
   }
   await ready();
   while(state.cleared<config.ice.length){
    assert.equal(await p.locator('.delivery-rail').count(),0);
    await move();
   }
   await p.waitForSelector('.delivery-focus');
   await p.waitForSelector('#puzzle-live:visible');
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('#puzzle-live')).opacity==='1');
   assert.match(await p.innerText('#puzzle-live'),lang==='en'?/exit/:/출구/);
   assert.equal(await p.locator('#puzzle-board .hinted').count(),0);
   for(const [width,height] of [[320,568],[360,640],[390,664],[667,315],[393,680]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const info=await p.evaluate(()=>{
     const board=document.querySelector('#puzzle-board'),cols=Number(board.dataset.cols);
     const index=node=>Number(node.closest('button').dataset.puzzleIndex);
     const gift=index(board.querySelector('.delivery-focus'));
     const lane=Array.from(board.querySelectorAll('.delivery-rail'));
     const exit=lane.at(-1).closest('button');
     const bounds=board.getBoundingClientRect(),live=document.querySelector('#puzzle-live');
     return {
      aligned:lane.every((cell,k)=>index(cell)===gift+(k+1)*cols),
      overlay:lane.every(cell=>getComputedStyle(cell).pointerEvents==='none'),
      visible:bounds.bottom<=innerHeight+1&&bounds.right<=innerWidth+1&&live.scrollWidth<=live.clientWidth+1,
      outlet:!!exit.querySelector('.delivery-exit')&&index(exit)>=board.children.length-cols,
      accessible:exit.getAttribute('aria-description')
     };
    });
    assert(info.aligned&&info.overlay&&info.visible&&info.outlet,stage+' '+width+' '+JSON.stringify(info));
    assert.match(info.accessible,lang==='en'?/exit/:/출구/);
    if([320,393,667].includes(width))await shot(p,stage+'-'+width);
   }
   if(stage===25){
    const atDrop=state.moves;
    await p.tap('#puzzle-undo');
    await p.waitForFunction(n=>Number(document.querySelector('#puzzle-moves').textContent)===n,atDrop+1);
    assert.equal(await p.locator('.delivery-rail').count(),0);
    state=createCampaignPuzzle(id);
    while(state.moves>atDrop+1)state=applyMove(state,...bestHint(state).pair).state;
    await move();
    await p.waitForSelector('.delivery-focus');
    await p.reload();await ready();
    await p.waitForSelector('.delivery-focus');
    assert.match(await p.innerText('#puzzle-live'),/출구/);
    assert.equal(await p.innerText('#puzzle-moves'),String(atDrop));
    await p.tap('#puzzle-hint');
    await p.waitForSelector('.hinted .swap-direction');
    assert.equal(await p.locator('.puzzle-tile.hinted').count(),2);
   }
   if(stage===135){
    while(state.status==='playing')await move(legalMoves(state.board)[0]);
    assert.equal(state.status,'lost');
    await p.waitForSelector('.round-sheet[open] #puzzle-retry');
    assert.match(await p.innerText('#round-missing'),/출구/);
    await shot(p,'retry-135');
    await p.tap('#puzzle-retry');await ready();
    assert.equal(await p.locator('.delivery-rail').count(),0);
    state=createCampaignPuzzle(id);
   }
   while(state.status==='playing')await move();
   await p.waitForSelector('#round-payment[data-status=paid]');
   assert.equal((await profile(p)).records[id].stars,3);
   assert.equal(await p.locator('.delivery-rail').count(),0);
   await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 25/69/135 delivery lane, actual exits, undo, restore, retry, separate hint and verified 3 stars');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
