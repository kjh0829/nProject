// Measure against the moving, dressed body rather than a fixed rectangle.
// A bag may cross the hip but should leave the visible wrist untouched.
const {chromium,webkit}=require('playwright');
const path=require('node:path');

async function inspect(){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter,studioItems}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const bags=studioItems.filter(i=>i.slot==='accessory'&&i.style==='bag');
 if(bags.length!==6)throw Error('Missing bag styles');
 const change=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
 async function frames(body,items,pose,rect,times,skin='peach'){
  const [x,y,width,height]=rect;
  const frame=[528+(x-340)/.6183,1508+(y-1015)/.6183,width/.6183,height/.6183];
  const equipped={...(body==='male'?maleStarter:starterOutfit),...items};
  let rig;
  const canvas=await renderAvatarCanvas({body,skin,equipped},{width,height,pose,frame,fitting:true,onPoseRig:r=>rig=r});
  try{
   const c=canvas.getContext('2d');
   return times.map(t=>{
    rig.draw(gestureSample(pose,t));
    return c.getImageData(0,0,width,height).data;
   });
  }finally{rig.close();canvas.width=canvas.height=0}
 }

 let wrists=0,pins=0;
 for(const body of ['female','male'])for(const pose of ['idle','shoes','wave','runway']){
  const times=[0,.125,.25,.5,.75,1];
  const sample=(accessory,skin)=>frames(body,{accessory},pose,[133,455,110,130],times,skin);
  const hand=await sample(null),dark=await sample(null,'cocoa');
  for(const {id} of bags){
   const worn=await sample(id);
   for(const [index,bare] of hand.entries()){
    let skin=0,hidden=0;
    for(let j=0;j<bare.length;j+=4){
     if(bare[j+3]<=200||change(bare,dark[index],j)<=100)continue;
     skin++;
     if(change(bare,worn[index],j)>45)hidden++;
    }
    if(skin<1000||hidden>2)throw Error('Wrist coverage '+[id,body,pose,times[index],hidden,skin]);
    wrists++;
   }
  }
 }

 // Check the whole stone and drop, including the tip behind a long braid.
 for(const pose of ['wave','victory','runway']){
  const sample=(hair,accessory)=>frames('female',{top:'top-night',hair,accessory},pose,[220,230,244,155],[.2,.5,1]);
  for(const hair of ['hair-chocolate','hair-ribbon','hair-plait','hair-low']){
   const plain=await sample(hair,null),pin=await sample(hair,'starlight-station-jewel');
   for(const [i,data] of pin.entries()){
    let exposed=0;
    for(let j=0;j<data.length;j+=4)if(change(data,plain[i],j)>45)exposed++;
    if(exposed<565)throw Error('Obscured pin '+[hair,pose,i,exposed]);
    pins++;
   }
  }
 }
 return {wrists,pins};
}

(async()=>{
 const root=path.resolve(__dirname,'../docs');
 const browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
 try{
  const page=await browser.newPage({viewport:{width:390,height:680},isMobile:true,hasTouch:true});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://runway.test')return route.abort();
   if(url.pathname==='/')return route.fulfill({body:'<!doctype html>',contentType:'text/html'});
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep))return route.abort();
   return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.goto('https://runway.test/');
  console.log('PASS',await page.evaluate(inspect));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
