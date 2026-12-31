const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29653';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29653,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[];
  const make=async()=>{
   const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'no-preference',locale:'ko-KR'});
   p.on('pageerror',e=>errors.push(e.message));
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
  const admin=(action,extra={})=>post(a,'club',{owner,action,reason:'연쇄 시간 모바일 시험',request:randomUUID(),...extra});
  const {order}=await import('../docs/campaign.mjs');
  const {createCampaignPuzzle,bestHint,applyMove,starsFor}=await import('../docs/puzzle-core.mjs');
  const stage=74,id=order[stage-1];
  const {name,password}=await admin('tester');
  const p=await make();
  await post(p,'login',{name,password});
  const player=await profile(p);
  assert(player.testing);
  await admin('unlock',{target:player.owner,amount:stage,rev:player.rev});
  const route='#challenge?journey='+id;
  await p.goto(origin+'/?lang=ko'+route);
  await p.waitForSelector('#puzzle-hint:enabled');
  let state=createCampaignPuzzle(id);
  // Keep ordinary tap targets in place. Visible selection, keyboard focus
  // and explicit hint arrows must all follow the new selection.
  const choices=await p.locator('#puzzle-board button:enabled').evaluateAll(tiles=>tiles.map(el=>Number(el.dataset.puzzleIndex)));
  const tile=index=>p.locator('#puzzle-board [data-puzzle-index="'+index+'"]');
  const start=tile(choices[0]),end=tile(choices.at(-1));
  const original=await start.elementHandle();
  await start.tap();
  assert.equal(await original.evaluate(el=>el.isConnected&&el.getAttribute('aria-pressed')),'true');
  await end.tap();
  assert.equal(await start.getAttribute('aria-pressed'),'false');
  assert.equal(await end.getAttribute('aria-pressed'),'true');
  await end.press('Enter');
  assert.equal(await p.locator('#puzzle-board .selected').count(),0);
  const [aCell,bCell]=bestHint(state).pair;
  const delta=bCell-aCell;
  await tile(aCell).press(delta===1?'ArrowRight':delta===-1?'ArrowLeft':delta>0?'ArrowDown':'ArrowUp');
  assert(await tile(bCell).evaluate(el=>el===document.activeElement&&el.tabIndex===0));
  await p.tap('#puzzle-hint');
  assert.equal(await p.locator('#puzzle-board .hinted').count(),2);
  await tile(aCell).tap();
  assert.equal(await p.locator('#puzzle-board .hinted,#puzzle-board .swap-direction').count(),0);
  await tile(aCell).tap();
  while(state.status==='playing'){
   const i=state.turns.length,pair=bestHint(state).pair;
   const turn=applyMove(state,...pair);
   if(!i)assert(turn.frames.length>=8);
   if(i===2)await p.emulateMedia({reducedMotion:'reduce'});
   // Capture the synchronous input lock even when motion is disabled.
   const locked=await p.evaluate(({pair,leave})=>{
    const board=document.getElementById('puzzle-board');
    for(const index of pair)board.querySelector('[data-puzzle-index="'+index+'"]').click();
    if(leave)location.hash='#home';
    return board.getAttribute('aria-busy')==='true'&&!board.querySelector('button:enabled');
   },{pair,leave:i===1});
   assert(locked,'board must be disabled during resolution');
   state=turn.state;
   if(i===1){
    await p.waitForSelector('body[data-view=home]');
    assert.equal(await p.getAttribute('#puzzle-board','aria-busy'),null);
    await p.evaluate(route=>location.hash=route,route);
   }
   if(state.status==='playing'){
    await p.waitForSelector('#puzzle-hint:enabled');
    const saved=await p.evaluate(async id=>(await import('/journey-saves.mjs')).readJourney().value.slots[id].state,id);
    assert.deepEqual(saved.board,state.board);
    assert.equal(saved.score,state.score);
    assert.deepEqual(saved.turns,state.turns);
   }else await p.waitForSelector('.round-sheet[open]');
   assert.equal(await p.getAttribute('#puzzle-board','aria-busy'),null);
  }
  assert.equal(state.status,'won');
  await p.waitForSelector('#round-payment[data-status=paid]');
  const member=await profile(p);
  assert.equal(member.records[id].stars,starsFor(state));
  assert.equal(member.records[id].score,state.score);
  assert.equal(member.records[id].moves,state.turns.length);
  assert.equal(member.value.claims['journey:'+id].amount,80);
  assert.deepEqual(errors,[]);
  console.log('Mobile chain, exit/resume, reduced motion, score and first-clear payment passed');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
