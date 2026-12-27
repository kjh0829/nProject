const assert = require('node:assert/strict');
const engines = require('playwright');

(async () => {
  const browser = await engines[process.env.AVATAR_BROWSER || 'chromium'].launch({headless:true});
  try {
    const base = process.env.AVATAR_BASE_URL || 'http://127.0.0.1:8000/';
    const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const read = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
    const progress = () => read('teum-journey-v1');
    const wallet = () => read('teum-avatar-v1');
    const tile = i => page.locator('[data-puzzle-index="'+i+'"]');
    async function clear() {
      for(let turn=0;turn<12;turn++){
        if(await page.locator('#puzzle-result').isVisible()) break;
        const pair=await page.evaluate(async()=>{
          const {bestHint}=await import('./puzzle-core.mjs');
          return bestHint(JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state).pair;
        });
        for(const i of pair) await tile(i).click();
        await page.waitForFunction(()=>!document.querySelector('#puzzle-hint').disabled||!document.querySelector('#puzzle-result').hidden);
      }
      await page.waitForSelector('.puzzle-finale[open] #puzzle-next');
      assert.equal((await progress()).slots[1].state.status,'won');
    }
    await page.goto(base+'#journey');
    await page.waitForSelector('.journey-node.current[data-level="1"]');
    assert.equal(await page.locator('.journey-node.locked').count(),4);
    await page.locator('#journey-continue').click();
    await page.waitForSelector('#puzzle-board button');
    await clear();
    await page.waitForSelector('#puzzle-avatar-reward .avatar-reward-header');
    await page.waitForSelector('.puzzle-finale[open] .result-awards');
    assert.match(await page.innerText('.result-awards'),/XP/);
    assert(await page.isHidden('#award-note'));
    assert(await page.isHidden('#stage-unlock'));
    assert.equal(await page.innerText('#puzzle-next'),'스테이지 2 시작 →');
    assert.equal(await page.locator('#puzzle-next').getAttribute('href'),'#challenge?journey=2');
    await page.waitForSelector('#puzzle-result[data-cleared] .finish-stage #result-player canvas');
    assert.match(await page.innerText('#result-prize[data-progress=stars] small'),/별/);
    assert.equal(await page.getAttribute('#puzzle-stars','data-points'),'+80 P');
    const first = await wallet(), record=(await progress()).records[1];
    assert.equal(first.earned,80);
    if(process.env.STAGE_SHOTS) await page.screenshot({path:'/tmp/lobby/clear.png'});
    await page.setViewportSize({width:320,height:568});
    async function checkNext(){
      const inside=await page.locator('#puzzle-next').evaluate(link=>{
        const modal=link.closest('dialog'), box=modal.getBoundingClientRect(), rect=link.getBoundingClientRect();
        const reward=document.querySelector('#puzzle-avatar-reward').getBoundingClientRect();
        return modal.scrollTop===0 && rect.top>=box.top && rect.bottom<=box.bottom &&
          rect.height>=44 && rect.bottom<=reward.top &&
          document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)===link;
      });
      assert(inside,'Next stage must be visible above shop offers without scrolling');
    }
    await checkNext();
    await page.locator('.puzzle-finale[open]').evaluate(el=>el.scrollTop=el.scrollHeight);
    await page.keyboard.press('Escape');
    await page.locator('#puzzle-reopen-result').click();
    await checkNext();
    await page.setViewportSize({width:390,height:844});
    await page.locator('.puzzle-finale-tools button').last().click();
    await page.locator('header nav a[href="#journey"]').click();
    await page.waitForSelector('.journey-node.current[data-level="2"]');
    assert.match(await page.locator('.journey-node.completed .node-stars').innerText(),/★/);
    if(process.env.STAGE_SHOTS) await page.screenshot({path:'/tmp/lobby/map2.png'});
    await page.setViewportSize({width:320,height:660});
    const stars=await page.locator('.node-stars').boundingBox();
    const map=await page.locator('#journey-map').boundingBox();
    assert(stars.y+stars.height<=map.y+map.height,'Bottom stage stars must fit the map');
    await page.locator('.journey-node[data-level="1"]').click();
    assert.match(await page.locator('#journey-continue').innerText(),/다시 도전/);
    await page.locator('#journey-continue').click();
    await page.waitForSelector('#puzzle-board button:enabled');
    assert.equal(new URL(page.url()).hash,'#challenge?journey=1');
    assert.equal((await progress()).slots[1].state.moves,12);
    assert.deepEqual((await progress()).records[1],record);
    await clear();
    assert(await page.locator('#stage-unlock').isHidden());
    assert.equal((await wallet()).earned,80);
    assert.deepEqual((await wallet()).claims,first.claims);
    assert.equal(await page.getAttribute('#puzzle-stars','data-points'),null);
    await page.locator('#puzzle-next').click();
    await page.waitForFunction(()=>document.getElementById('puzzle-title').textContent==='스테이지 2');
    assert.equal((await progress()).slots[2].state.status,'playing');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
    console.log('Stage clear, stars, unlock, playable replay without duplicate reward and next stage PASS');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
