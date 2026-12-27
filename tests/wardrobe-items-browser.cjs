// Local-only runtime smoke test. Render each exact ID twice (catalog card and
// dressed), alternating normal/zoom within each body/slot/design family.
// With docs served locally, run node tests/wardrobe-items-browser.cjs.
'use strict';
const { chromium } = require('playwright');
const base = new URL(process.env.AVATAR_BASE_URL || 'http://127.0.0.1:8000/');
const harness = new URL('catalog-harness.html',base).href;
const start = Date.now();
(async () => {
 const browser = await chromium.launch({
  headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE_PATH
 });
 const errors = new Set();
 try {
  const page = await browser.newPage({serviceWorkers:'block'});
  page.on('pageerror',e=>errors.add(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.add(r.status()+' '+r.url());});
  page.on('requestfailed',r=>errors.add(r.failure().errorText+' '+r.url()));
  // No home UI, persisted wardrobe, worker caches or outgoing web traffic.
  await page.route('**/*', route=>{
   const url = new URL(route.request().url());
   if(url.origin!==base.origin)return route.abort();
   if(url.href===harness)return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"><body></body></html>'});
   return route.continue();
  });
  await page.goto(harness);
  page.on('console',m=>{if(m.type()==='info')console.error(m.text());});
  const result=await page.evaluate(async()=>{
   const {catalog,wearables,setSlots}=await import('./wardrobe-core.mjs');
   const {starterOutfit,maleStarter,themedItems,itemById}=await import('./avatar-data.mjs');
   const {collectionCut}=await import('./collection-cuts.mjs');
   const {renderAvatarCanvas,clearAvatarTextureCache}=await import('./avatar-wardrobe-renderer.mjs');
   const relevant=i=>setSlots.includes(i.slot);
   const items=new Map(), duplicates=[],missing=[],failed=[],counts={};
   for(const item of wearables.filter(relevant)){
    if(items.has(item.id))duplicates.push(item.id);
    items.set(item.id,item);
   }
   for(const {id,slot,body} of [...catalog,...themedItems].filter(relevant)){
    const actual=itemById(id),entry=items.get(id);
    if(!entry||!actual||entry.body!==body||actual.slot!==slot||actual.body!==body)missing.push(id);
   }
   const jobs=[];
   for(const item of items.values()){
    const body=item.body||'female',slot=item.slot,group=body+'/'+slot;
    const stats=counts[group]??={catalog:0,themed:0,slot1:0,slot2:0,dressed1:0,dressed2:0};
    const index=stats[item.regular?'themed':'catalog']++;
    for(const card of [true,false]){
     const density=1+((index+Number(!card))%2);
     jobs.push({item,body,slot,stats,card,density,mode:(card?'slot':'dressed')+density});
    }
   }
   // Batching normal and zoom jobs avoids evicting the other resolution's
   // atlas on every single job. Assignments alternate for every unique ID.
   jobs.sort((a,b)=>a.density-b.density||a.body.localeCompare(b.body)||a.slot.localeCompare(b.slot)
    ||String(a.item.plate||a.item.base||'').localeCompare(String(b.item.plate||b.item.base||'')));
   const bounds={top:[255,446],bottom:[524,577],shoes:[954,1009]};
   let checked=0,pass=0;
   for(const {item,body,slot,stats,card,density,mode} of jobs){
    let c;
    try {
     const outfit={...(body==='male'?maleStarter:starterOutfit),[slot]:item.id};
     const layers=new Set();
     const size=card?{framing:'slot',focusSlot:slot,thumbnail:true,width:145,height:165}:{width:176,height:390};
     c=await renderAvatarCanvas({body,equipped:outfit},{...size,zoom:density===2,outfit,
      separate(key,ctx){layers.add(key);return ctx;}});
     const marker=c.querySelector('[data-layer="'+slot+'"]')?.dataset.item;
     if(marker!==item.id||c.dataset.avatarRenderer!=='studio-canvas-v1'||c.dataset.body!==body||
       c.dataset.framing!==(card?'slot':'full'))throw Error('Unexpected fallback or framing: '+marker);
     if(item.regular){
      const cut=collectionCut(item);
      if(!cut)throw Error('Missing collection cut');
      for(const key of [cut.part,cut.back].filter(Boolean)){
       if(!layers.has(key))throw Error('Missing design layer '+key);
      }
     }
     const {width:w,height:h}=c;
     const rgba=c.getContext('2d').getImageData(0,0,w,h).data;
     // For a dressed render sample only the chosen garment's height. A
     // visible head alone cannot pass a blank shoe, skirt or shirt.
     const [,y,,fh]=c.dataset.avatarFrame.split(' ').map(Number);
     const [top,end]=card?[0,h]:bounds[slot].map(z=>Math.round(h*((z-1015)/.6183+1508-y)/fh));
     let visible=0;
     for(let i=4*w*top+3;i<4*w*end;i+=4)if(rgba[i]>128)visible++;
     if(visible<Math.max(45,w*(end-top)*.015))throw Error('Empty '+mode+' region ('+visible+' visible pixels)');
     stats[mode]++;pass++;
    }catch(e){failed.push({id:item.id,body,slot,mode,error:String(e.message??e)});}
    finally{if(c)c.width=c.height=0;}
    checked++;
    if(checked%200===0)console.info('Rendered '+checked+'/'+jobs.length+' ('+failed.length+' failed)');
   }
   clearAvatarTextureCache();
   return {unique:items.size,catalog:catalog.filter(relevant).length,themed:themedItems.filter(relevant).length,
    renders:checked,passed:pass,counts,missing,duplicates,failed};
  });
  result.errors=[...errors];
  result.seconds=(Date.now()-start)/1000;
  console.log(JSON.stringify(result,null,2));
  if(!result.unique||result.unique!==result.catalog+result.themed||result.passed!==2*result.unique
    ||result.missing.length||result.duplicates.length||errors.size)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
