// Compare the production foreground α near the lens and at the collar.
// For pendants, freeze the clock at identical joint angles to distinguish
// loose cloth motion from movement of the skull or the hand.
const path=require('node:path');
const {chromium,webkit}=require('playwright');

async function inspect(matrix){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter,studioItems}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const check=(test,why)=>{if(!test)throw Error(why)};
 const frame=(x,y,w,h)=>({frame:[528+(x-340)/.6183,1508+(y-1015)/.6183,w/.6183,h/.6183],
   width:w,height:h,fitting:true});
 const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 const styles=studioItems.filter(i=>i.slot==='hair');
 function look(hair,hat,top,glasses=false){
  const body=styles.find(i=>i.id===hair).body||'female';
  const base=body==='male'?maleStarter:starterOutfit;
  return {body,equipped:{...base,hair,hat,top:top||base.top,accessory:glasses?'acc-glasses':null}};
 }
 async function mask(value){
  const c=document.createElement('canvas');c.width=200;c.height=190;
  const front=c.getContext('2d'),{hair,hat}=value.equipped;
  const art=await renderAvatarCanvas(value,{...frame(240,100,200,190),separate(id,base){
   if(id!==hair&&id!==hair+'_'+hat)return base;
   front.setTransform(base.getTransform());return front;
  }});
  const p=pixels(c);c.width=art.width=0;
  return (left,top,right,bottom)=>{
   let count=0;
   for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    if(p[4*((y-100)*200+x-240)+3]>100)count++;
   }
   return count;
  };
 }
 for(const [hair,hat] of [['hair-hush','hat-beret'],['hair-cloud','hat-cafe']]){
  const bare=await mask(look(hair,hat));
  const worn=await mask(look(hair,hat,null,true));
  const lens=[311,165,344,188];
  check(bare(...lens)>50&&worn(...lens)<3,hair+' covered lens');
  check(worn(302,168,314,186)>10,hair+' lost temple');
  check(bare(264,100,392,117)===worn(264,100,392,117),hair+' shifted crown');
 }
 for(const hair of ['hair-part','hair-wolf']){
  const low=await mask(look(hair,'hat-sprout','m-top-night'));
  const high=await mask(look(hair,'hat-sprout','m-top-stripe'));
  check(low(312,251,368,270)>75&&high(312,251,368,270)===0,hair+' zipper overlap');
  check(high(322,224,356,234)>270&&high(312,242,368,251)>80,hair+' knot or ribbon gone');
 }
 let portraits=0,passes=0;
 for(const {id} of styles){
  if(!matrix&&!['hair-hush','hair-cloud','hair-silver','hair-ronin'].includes(id))continue;
  const art=await renderAvatarCanvas(look(id,'hat-blossom'),
   {framing:'portrait',pose:'victory',width:268,height:400});
  const data=pixels(art);
  let right=0;
  for(let y=30;y<125;y++)for(let x=0;x<art.width;x++){
   if(data[(y*art.width+x)*4+3]>200)right=Math.max(right,x);
  }
  check(right>240&&right<art.width-4,id+' portrait brim at '+right);
  art.width=0;portraits++;
 }
 for(const hair of ['hair-cocoa','hair-part'])for(const hat of ['hat-blossom','hat-starlit']){
  for(const pose of ['wave','victory','runway']){
   let rig;
   const art=await renderAvatarCanvas(look(hair,hat,null,true),
    {...frame(180,0,350,260),pose,onPoseRig:r=>rig=r});
   try{
    const capture=frame=>{rig.draw(frame);return pixels(art)};
    const end=pixels(art),time=gestureSample(pose,.61);
    const still=capture({...time,time:1}),moving=capture(time);
    let pendant=0;
    for(let i=0;i<still.length;i+=4){
     if(Math.abs(still[i]-moving[i])+Math.abs(still[i+3]-moving[i+3])<35)continue;
     const x=(i>>2)%art.width+180,y=Math.floor((i>>2)/art.width);
     check(x>=350&&x<480&&y>83&&y<205,'Crown or lens moved '+[hair,hat,pose,x,y]);
     pendant++;
    }
    check(pendant>30,'Frozen pendant '+[hair,hat,pose,pendant]);
    const restored=capture(gestureSample(pose,1));
    check(restored.every((v,i)=>v===end[i]),'Changed final pose '+[hair,hat,pose]);
    passes++;
   }finally{rig.close();art.width=0}
  }
 }
 return {portraits,passes};
}

(async()=>{
 const root=path.resolve(__dirname,'../docs');
 const browser=await (process.env.BROWSER==='webkit'?webkit.launch():
   chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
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
  console.log('Headwear: clean lenses, collar, portrait and gesture',await page.evaluate(inspect,process.argv.includes('--matrix')));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
