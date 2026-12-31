const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');

// Text on opaque UI surfaces. Do not estimate the contrast of art or transparent layers.
function contrastChecks(groups){
 const problems=[],ratios=[];
 function luminance(color){
  if(!color.startsWith('rgb('))throw Error('Expected an opaque RGB color, got '+color);
  return color.match(/\d+/g).map(Number).reduce((total,byte,i)=>{
   const c=byte/255;
   return total+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  },0);
 }
 for(const [selector,surface] of groups){
  const elements=[...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length);
  if(!elements.length)problems.push('missing '+selector);
  for(const el of elements){
   const fg=getComputedStyle(el),bg=getComputedStyle(surface?el.closest(surface):el);
   if(bg.backgroundImage!=='none')problems.push('unexpected background image on '+selector);
   const a=luminance(fg.color),b=luminance(bg.backgroundColor);
   const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   ratios.push(ratio);
   if(ratio<4.5)problems.push(selector+' contrast '+ratio.toFixed(2));
  }
 }
 if(document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1)problems.push('page overflow');
 return {problems,ratios};
}

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:27936';
 const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.on('error',no).listen(27936,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  page.setDefaultTimeout(8000);
  const errors=[],checks=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  page.on('dialog',d=>d.accept());
  async function audit(name,...groups){
   for(const [width,height] of [[320,568],[360,640],[375,812],[390,844],[430,932],[667,315]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(180);
    const {problems,ratios}=await page.evaluate(contrastChecks,groups);
    assert.deepEqual(problems,[],name+' '+width+' '+problems.join(', '));
    checks.push(...ratios);
    if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,'theme-'+name+width+'.png')});
   }
   await page.setViewportSize({width:390,height:844});
   await page.waitForTimeout(200);
  }
  async function open(hash,selector){
   await page.evaluate(hash=>location.hash=hash,hash);
   await page.waitForSelector(selector);
  }
  await page.goto(origin);
  await page.tap('#open-register');
  for(const width of [320,390]){
   await page.setViewportSize({width,height:width===320?568:844});
   const result=await page.evaluate(contrastChecks,[['#access button']]);
   assert.deepEqual(result.problems,[]);
   checks.push(...result.ratios);
  }
  await page.fill('#user','색상검사');await page.fill('#pass','palette-sample-55');
  await page.tap('[value=register]');await page.tap('#join-accept');await page.waitForSelector('#rp-gift');
  if(await page.locator('#first-skip').isVisible())await page.tap('#first-skip');
  const dock=['#rp-dock a[aria-current]'];
  const inactive=['#rp-dock a:not([aria-current])','#rp-dock'];
  await audit('home',['.play-mode-card strong,.play-mode-card small','.play-mode-card'],['#home-prize small,#home-prize strong,#home-prize b','#home-prize'],dock,inactive);
  const motion=()=>page.locator('#home').evaluate(el=>getComputedStyle(el).animationName);
  assert.equal(await motion(),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await motion(),'rp-enter');
  const feedback=()=>page.locator('.play-mode-stage').evaluate(el=>getComputedStyle(el).transitionDuration);
  assert.equal(await feedback(),'0.11s');
  await page.evaluate(()=>document.body.classList.add('gentle'));
  assert.equal(await motion(),'none');
  assert.equal(await feedback(),'0s');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>document.body.classList.remove('gentle'));
  await open('play','.rp-games');
  await audit('play',['.rp-games>[data-art]:not(.stage-feature) :is(small,b)','[data-art]'],['#play-continue b,#play-continue small','#play-continue'],dock);
  await open('avatar?view=shop','.garment .avatar-item');
  await audit('shop',['.avatar-tabs [data-avatar-tab]'],['#avatar-slots [aria-pressed=true]'],dock);
  assert.equal(await page.locator('.avatar-room [data-pin]:visible').evaluateAll(nodes=>nodes.filter(n=>getComputedStyle(n).backgroundImage!=='none').length),0);
  await page.tap('#filter-toggle');await page.waitForSelector('#rack-filters[open]');
  await audit('filter',['#rack-apply,#rack-reset'],['#avatar-availability [aria-pressed=true]']);
  await page.tap('#rack-apply');
  await open('read?profile=1','.rp-tools');
  await audit('profile',['.rp-tools>*'],dock);
  await open('hub?tab=rewards','.reward-grid');
  await audit('rewards',['.reward-grid b,.reward-grid small','a'],['#hub .actions .button']);
  await open('hub?tab=social','.showcase');
  await audit('plaza',['#hub nav a'],dock);
  await open('challenge?journey=1','.puzzle-tile');
  const title=['#puzzle-title','#challenge'];
  await audit('puzzle',title,['#puzzle-collected,#puzzle-moves,#puzzle-target-icon','.puzzle-box'],['#puzzle-hint']);
  assert.equal(await page.locator('#puzzle-board').evaluate(el=>getComputedStyle(el).touchAction),'none');
  await page.tap('#puzzle-settings summary');
  await page.waitForSelector('#play-menu[open]');
  await audit('settings',['#play-menu #puzzle-restart,#play-menu .profile-shortcut']);
  await page.tap('#play-menu .sheet-head button');
  if(await page.locator('.puzzle-guide button').isVisible())await page.tap('.puzzle-guide button');
  // Replay a real losing path to check the last three moves without overriding DOM classes.
  const steps=await page.evaluate(async()=>{
   const {createCampaignPuzzle,legalMoves,applyMove}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(1);
   const moves=[];
   while(state.status==='playing'){
    const [pair,next]=legalMoves(state.board).map(pair=>[pair,applyMove(state,...pair).state])
     .sort((a,b)=>a[1].collected-b[1].collected||a[1].score-b[1].score)[0];
    state=next;moves.push(pair);
   }
   if(state.status!=='lost')throw Error('Expected a loss');
   return moves;
  });
  for(const [i,pair] of steps.entries()){
   for(const pos of pair)await page.tap('[data-puzzle-index="'+pos+'"]');
   const left=steps.length-i-1;
   // The warning stays visible from three moves to one. Wait for this
   // specific turn to finish before tapping a tile on the updated board.
   if(left>0)await page.waitForFunction(left=>
    document.querySelector('#puzzle-moves').innerText===String(left)&&
    document.querySelector('[data-puzzle-index]:enabled')!==null,left);
   if(left===3||left===1){
    await page.waitForSelector('#puzzle-goals [data-low-moves]');
    await audit('last'+left,title,['.goal-alert #puzzle-collected,.goal-alert .puzzle-goal-label','.goal-alert'],['#puzzle-moves','.puzzle-box']);
    assert.equal(await page.locator('#puzzle-moves').innerText(),String(left));
   }
  }
  await page.waitForSelector('.round-sheet[open]');
  await audit('loss',['.result-actions .primary'],['.round-details summary','#puzzle-result']);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile colors, motion preferences, last moves and loss.',checks.length,'checks, minimum contrast',Math.min(...checks).toFixed(2));
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
