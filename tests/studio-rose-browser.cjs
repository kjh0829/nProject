// Exercise the animated and still compositors with the same wardrobe and
// camera. A raised first frame used to flash 6,055 pixels of the silhouette.
const path=require('node:path');
const {chromium}=require('playwright');

async function check(){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const frame=[528-225/.6183,1508-595/.6183,450/.6183,620/.6183];
 const pixels=c=>c.getContext('2d').getImageData(0,195,450,409).data;
 function difference(a,b){
  let changed=0;
  for(let i=3;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>95)changed++;
  return changed;
 }
 const camera={frame,width:450,height:620,fitting:true};
 // In an uncropped static outfit the coat covers the upper satin. Keep
 // that same order where a long open jacket overlaps the free skirt.
 const jacket={body:'female',equipped:{...starterOutfit,top:'ice-crystal-top-theme',bottom:'rose-silk-skirt'}};
 const flat=await renderAvatarCanvas(jacket,{...camera,fitting:false});
 const staged=await renderAvatarCanvas(jacket,camera);
 try{
  const edge=c=>c.getContext('2d').getImageData(135,195,65,45).data;
  const a=edge(flat),b=edge(staged);
  let changed=0;
  for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>35)changed++;
  if(changed>20)throw Error('Satin covers the open jacket '+changed);
 }finally{flat.width=flat.height=staged.width=staged.height=0}
 let samples=0;
 for(const shoes of ['starlight-station-shoe','shoes-canvas']){
  const equipped={...starterOutfit,bottom:'rose-silk-skirt',shoes};
  const model={body:'female',equipped,dyes:shoes==='shoes-canvas'?{bottom:9}:{}};
  const idle=await renderAvatarCanvas(model,camera);
  const rest=pixels(idle);
  idle.width=idle.height=0;
  for(const kind of ['runway','shoes','victory']){
   const options={...camera,pose:kind==='shoes'?'idle':kind};
   let rig;
   const c=await renderAvatarCanvas(model,{...options,onPoseRig:r=>rig=r});
   const still=await renderAvatarCanvas(model,options);
   try{
    const sample=t=>{
     rig.draw(gestureSample(kind,t));
     samples++;
     return pixels(c);
    };
    const start=sample(0);
    if(kind!=='victory'&&difference(rest,start)>5)throw Error('Silk jumps at '+kind+' start');
    const mid=sample(.38),land=sample(.76),end=sample(1);
    // The satin must move over the boot. When the foot stops at .76,
    // the lower lining is still settling, even with no cape or long hair.
    if(kind==='runway'){
     const hem=a=>a.subarray(4*450*165,4*450*330);
     if(difference(hem(start),hem(mid))<500)throw Error('Stationary skirt');
     if(difference(hem(land),hem(end))<30)throw Error('Frozen lining');
    }
    if(difference(end,pixels(still))>5)throw Error('Still differs from '+kind+' end');
    rig.draw();
    if(difference(end,pixels(c))>5)throw Error('Silk moved when animation stopped');
   }finally{rig.close();c.width=c.height=still.width=still.height=0}
  }
 }
 return {samples};
}
async function main(){
 const root=path.resolve(__dirname,'../docs');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  // No network or account data are needed to exercise the production renderer.
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://runway.test')return route.abort();
   if(url.pathname==='/')return route.fulfill({body:'<!doctype html>',contentType:'text/html'});
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep))return route.abort();
   return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.goto('https://runway.test/');
  console.log('Studio satin',await page.evaluate(check));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
