// Mobile shooting flow in the member app. Observe the real source of each
// printed image without changing its rendering or bypassing the wardrobe.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29117';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser,page;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29117,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.addInitScript(()=>{
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   window.prints=[];
   window.crops=[];
   CanvasRenderingContext2D.prototype.drawImage=function(source,...params){
    if(source.dataset?.avatarRenderer&&[288,765,900].includes(this.canvas.width)){
     const {pose,eyeShape,face,body}=source.dataset;
     prints.push({pose,eyeShape,face,body,width:this.canvas.width});
     if(this.canvas.width===900){
      // Measure the actual source before the card mirrors the second model.
      // The raised arm should occupy the outer third, with a clear margin.
      const {width:w,height:h}=source;
      const pixels=source.getContext('2d').getImageData(0,0,w,h).data;
      let margin=w;
      for(let y=Math.floor(h*.24);y<h*.58;y++)for(let x=0;x<w;x++){
       if(pixels[(w*y+x)*4+3]>127)margin=Math.min(margin,pose==='wave'?w-1-x:x);
      }
      crops.push({pose,body,framing:source.dataset.framing,ratio:w/h,margin:margin/w});
     }
    }
    return draw.call(this,source,...params);
   };
  });
  const tap=s=>page.locator(s).first().tap();
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});
  };
  const value=()=>page.evaluate(()=>runway.value);
  const openPhoto=async()=>{
   await tap('#lookbook-open + button');
   await tap('.studio-tools button:nth-of-type(4)');
   await page.waitForSelector('.photo-live[aria-busy=false] canvas');
  };
  const pick=async(tool,id)=>{
   await tap('[data-photo-tool='+tool+']');
   await tap('[data-photo-value='+id+']');
   await page.waitForSelector('.photo-live[aria-busy=false] canvas');
   assert.equal(await page.inputValue('#photo-'+tool),id);
  };
  const dismiss=async()=>{
   await tap('#fitting-sheet [data-dismiss]');
   await page.waitForFunction(()=>!document.querySelector('#fitting-sheet').open&&!history.state?.runwayDialog);
  };
  await page.goto(origin);
  await page.tap('#open-register');
  await page.fill('#user','shooting');
  await page.fill('#pass','test-shoot-111');
  await tap('[value=register]');await tap('#join-accept');
  await page.waitForFunction(()=>window.runway?.value.routine);
  await page.waitForSelector('[data-home-avatar] canvas[data-pose=wave]');
  await shot('greeting');
  await page.goto(origin+'/#avatar');
  await page.waitForSelector('#avatar-stage canvas[data-pose=idle]');
  await tap('#lookbook-open + button');await tap('.studio-tools button');
  await tap('[data-avatar-look="face:wink"]');
  await page.waitForFunction(()=>runway.value.face==='wink');
  await tap('[aria-controls=avatar-eye-shapes]');
  await tap('[data-avatar-look="eyeShape:soft"]');
  await page.waitForFunction(()=>runway.value.eyeShape==='soft');
  await page.waitForSelector('#appearance-art canvas[data-eye-shape=soft][data-face=wink]');
  await dismiss();
  await page.waitForSelector('#avatar-stage canvas[data-eye-shape=soft][data-face=wink]');
  const before=await value();
  await openPhoto();
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[640,360],[844,390]]){
   await page.setViewportSize({width,height});
   await pick('face','surprise');
   await page.waitForSelector('[data-photo-value=surprise] canvas');
   await shot('mood-'+width);
   for(const tool of ['face','camera','pose']){
    if(tool==='camera')await pick('camera','upper');
    if(tool==='pose')await pick('pose','victory');
    await page.waitForSelector('.photo-choices button:last-child canvas');
    if(tool==='camera')await shot('upper-'+width);
    const stats=await page.evaluate(()=>{
     const root=document.querySelector('#fitting-sheet');
     const btns=[...root.querySelectorAll('.photo-tools button,.photo-choices button')];
     const bad=btns.filter(b=>b.offsetWidth<44||b.offsetHeight<44||b.scrollWidth>b.clientWidth+1);
     const scroll=root.querySelector('.sheet-content');
     const capture=document.getElementById('outfit-export-button');
     const r=capture.getBoundingClientRect();
     return {canShoot:r.bottom<=innerHeight+0.5&&capture.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      overflow:Math.max(root.scrollWidth-root.clientWidth,scroll.scrollWidth-scroll.clientWidth),
      small:bad.map(x=>x.textContent),extra:scroll.scrollHeight-scroll.clientHeight};
    });
    console.log(width,tool,stats);
    assert.deepEqual(stats.small,[]);
    assert.equal(stats.overflow,0);
    assert(stats.canShoot,'Photo action out of view at '+width+' / '+tool);
   }
   await shot('pose-'+width);
  }
  await page.setViewportSize({width:390,height:844});
  await pick('camera','full');
  await pick('face','chic');
  const files=new Set();
  for(const pose of ['idle','wave','victory','runway']){
   await pick('pose',pose);
   const source={pose,eyeShape:'soft',face:'chic',body:'female'};
   const read=width=>page.evaluate(w=>prints.filter(p=>p.width===w).at(-1),width);
   assert.deepEqual(await read(288),{...source,width:288});
   await tap('.photo-live');await page.waitForSelector('#photo-enlarged canvas');
   assert.deepEqual(await read(765),{...source,width:765});
   await shot('zoom-'+pose);
   await tap('#photo-enlarged button');
   await tap('#outfit-export-button');await page.waitForSelector('#outfit-export-preview img');
   const report=await page.evaluate(async()=>{
    const image=document.querySelector('#outfit-export-preview img');
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    canvas.getContext('2d').drawImage(image,0,0);
    return [canvas.width,canvas.height,canvas.toDataURL()];
   });
   assert.deepEqual(report.slice(0,2),[900,1200]);
   await tap('#photo-edit');
   assert.equal(await page.inputValue('#photo-pose'),pose);
   files.add(report[2]);
   assert.deepEqual(await read(900),{...source,width:900});
   assert.deepEqual(await value(),before);
  }
  assert.equal(files.size,4);
  await tap('#duo-toggle');await pick('pose','wave');await pick('camera','mirror');
  await page.waitForSelector('.photo-live[aria-busy=false] canvas');
  const duo=await page.evaluate(()=>prints.filter(p=>p.width===288).slice(-2));
  assert.deepEqual(duo.map(p=>p.pose),['wave','wave']);
  await shot('pair');
  await pick('camera','upper');
  for(const pose of ['wave','victory']){
   await pick('pose',pose);
   await tap('.photo-live');await page.waitForSelector('#photo-enlarged canvas');
   await shot('upper-duo-'+pose);
   await tap('#photo-enlarged button');
   await tap('#outfit-export-button');await page.waitForSelector('#outfit-export-preview img');
   const both=await page.evaluate(()=>crops.slice(-2));
   assert.deepEqual(both.map(p=>p.body).sort(),['female','male']);
   for(const crop of both){
    assert.equal(crop.pose,pose);
    assert.equal(crop.framing,'portrait');
    assert(crop.margin>.02&&crop.margin<.24,JSON.stringify(crop));
   }
   await tap('#photo-edit');
  }
  await pick('camera','portrait');
  await tap('#outfit-export-button');await page.waitForSelector('#outfit-export-preview img');
  const lastPair=await page.evaluate(()=>crops.slice(-4));
  for(let i=0;i<2;i++)assert(lastPair[i].ratio>lastPair[i+2].ratio,'Preserve tighter face portrait');
  assert.deepEqual(await value(),before);
  await dismiss();
  await openPhoto();
  assert.equal(await page.inputValue('#photo-face'),'current');
  assert.equal(await page.inputValue('#photo-pose'),'idle');
  await dismiss();
  await page.reload();
  await page.waitForSelector('#avatar-stage canvas[data-eye-shape=soft][data-face=wink][data-pose=idle]');
  assert.deepEqual(await value(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS home, wardrobe, photo tools, upper-body hands, portrait, duo, four distinct PNGs, saved appearance on reload');
 }catch(e){
  if(page&&process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,'shoot-fail.png')});
  throw e;
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
