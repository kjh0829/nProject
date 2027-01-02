// Compare the actual moving plates to the identical body transform with
// motion time pinned to the photograph. No test-only switches in the painter.
const path=require('node:path');
const {chromium,webkit}=require('playwright');
async function check(matrix){
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const {wearables}=await import('/wardrobe-core.mjs');
 const examples=[
  ['hair-plait',null,null],['hair-ronin','hat-forest','acc-glasses'],
  ['hair-aurora','hat-sprout','acc-bird'],['hair-low',null,'acc-cafe'],
  ['hair-princess','hat-beret','acc-satin'],['hair-silver',null,'acc-glasses'],
  ['hair-ebony','hat-coast','starlight-station-jewel']
 ];
 if(matrix)for(const cut of wearables.filter(i=>i.slot==='hair'&&i.style==='long')){
  if(!examples.some(([id])=>id===cut.id))examples.push([cut.id,null,null]);
 }
 let cases=0,maxPixels=0,extra=0;
 for(const [hair,hat,accessory] of examples){
  const male=wearables.find(c=>c.id===hair).body==='male';
  const equipped={...(male?maleStarter:starterOutfit),hair,hat,accessory,top:male?'m-top-night':'top-night'};
  const value={body:male?'male':'female',face:'smile',equipped,dyes:{hair:2,tips:8}};
  for(const pose of matrix?['victory','wave','runway']:['victory']){
   const key=[hair,hat,accessory,pose].join('/');
   const options={width:560,height:1312,pose,zoom:true,fitting:true};
   let rig;
   const c=await renderAvatarCanvas(value,{...options,onPoseRig:r=>rig=r});
   try{
    const ctx=c.getContext('2d');
    const pixels=()=>ctx.getImageData(0,0,c.width,c.height).data;
    const before=pixels();
    maxPixels=Math.max(maxPixels,rig.pixels);
    // The lower body and two stage plates already account for ~2.2MP.
    // Avoid a full-size surface for every moving lock on a phone.
    const scale=560/(700*.6183);
    extra=Math.max(extra,rig.pixels-2*c.width*c.height-Math.ceil(460*scale)*Math.ceil(866*scale));
    if(extra>580000)throw Error('Oversized head buffers '+key+' '+extra);
    let changed=0;
    for(const t of [.36,.79]){
     const frame=gestureSample(pose,t);
     rig.draw({...frame,time:1});
     const fixed=pixels();
     rig.draw(frame);
     const active=pixels();
     for(let i=0;i<active.length;i+=4){
      const amount=Math.abs(active[i]-fixed[i])+Math.abs(active[i+1]-fixed[i+1])+
       Math.abs(active[i+2]-fixed[i+2])+Math.abs(active[i+3]-fixed[i+3]);
      if(amount<44)continue;
      const y=Math.floor(i/4/c.width)/scale+20;
      if(y<197||y>540)throw Error('Shifted hat, eyes or lower outfit '+key+' at '+y);
      changed++;
     }
    }
    if(changed<15)throw Error('Frozen ends '+key+' '+changed);
    rig.draw();
    if(pixels().some((v,i)=>v!==before[i]))throw Error('Pose did not settle '+key);
    cases++;
   }finally{rig.close();c.width=0}
  }
 }
 return {cases,maxPixels,extra};
}
(async()=>{
 const root=path.resolve(__dirname,'../docs');
 const browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://runway.test')return route.abort();
   if(url.pathname==='/')return route.fulfill({body:'<!doctype html>',contentType:'text/html'});
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep))return route.abort();
   return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.goto('https://runway.test/');
  console.log('PASS hair follow-through and pose recovery',await page.evaluate(check,process.argv.includes('--matrix')));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
