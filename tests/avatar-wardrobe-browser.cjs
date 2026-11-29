// Exercise the studio output independently of the original pattern/mesh QA.
const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const engine = process.env.AVATAR_BROWSER || 'chromium';
  const browser = await ({chromium, webkit}[engine]).launch({headless:true});
  try {
    const page = await browser.newPage();
    await page.goto((process.env.AVATAR_BASE_URL || 'http://127.0.0.1:8000/')+'#read');
    const report = await page.evaluate(async () => {
      const {buildAvatarQaPlan} = await import('./avatar-qa.mjs');
      const {avatarItems, skins, faces, starterOutfit} = await import('./avatar-data.mjs');
      const {renderAvatarCanvas} = await import('./avatar-wardrobe-renderer.mjs?v=1');
      const plan = buildAvatarQaPlan();
      const slots = new Map(), headshots = new Set(), capped = new Set();
      async function pixels(look, outfit, extra) {
        const c = await renderAvatarCanvas(look, {outfit, width:176, height:390, ...extra});
        try {
          if (c.dataset.avatarRenderer !== 'studio-canvas-v1') throw Error('Unexpected renderer');
          const p = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          let visible = 0;
          for (let i=3;i<p.length;i+=4) if (p[i]>128) visible++;
          if (visible < 400) throw Error('Empty render '+JSON.stringify(outfit));
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p))).join('.');
        } finally { c.width = c.height = 0; }
      }
      for (const sample of plan.cases) {
        const item = avatarItems.find(i => i.id === sample.isolate);
        const hash = await pixels(sample.look, sample.outfit, item ? {framing:'slot',focusSlot:item.slot} : {});
        if (item) {
          if (!slots.has(item.slot)) slots.set(item.slot,new Set());
          slots.get(item.slot).add(hash);
        }
      }
      for (const skin of skins) for (const face of faces)
        headshots.add(await pixels({skin:skin.id,face:face.id},starterOutfit,{framing:'portrait'}));
      const cuts = avatarItems.filter(i => i.slot === 'hair');
      const hats = [null,...avatarItems.filter(i => i.slot === 'hat').map(i=>i.id)];
      for (const hair of cuts) for (const hat of hats) capped.add(await pixels({},
        {...starterOutfit,hair:hair.id,hat},{framing:'portrait'}));
      return {checked:plan.cases.length, distinct:[...slots.values()].reduce((sum,s)=>sum+s.size,0),
        items:avatarItems.length, faces:headshots.size, hats:capped.size, expectedHats:cuts.length*hats.length};
    });
    assert.equal(report.distinct,report.items);
    assert.equal(report.faces,12);
    assert.equal(report.hats,report.expectedHats);
    console.log(engine+' studio wardrobe PASS',report);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
