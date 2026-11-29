// Run with the static site served locally. Capture the registered sewing patterns
// before applying the studio pose, including their real openings and transparent edges.
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

(async () => {
  const directory = path.resolve(process.argv[2]);
  const url = process.argv[3] || 'http://127.0.0.1:8000/';
  await fs.mkdir(directory, {recursive:true});
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage();
    await page.goto(new URL('avatar-3d.html', url).href);
    const items = await page.evaluate(async () => {
      const {avatarItems} = await import('./avatar-data.mjs');
      const {avatarLayers} = await import('./avatar-layers.mjs');
      return avatarItems.map(item => ({...item,atlas:avatarLayers[item.id].atlas,source:avatarLayers[item.id].source}));
    });
    await fs.writeFile(path.join(directory,'items.json'), JSON.stringify(items,null,2));
    for (const item of items) {
      const encoded = await page.evaluate(async ({id,slot}) => {
        const {starterOutfit} = await import('./avatar-data.mjs');
        const {renderAvatarCanvas} = await import('./avatar-canvas.mjs');
        const scale = .6183;
        const frame = [528-340/scale,1508-1015/scale,680/scale,1060/scale];
        const c = await renderAvatarCanvas({skin:'peach',face:'smile'}, {
          outfit:{...starterOutfit,[slot]:id},isolate:id,frame,width:680,height:1060,
        });
        const data = c.toDataURL().split(',')[1];
        c.width=c.height=0;
        return data;
      },item);
      await fs.writeFile(path.join(directory,item.id+'.png'),Buffer.from(encoded,'base64'));
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
