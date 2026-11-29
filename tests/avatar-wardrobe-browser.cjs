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
      const {renderAvatarCanvas} = await import('./avatar-wardrobe-renderer.mjs?v=2');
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
      // Look through the coat opening. Changing the jeans below the coat hem
      // would also change a full-body hash without ever revealing the waist.
      async function patch(outfit, box, picker=false, skin='peach') {
        const [x,y,w,h] = box, scale=.6183;
        const c=await renderAvatarCanvas({skin},{outfit, frame:[528+(x-340)/scale,
          1508+(y-1015)/scale,w/scale,h/scale],width:w,height:h,
          ...(picker ? {framing:'slot',focusSlot:'bottom'} : {})});
        try { return c.getContext('2d').getImageData(0,0,c.width,c.height).data; }
        finally { c.width=c.height=0; }
      }
      function distance(a,b) {
        let total=0;
        for(let i=0;i<a.length;i+=4) {
          if(a[i+3]<240 || b[i+3]<240) throw Error('Unexpected hole in garment sample');
          total+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
        }
        return total/(a.length*.75);
      }
      const tops=avatarItems.filter(i=>i.slot==='top');
      const bottoms=avatarItems.filter(i=>i.slot==='bottom');
      const waist=[355,510,25,36], lapel=[290,510,14,20];
      const coat={...starterOutfit,top:'top-night',bottom:'bottom-denim'};
      // Reference is the original Blender study, photographed with denim already on.
      const reference=new Image();
      reference.src=new URL('./assets/avatar-studio/coat.webp',location.href);
      await reference.decode();
      const referenceCanvas=document.createElement('canvas');
      referenceCanvas.width=waist[2]; referenceCanvas.height=waist[3];
      const context=referenceCanvas.getContext('2d');
      context.drawImage(reference,...waist,0,0,waist[2],waist[3]);
      const originalDenim=context.getImageData(0,0,waist[2],waist[3]).data;
      if(distance(originalDenim,await patch(coat,waist))>12)
        throw Error('The assembled coat opening no longer shows the reference denim');
      const coatFront=await patch(coat,lapel);
      let garments=0;
      for(const bottom of bottoms) {
        const outfit={...coat,bottom:bottom.id};
        const print=await patch(outfit,waist,true);
        for(const top of tops) {
          const difference=distance(print,await patch({...outfit,top:top.id},waist));
          if(difference>15) throw Error(top.id+' hid '+bottom.id+' at the waist: '+difference);
          garments++;
        }
        if(distance(coatFront,await patch(outfit,lapel))>6) throw Error('Bottom obscured coat front');
      }
      const opening=[373,606,6,8], skirt={...coat,bottom:'bottom-check'};
      if(distance(await patch(skirt,opening),await patch(skirt,opening,false,'cocoa'))<20)
        throw Error('Coat back covered the visible leg below the skirt');
      return {checked:plan.cases.length, garments, expectedGarments:tops.length*bottoms.length, distinct:[...slots.values()].reduce((sum,s)=>sum+s.size,0),
        items:avatarItems.length, faces:headshots.size, hats:capped.size, expectedHats:cuts.length*hats.length};
    });
    assert.equal(report.garments,report.expectedGarments);
    assert.equal(report.distinct,report.items);
    assert.equal(report.faces,12);
    assert.equal(report.hats,report.expectedHats);
    console.log(engine+' studio wardrobe PASS',report);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
