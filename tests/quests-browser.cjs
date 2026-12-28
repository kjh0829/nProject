const assert = require('node:assert/strict');
const engines = require('playwright');

(async () => {
  const browser = await engines[process.env.AVATAR_BROWSER || 'chromium'].launch({headless:true});
  try {
    const base = new URL('.', process.env.AVATAR_BASE_URL || 'http://127.0.0.1:8000/').href;
    const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'Asia/Kathmandu'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const boundary = Date.parse('2026-12-31T23:00:00Z');
    const hour = 3600000;
    // Only the wall time is a fixture. Preserve native timers, animation frames,
    // Date construction and Intl while navigating across documents in WebKit.
    await page.addInitScript(initial => {
      Date.now = () => Number(sessionStorage.getItem('test-quest-now') ?? initial);
    }, boundary-1);
    const setTime = now => page.evaluate(t => sessionStorage.setItem('test-quest-now', String(t)), now);
    const row = id => page.locator('#home [data-quest="'+id+'"]');
    const home = () => page.locator('header nav a[href="#home"]').click();
    const read = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const slot = id => read('teum-quest-v1-'+id);
    async function move(id) {
      const pair = await page.evaluate(async id => {
        const {bestHint} = await import('./puzzle-core.mjs');
        const {state} = JSON.parse(localStorage.getItem('teum-quest-v1-'+id)).run;
        return bestHint(state).pair;
      }, id);
      for (const i of pair) await page.locator('[data-puzzle-index="'+i+'"]').click();
      await page.waitForFunction(() => !document.querySelector('#puzzle-hint').disabled ||
        document.querySelector('.puzzle-finale')?.open);
    }
    async function clear(id, time) {
      for (let i=0; i<16 && (await slot(id)).run.state.status==='playing'; i++) await move(id);
      await page.waitForSelector('.puzzle-finale[open] #puzzle-avatar-reward .avatar-reward-header strong');
      assert.match(await page.locator('#puzzle-avatar-reward .avatar-reward-header strong').innerText(),new RegExp('\\+'+(id+1)*10+' P'));
      assert.equal((await slot(id)).completedAt,time);
      assert(await page.locator('#puzzle-retry').isHidden());
      if(process.env.QUEST_SHOTS) await page.screenshot({path:'/tmp/q-finish'+id+'.png'});
      await page.locator('#puzzle-next').click();
      await page.waitForSelector('#home [data-quest="'+id+'"][data-status=paid]');
    }
    await page.goto(base+'#home');
    await row(1).waitFor();
    assert.equal(await page.locator('#home a[data-quest]').count(),3);
    const initial = await slot(3);
    for(const width of [320,360,390,1200]){
      await page.setViewportSize({width,height:844});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert(await row(1).evaluate(el=>el.offsetHeight>=44));
    }
    await page.setViewportSize({width:390,height:844});
    await row(1).click();
    await page.waitForSelector('#challenge:not([hidden]) #puzzle-board button');
    assert.match(await page.locator('#puzzle-title').innerText(),/퀘스트 1/);
    await move(1);
    const pending = await slot(1);
    await page.locator('#puzzle-settings summary').click();
    await page.locator('#puzzle-restart').click();
    assert.equal((await slot(1)).run.state.turns.length,0);
    assert.equal(await page.locator('#puzzle-settings').evaluate(details=>details.open),false);
    await page.locator('#puzzle-cancel-restart').click();
    assert.deepEqual((await slot(1)).run.state,pending.run.state);
    await home();
    await row(2).waitFor();
    await page.goBack();
    await page.waitForSelector('#challenge:not([hidden]) #puzzle-board button');
    assert.deepEqual(await slot(1),pending);
    await page.goForward();
    await row(2).click();
    await page.waitForSelector('#challenge:not([hidden]) #puzzle-ice-wrap:not([hidden])');
    await clear(2,boundary-1);
    await setTime(boundary);
    await page.waitForSelector('#home a[data-quest="2"][data-status=new]');
    assert.equal((await slot(2)).hour,initial.hour+1);
    await row(1).click();
    await page.waitForSelector('#challenge:not([hidden]) #puzzle-board button');
    await page.reload();
    assert.deepEqual(await slot(1),pending);
    await clear(1,boundary);
    assert.match(await row(1).innerText(),/04:45/);
    // Exercise the actual language selector after leaving the result dialog.
    // Check the translated home, then open the paid quest by its direct URL.
    await Promise.all([page.waitForNavigation(), page.locator('[data-language]').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change'));},'en')]);
    await page.waitForSelector('#home [data-quest="1"][data-status=paid]');
    assert.match(await page.locator('#home .quest-heading').innerText(),/Quests/);
    // Changing from ?lang=en to the bare URL loads a new document. Check
    // the actual translated Home (including its avatar) before doing so.
    // Otherwise WebKit can cancel both wardrobe catalogs during navigation.
    await page.waitForSelector('#home [data-home-avatar] canvas[data-avatar-render-state=ready]');
    await page.goto(base+'#challenge?quest=1');
    await page.waitForSelector('#puzzle-avatar-reward .avatar-reward-header strong');
    assert.equal((await read('teum-avatar-v1')).earned,60);
    assert.equal(await page.locator('#puzzle-title').innerText(),'Quest 1');
    assert.match(await page.innerText('#puzzle-collection-goal'),/\d+\s*\/\s*\d+/);
    await home();
    assert.match(await row(1).innerText(),/Paid/);
    assert.deepEqual(await slot(3),initial);
    await row(3).click();
    await page.waitForSelector('#challenge:not([hidden]) #puzzle-mission:not([hidden])');
    assert.match(await page.locator('#puzzle-mission').innerText(),/Activate specials/);
    await clear(3,boundary);
    if(process.env.QUEST_SHOTS) await page.screenshot({path:'/tmp/q-paid.png'});
    assert.equal((await read('teum-avatar-v1')).earned,100);
    await setTime(boundary+hour);
    await page.waitForFunction(()=>document.querySelectorAll('#home a[data-quest]').length===3);
    assert.equal((await slot(1)).hour,initial.hour+2);
    assert.equal((await slot(2)).hour,initial.hour+1);
    assert.equal((await slot(3)).hour,initial.hour+2);
    for (const key of ['teum-journey-v1','teum-puzzle-progress-v1','teum-puzzle-score-v1','teum-puzzle-saves-v2'])
      assert.equal(await read(key),null);
    assert.deepEqual(errors,[]);
    console.log('Hourly quests on mobile, live UTC turnover, local time, restart, reload, separate rewards, KO/EN PASS');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
