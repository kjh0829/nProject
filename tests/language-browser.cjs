const assert = require('node:assert/strict');
const engines = require('playwright');

(async () => {
  const browser = await engines[process.env.AVATAR_BROWSER || 'chromium'].launch({headless:true});
  try {
    const base = new URL('.', process.env.LANGUAGE_BASE_URL || process.env.AVATAR_BASE_URL || 'http://127.0.0.1:8000/').href;
    const page = await browser.newPage({viewport:{width:320,height:800},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    async function selectLanguage(value) {
      // Wait for this exact translated route, including the linked garment.
      const target = new URL(page.url());
      target.searchParams.set('lang',value);
      await Promise.all([
        page.waitForURL(target.href),
        page.locator('[data-language]').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change'));},value)
      ]);
      await page.waitForFunction(value => document.documentElement.lang === value, value);
    }
    const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('teum-puzzle-score-v1')).run);
    await page.goto(base+'#home');
    assert.equal(await page.locator('html').getAttribute('lang'),'ko');
    await selectLanguage('en');
    const randomRound = page.locator('#home [data-menu-score-action]');
    await randomRound.click();
    await page.waitForSelector('#challenge .puzzle-tile').catch(async error => {
      const state = await page.evaluate(() => ({
        hash: location.hash, view: document.body.dataset.view,
        boardHidden: document.querySelector('#challenge').hidden,
        focused: document.activeElement?.outerHTML.slice(0,220)
      }));
      throw new Error(`Opening the Free play failed: ${JSON.stringify({state,errors})}`, {cause:error});
    });
    assert.equal(await page.locator('#puzzle-title').innerText(),'Free play');
    assert.equal(await page.locator('#puzzle-board [data-guide-arrow]').count(),2);
    assert.ok(await page.locator('#puzzle-board').evaluate(board => board.getBoundingClientRect().bottom <= innerHeight));
    const pair = await page.evaluate(async () => {
      const {bestHint} = await import('./puzzle-core.mjs');
      return bestHint(JSON.parse(localStorage.getItem('teum-puzzle-score-v1')).run.state).pair;
    });
    for (const i of pair) await page.locator('[data-puzzle-index="'+i+'"]').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('teum-puzzle-score-v1')).run.state.moves === 19);
    const before = await progress();
    await selectLanguage('ko');
    assert.equal(new URL(page.url()).hash,'#challenge?mode=score');
    assert.equal(await page.locator('#puzzle-title').innerText(),'자유 플레이');
    assert.deepEqual((await progress()).state,before.state);
    await page.goto(base+'?lang=en#avatar?item=bottom-overall');
    await page.waitForFunction(() => document.querySelector('#avatar-title').textContent === 'My wardrobe');
    // The translated shell can precede the closet chunk on a cold connection.
    const waitForOveralls = () => page.waitForSelector('#avatar-stage canvas [data-item="bottom-overall"]', {state:'attached'});
    await waitForOveralls();
    assert.ok((await page.locator('#avatar').innerText()).includes('Cream Overalls'));
    const wallet = await page.evaluate(() => localStorage.getItem('teum-avatar-v1'));
    await selectLanguage('ko');
    await waitForOveralls();
    assert.ok((await page.locator('#avatar').innerText()).includes('우유빛 멜빵'));
    assert.equal(await page.evaluate(() => localStorage.getItem('teum-avatar-v1')),wallet);
    await selectLanguage('en');
    await waitForOveralls();
    await page.goto(base+'#journey');
    await page.waitForSelector('#journey-region-select');
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    // WebKit omits native select labels from the surrounding section's innerText.
    assert.equal(await page.locator('#journey-region-select').inputValue(),'citrus-lane');
    assert.match(await page.locator('#journey-region-select option:checked').textContent(),/Citrus Lane/);
    assert.match(await page.locator('#journey-progress').innerText(),/Stages 1–5/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(base+'#cart');
    await page.waitForSelector('#home');assert.equal(await page.locator('#cart-solve').count(),0);
    await page.goto(new URL('journal/?lang=en#previous-post',base).href);
    await page.waitForURL(base+'?lang=en#home');
    await page.waitForSelector('#home [data-menu-score-action]');
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    await page.locator('header .profile-link').click();
    await page.click('#open-settings');await page.waitForSelector('#read .record-storage');
    assert.equal(await page.locator('#life-tools,#fire,#fire-life').count(),0);
    assert.doesNotMatch(await page.locator('#read').innerText(),/FIRE|Life tools|Simulate a month/);
    // First reward recommends only affordable unowned items and opens a draft.
    await page.locator('header nav a[href="#home"]').click();
    await page.locator('#home [data-menu-journey-action]').click();
    await page.waitForSelector('#puzzle-board button');
    for (let turn = 0; turn < 12 && await page.locator('#puzzle-result').isHidden(); turn++) {
      const pair = await page.evaluate(async () => {
        const {bestHint} = await import('./puzzle-core.mjs');
        const run = JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state;
        return bestHint(run).pair;
      });
      for (const index of pair) await page.locator('[data-puzzle-index="'+index+'"]').click();
      await page.waitForFunction(() => !document.querySelector('#puzzle-hint').disabled || !document.querySelector('#puzzle-result').hidden);
    }
    const offers = page.locator('#puzzle-avatar-reward [data-reward-item]');
    await offers.first().locator('canvas').waitFor();
    assert.equal(await page.getAttribute('#puzzle-stars','data-points'),'+80 P');
    assert.doesNotMatch(await page.locator('#puzzle-avatar-reward').innerText(),/\+80 P/);
    assert.equal(await offers.count(),3);
    const walletBefore = await page.evaluate(() => localStorage.getItem('teum-avatar-v1'));
    const savedWallet = JSON.parse(walletBefore);
    assert.equal(await page.innerText('#puzzle-avatar-reward [data-avatar-balance]'),
      (savedWallet.welcome + savedWallet.earned - savedWallet.spent).toLocaleString('en-US')+' P');
    const ids = await offers.evaluateAll(links => links.map(link => link.dataset.rewardItem));
    for (const id of ids) assert.ok(!savedWallet.owned.includes(id));
    const price = Number.parseInt(await offers.first().locator('small').innerText(),10);
    assert.ok(price <= savedWallet.welcome + savedWallet.earned - savedWallet.spent);
    await offers.first().click();
    await page.waitForSelector('#avatar-stage canvas [data-item="' + ids[0] + '"]', {state:'attached'});
    assert.equal(await page.evaluate(() => localStorage.getItem('teum-avatar-v1')),walletBefore);
    const recommendedItem = page.locator('[data-avatar-item="'+ids[0]+'"]');
    assert.equal(await recommendedItem.getAttribute('aria-pressed'),'true');
    assert.ok(await recommendedItem.evaluate(item => item.getBoundingClientRect().bottom <= innerHeight));
    await page.locator('#avatar-item-action').click();
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('teum-avatar-v1')).owned.includes(id),ids[0]);
    const purchased = await page.evaluate(() => JSON.parse(localStorage.getItem('teum-avatar-v1')));
    assert.equal(purchased.spent - savedWallet.spent,price);
    assert.ok(Object.values(purchased.equipped).includes(ids[0]));
    assert.deepEqual(errors,[]);
    console.log('Language selection, round and wallet preservation, mobile layout, journey, retired grocery route and retired journal redirect, first reward and outfit purchase passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
