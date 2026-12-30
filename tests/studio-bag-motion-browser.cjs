// Check strap contact, wrist clearance and the rigid satchel bodies at both
// extremes of the animation, including the original photographed post bag.
const {chromium,webkit}=require('playwright');
const path=require('node:path');

async function check(){
 const {accessoryCuts,drawAccessory,drawSatchel}=await import('/studio-accessories.mjs');
 const bags=['acc-bag',...Object.keys(accessoryCuts).filter(key=>key.startsWith('acc-'))];
 const root='/assets/studio-wardrobe/';
 const [file,x,y,sx,sy,w,h]=(await (await fetch(root+'manifest.json')).json())['acc-bag'];
 const image=new Image();
 image.src=root+file;await image.decode();
 const sheet=document.createElement('canvas');
 sheet.width=w;sheet.height=h;
 sheet.getContext('2d').drawImage(image,sx,sy,w,h,0,0,w,h);
 const canvas=document.createElement('canvas');
 canvas.width=278;canvas.height=398;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const left=155,top=208;
 ctx.translate(-left,-top);
 function draw(id,male,motion,card=false){
  ctx.clearRect(left,top,canvas.width,canvas.height);
  if(id==='acc-bag')drawSatchel(ctx,sheet,x,y,w,h,male,motion);
  else drawAccessory(ctx,id,male,card,motion);
  return ctx.getImageData(0,0,canvas.width,canvas.height).data;
 }
 const poses=[
  {pose:'wave',tilt:-.044,wave:-1},{pose:'wave',tilt:-.044,wave:1},
  {pose:'victory',tilt:.04,joy:.4},{pose:'victory',tilt:.071,joy:1},
  {pose:'runway',tilt:-.015,step:.5},{pose:'runway',tilt:-.029,step:1}
 ];
 function row(data,y){
  const xs=[];
  for(let x=0;x<canvas.width;x++)if(data[4*((y-top)*canvas.width+x)+3]>100)xs.push(left+x);
  return xs;
 }
 let views=0;
 for(const male of [false,true])for(const id of bags){
  const base=draw(id,male);
  const card=draw(id,male,null,true);
  if(draw(id,male,{pose:'idle',tilt:0}).some((p,i)=>p!==base[i]))throw Error('Resting bag shifted '+id);
  for(const motion of poses){
   const {pose}=motion,label=[id,male,pose].join(' ');
   if(id!=='acc-bag'&&draw(id,male,motion,true).some((p,i)=>p!==card[i]))throw Error('Posed card '+label);
   const next=draw(id,male,motion);
   // Shoulder in local torso coordinates, before the camera inclines.
   const initial=row(base,284),held=row(next,284);
   if(held.length<9||held[0]!==initial[0]||held.at(-1)!==initial.at(-1))throw Error('Loose shoulder '+label);
   let last=held;
   for(let y=285;y<470;y++){
    const current=row(next,y);
    if(current.length<7||current[0]>last.at(-1)||current.at(-1)<last[0])throw Error('Open strap '+label+' at '+y);
    last=current;
   }
   if(pose==='wave'){
    for(let y=495;y<548;y++)if(row(next,y)[0]<(male?211:203))throw Error('Obscured wrist '+label+' at '+y);
   }
   let changed=0;
   for(let j=4*(468-top)*canvas.width;j<next.length;j+=4)if(Math.abs(next[j]-base[j])>12)changed++;
   if(changed<180)throw Error('Fixed bag '+label);
   views++;
  }
 }
 // A moving avatar composites its hair over a transparent foreground
 // plate. If the shoulder mask is applied to that empty plate instead of
 // the jacket, the loop above the buckle disappears during the gesture.
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const width=434,height=421;
 const frame=[528-230/.6183,1508-815/.6183,width/.6183,height/.6183];
 let fittings=0;
 for(const male of [false,true])for(const pose of ['wave','victory']){
  const equipped={...(male?maleStarter:starterOutfit),top:male?'m-top-night':'top-night'};
  async function sample(accessory,onPoseRig){
   const value={body:male?'male':'female',equipped:{...equipped,accessory}};
   let rig;
   const c=await renderAvatarCanvas(value,{width,height,pose,frame,onPoseRig:onPoseRig?r=>rig=r:undefined});
   try{
    const ctx=c.getContext('2d');
    if(onPoseRig){
     if(!rig)throw Error('Missing pose replay');
     const region=()=>ctx.getImageData(75,238,180,152).data;
     const initial=region();
     rig.draw(gestureSample(pose,pose==='wave'?.5:.2));
     if(!region().some((p,i)=>Math.abs(initial[i]-p)>36))throw Error('No movement at hip');
     rig.draw();
    }
    return ctx.getImageData(230,36,99,43).data;
   }finally{rig?.close();c.width=c.height=0}
  }
  const bare=await sample(null);
  function strapCount(data){
   let count=0;
   for(let j=0;j<data.length;j+=4){
    const delta=k=>Math.abs(bare[j+k]-data[j+k]);
    if(delta(0)+delta(1)+delta(2)>40)count++;
   }
   return count;
  }
  for(const id of ['acc-forest','acc-bag']){
   const still=strapCount(await sample(id)),live=strapCount(await sample(id,true));
   if(still<140||Math.abs(still-live)>32)throw Error('Missing live shoulder '+[id,male,pose,still,live]);
   fittings++;
  }
 }
 // Compare the fitted accessory with the same moving pixels underneath.
 // The crops are in studio coordinates, before the atlas transform.
 async function layers(equipped,pose,[x,y,width,height],times,skin='peach'){
  const frame=[528+(x-340)/.6183,1508+(y-1015)/.6183,width/.6183,height/.6183];
  let rig;
  const value={body:'female',skin,equipped:{...starterOutfit,...equipped}};
  const c=await renderAvatarCanvas(value,{width,height,frame,pose,onPoseRig:r=>rig=r});
  try{
   const ctx=c.getContext('2d');
   return times.map(t=>{
    rig.draw(gestureSample(pose,t));
    return ctx.getImageData(0,0,width,height).data;
   });
  }finally{rig?.close();c.width=c.height=0}
 }
 const colourChange=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
 let wrists=0,pins=0;
 for(const [top,bottom,accessory] of [
  ['meteor-gold-theme','kite-field-skirt','acc-forest'],
  ['lemon-fair-top-theme','rose-gate-skirt','acc-cafe']
 ]){
  const times=[0,.2,.5,1];
  const sample=(id,skin)=>layers({top,bottom,accessory:id},'runway',[133,492,90,90],times,skin);
  // Vary only the skin tone to locate the actual fingers in each frame.
  const bare=await sample(null),shadow=await sample(null,'cocoa'),packed=await sample(accessory);
  for(const [t,hand] of bare.entries()){
   let area=0;
   for(let i=0;i<hand.length;i+=4){
    if(hand[i+3]<200||colourChange(hand,shadow[t],i)<100)continue;
    area++;
    if(colourChange(hand,packed[t],i)>45)throw Error('Bag covers hand '+[accessory,times[t]]);
   }
   if(area<1000)throw Error('Missing hand '+accessory);
   wrists++;
  }
 }
 for(const pose of ['wave','victory','runway'])for(const hair of ['hair-moon','hair-plait']){
  const sample=accessory=>layers({top:'top-mint',hair,accessory},pose,[190,200,240,260],[.2,1]);
  const bare=await sample(null);
  for(const id of ['acc-satin','starlight-station-jewel']){
   const worn=await sample(id);
   for(const [t,view] of worn.entries()){
    let area=0;
    for(let i=0;i<view.length;i+=4){
     if(colourChange(view,bare[t],i)<45)continue;
     if(i>=4*240*(371-200))throw Error('Pin reaches hoodie pocket '+[pose,hair,id]);
     area++;
    }
    if(area<(id==='acc-satin'?1300:590))throw Error('Pin hidden by hair '+[pose,hair,id]);
    pins++;
   }
  }
 }
 return {bags:bags.length,views,fittings,wrists,pins};
}
async function main(){
 const root=path.resolve(__dirname,'../docs');
 const browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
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
  console.log(JSON.stringify(await page.evaluate(check)));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
