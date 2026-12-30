// Inspect the actual garment camera, including the cuff binding and the
// space between a moving fist and the widest locks of the victory pose.
const path=require('node:path');
const {chromium}=require('playwright');

async function check(){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const ensure=(ok,message)=>{if(!ok)throw Error(message)};
 const camera=(x,y,w,h)=>({
  width:2*w,height:2*h,highResolution:true,
  frame:[528+(x-340)/.6183,1508+(y-1015)/.6183,w/.6183,h/.6183]
 });
 const navy=(r,g,b)=>r<100&&g<100&&b<155,light=r=>r>190;
 for(const top of ['m-top-night','m-deep-sea-top','m-prism-light-top']){
  const equipped={...maleStarter,top,accessory:null};
  const c=await renderAvatarCanvas({body:'male',equipped},{pose:'wave',...camera(300,220,230,200)});
  try{
   const ctx=c.getContext('2d');
   function area(x,y,w,h,match){
    const {data}=ctx.getImageData((x-300)*2,(y-220)*2,w*2,h*2);
    let count=0;
    for(let i=0;i<data.length;i+=4)
     if(data[i+3]>170&&match(data[i],data[i+1],data[i+2]))count++;
    return count/4;
   }
   if(top==='m-top-night'){
    ensure(area(370,299,24,22,light)>15,'Lost the pocket square');
    ensure(area(405,302,18,20,light)<1,'Copied pocket square inside the lifted sleeve');
    ensure(area(387,257,12,7,navy)<5,'Old shoulder projects above raised arm');
   }else if(top==='m-deep-sea-top'){
    ensure(area(454,320,21,30,navy)>60,'Missing sailor cuff stripe');
    ensure(area(401,264,12,11,navy)>24,'Clipped sailor collar');
   }else{
    ensure(area(399,258,15,19,light)>110,'Clipped prism shoulder panel');
   }
  }finally{c.width=c.height=0}
 }
 let frames=0;
 for(const hair of ['hair-silver','hair-aurora']){
  const equipped={...starterOutfit,hair,hat:'hat-coast',accessory:'acc-glasses',top:'top-nocturne'};
  const options={pose:'victory',...camera(88,8,434,382)};
  let rig;
  const model={body:'female',equipped};
  const c=await renderAvatarCanvas(model,{...options,onPoseRig:r=>{rig=r}});
  try{
   const ctx=c.getContext('2d',{willReadFrequently:true});
   // There must be a complete strip of air between the fist and the
   // nearest curl. Inspect the hand before it rises above that curl.
   for(const t of [0,.08,.15]){
    rig.draw(gestureSample('victory',t));
    const {data,width,height}=ctx.getImageData((200-88)*2,(173-8)*2,48*2,39*2);
    let gap=0,run=0;
    for(let x=0;x<width;x++){
     let clear=true;
     for(let y=0;y<height;y++)if(data[4*(y*width+x)+3]>127){clear=false;break}
     if(x===0||x===width-1)ensure(!clear,'Missing fist or curl');
     run=clear?run+1:0;gap=Math.max(gap,run);
    }
    ensure(gap>=10,'Fist touching '+hair+' at '+t+' ('+gap+')');
    frames++;
   }
   rig.draw(gestureSample('victory',1));
   const still=await renderAvatarCanvas(model,options);
   try{
    const w=230,h=220;
    const a=ctx.getImageData(0,220,w,h).data,b=still.getContext('2d').getImageData(0,220,w,h).data;
    ensure(!a.some((v,i)=>Math.abs(v-b[i])>10),'Fist drifted away from still');
   }finally{still.width=still.height=0}
  }finally{rig?.close();c.width=c.height=0}
 }
 return {menswear:3,frames};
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
  console.log('Studio sleeves',await page.evaluate(check));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
