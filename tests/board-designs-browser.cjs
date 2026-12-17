const assert=require('node:assert/strict');
const engines=require('playwright');
(async()=>{
 const browser=await engines[process.env.AVATAR_BROWSER||'chromium'].launch({headless:true});
 try{
  const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
  const p=await browser.newPage({viewport:{width:320,height:710},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'#home');
  await p.evaluate(async()=>{
   const {createClassicJourneyPuzzle,bestHint,applyMove}=await import('./puzzle-core.mjs');
   const old=createClassicJourneyPuzzle(15);
   const records=Object.fromEntries(Array.from({length:99},(_,i)=>[i+1,{score:400,moves:3,stars:2}]));
   const state=applyMove(old,...bestHint(old).pair).state;
   localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{15:{state,undo:old}}}));
  });
  const run=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[id].state,id);
  const checkWidth=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  await p.goto(base+'#journey');
  await p.waitForSelector('.board-preview svg');
  const paths=new Set();
  for(let i=0;i<20;i++){
   await p.selectOption('#journey-region-select',{index:i});
   await p.waitForSelector('.journey-node[data-level="'+(i*5+1)+'"]');
   paths.add(await p.getAttribute('.map-road path','d'));
   assert.equal(await p.locator('.boss-node').count(),1);
   const fit=await p.evaluate(()=>{
    const box=document.querySelector('.journey-region').getBoundingClientRect();
    return [...document.querySelectorAll('.journey-node b,.node-stars,.guardian-crown,.node-pin')].every(el=>{
     const r=el.getBoundingClientRect();
     return r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1;
    });
   });
   assert(fit,'map '+(i+1));
   await checkWidth();
  }
  assert.equal(paths.size,20);
  const old=await run(15);
  await p.goto(base+'#journey?region=starlight-station&level=15');
  await p.waitForSelector('.journey-node.is-selected[data-level="15"]');
  assert.match(await p.innerText('.board-preview'),/6 × 6/);
  const tiles=selector=>p.locator(selector).evaluateAll(nodes=>nodes.map(n=>[n.innerHTML,n.dataset.terrain,n.matches('.icy,.frosted')]));
  await p.click('.board-preview');
  await p.waitForSelector('.stage-zoom[open]');
  await p.keyboard.press('ArrowRight');
  await p.waitForSelector('.journey-node.is-selected[data-level="16"]');
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Escape');
  await p.waitForSelector('.stage-zoom',{state:'hidden'});
  await p.click('.board-preview');
  assert.match(await p.innerText('.stage-zoom .move-count'),new RegExp(old.moves+'수'));
  const preview=await tiles('.stage-cell');
  assert.equal(preview.length,36);
  await p.click('.zoom-play');
  const count=()=>p.locator('#puzzle-board .puzzle-tile').count();
  await p.waitForSelector('#puzzle-board button');
  assert.deepEqual(await run(15),old);
  assert.equal(await count(),36);
  assert.deepEqual(await tiles('#puzzle-board .puzzle-tile'),preview);
  await p.locator('#puzzle-settings').evaluate(el=>el.open=true);
  await p.click('#puzzle-restart');
  await p.waitForSelector('#puzzle-board .guardian');
  assert.equal(await count(),48);
  await p.reload();
  await p.click('#puzzle-cancel-restart');
  assert.deepEqual(await run(15),old);
  assert.equal(await count(),36);
  assert.equal(await p.locator('.guardian').count(),0);
  for(const [id,size] of [[2,25],[11,49],[18,48],[5,36]]){
   await p.goto(base+'#challenge?journey='+id);
   await p.waitForFunction(id=>document.querySelector('#puzzle-title').textContent==='스테이지 '+id,id);
   assert.equal(await count(),size);
   await checkWidth();
   const before=await run(id);
   const swap=async()=>{
    const pair=await p.evaluate(async s=>(await import('./puzzle-core.mjs')).bestHint(s).pair,await run(id));
    for(const i of pair)await p.click('[data-puzzle-index="'+i+'"]');
    await p.waitForFunction(()=>!document.querySelector('#puzzle-hint').disabled||!document.querySelector('#puzzle-result').hidden);
   };
   if(id!==5){
    await swap();
    assert.equal((await run(id)).moves,before.moves-1);
    await p.click('#puzzle-undo');
    assert.deepEqual(await run(id),before);
   }else{
    assert.equal(await p.locator('.guardian').count(),1);
    for(let n=0;n<before.moves&&(await run(id)).status==='playing';n++)await swap();
    await p.waitForSelector('.puzzle-finale[open]');
    assert.equal((await run(id)).status,'won');
    assert.equal(await p.locator('.guardian').count(),0);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('20 maps, 320px layouts, legacy continue, cross-version restart cancellation, four grids and guardian clear PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
