// Isolate the studio renderer and local assets. No saved account or service
// is required. BROWSER=webkit uses Playwright's installed WebKit.
const {chromium,webkit}=require('playwright');
const {resolve,sep}=require('node:path');
const assert=require('node:assert/strict');

async function inspect(){
 const {renderAvatarCanvas,prepareAvatarMotion}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter,studioFaces,eyeShapes,studioSkins}=await import('/avatar-data.mjs');
 const {drawFace}=await import('/studio-face.mjs');
 const {palette}=await import('/atelier-color.mjs');
 const scale=3,x0=300,y0=140,w=82*scale,h=80*scale;
 const opt={frame:[528+(x0-340)/.6183,1508+(y0-1015)/.6183,w/scale/.6183,h/scale/.6183],width:w,height:h,zoom:true};
 const px=(x,y)=>(Math.floor((y-y0)*scale)*w+Math.floor((x-x0)*scale))*4;
 const delta=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
 const take=c=>c.getContext('2d').getImageData(0,0,w,h).data;
 const shots=new Set();
 const stats={expressions:0,blinks:0,skin:0,dyes:0};
 const art=document.createElement('canvas');
 art.width=w;art.height=h;
 const ctx=art.getContext('2d',{willReadFrequently:true});
 ctx.setTransform(scale,0,0,scale,-x0*scale,-y0*scale);
 for(const male of [false,true])for(const {id:eyeShape} of eyeShapes)for(const {id:face} of studioFaces){
  const body=male?'male':'female';
  const what=body+'/'+eyeShape+'/'+face;
  const check=(ok,note)=>{if(!ok)throw Error(what+' '+note)};
  const calm=face==='calm',wink=face==='wink';
  const equipped=male?{...maleStarter,hair:'hair-part'}:{...starterOutfit,hair:'hair-blossom'};
  const model={body,face,eyeShape,skin:'peach',equipped,dyes:{eyes:8}};
  const plate=(skin,ink,lids)=>{
   ctx.fillStyle=skin==='cocoa'?'#ac694d':'#ffcfb4';
   ctx.fillRect(x0,y0,w/scale,h/scale);
   drawFace(ctx,male,skin,face,eyeShape,ink,lids);
   return take(art);
  };
  const blue=plate('peach',8),red=plate('peach',5);
  const pigment=[[],[]];
  for(let i=0;i<blue.length;i+=4){
   if(delta(red,blue,i)<55)continue;
   const x=x0+(i/4%w+.5)/scale,y=y0+(Math.floor(i/4/w)+.5)/scale;
   const near=x<350;
   check(near?x>319&&x<335&&y>162&&y<180:x>359&&x<372&&y>168&&y<184,'dye spilled '+[x,y]);
   pigment[near?0:1].push(i);
  }
  for(const [side,marks] of pigment.entries()){
   const shut=calm||wink&&!side;
   check(shut?!marks.length:marks.length>=50,'iris visibility '+[side,marks.length]);
  }
  // The same area must also be covered at a partial blink. Only compare
  // interior pixels, away from subpixel antialiasing at the eyelid.
  const half=plate('peach',8,'half'),halfRed=plate('peach',5,'half');
  const closed=plate('peach',8,'closed'),closedRed=plate('peach',5,'closed');
  check(!closed.some((v,i)=>v!==closedRed[i]),'iris on closed lid');
  if(!calm){
   let fixed=0,occluded=0;
   for(const i of pigment.flat()){
    if(delta(half,halfRed,i)<5)occluded++;
    if(delta(half,halfRed,i)>55&&delta(blue,half,i)<4)fixed++;
   }
   check(fixed>=8&&occluded>10,'iris was squashed during blink '+[fixed,occluded]);
  }
  for(const ink of palette.keys()){
   const next=plate('peach',ink);
   const changed=pigment.flat().filter(i=>delta(next,ink===8?red:blue,i)>12).length;
   check(calm?changed===0:changed>8,'dye missing '+ink);
   stats.dyes++;
  }
  const sample=async extra=>{
   const canvas=await renderAvatarCanvas({...model,...extra},opt);
   try{
    check(canvas.width===w&&canvas.height===h,'unexpected crop');
    check(canvas.dataset.face===face&&canvas.dataset.eyeShape===eyeShape,'incorrect appearance');
    return take(canvas);
   }finally{canvas.width=canvas.height=0;}
  };
  const stable=await sample({});
  shots.add(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',stable))).join(','));
  stats.expressions++;
  // Regression: the old fixed ellipse reached skin below the far lash.
  if(!male&&face==='sparkle'&&eyeShape==='classic'){
   const undyed=await sample({dyes:{}});
   check(delta(undyed,stable,px(365,182))<2,'blue dye below far eye');
   const light=await sample({skin:'porcelain'});
   check(delta(stable,light,px(329,172.67))<3,'skin tint inside near iris');
  }
  const centre=pigment.flat().filter(i=>[i,i+4,i-4,i+w*4,i-w*4].every(j=>delta(blue,red,j)>65));
  check(calm||centre.length>0,'missing iris interior');
  for(const {id:skin} of studioSkins){
   const swatch=await sample({skin});
   const changed=centre.filter(i=>delta(stable,swatch,i)>8);
   check(!changed.length,'tinted iris '+[skin,changed.length,centre.length]);
   stats.skin++;
  }
  // Actual live crop with two different bangs and a pair of spectacles.
  const worn={...model,equipped:{...equipped,hair:male?'hair-cloud':'hair-princess',accessory:'acc-glasses'}};
  const canvas=await renderAvatarCanvas(worn,opt);
  const rest=take(canvas);
  const motion=await prepareAvatarMotion(canvas,worn,opt);
  try{
   check(motion.blink===!calm,'blink state');
   for(const step of [1,2]){
    motion.draw(.44,step);
    const now=take(canvas);
    for(const [x,y] of [[350,170],[354,176],[347,205],[328,149]]){
     check(delta(rest,now,px(x,y))<5,'moved bridge, mouth or forehead '+[step,x,y]);
    }
    for(const [side,marks] of pigment.entries()){
     const moving=marks.filter(i=>delta(rest,now,i)>28);
     if(!calm&&(!wink||side))check(moving.length>=6,'no blink on open eye '+[side,step]);
    }
    if(wink||calm)for(let y=161;y<180;y++)for(let x=317;x<342;x++){
     check(delta(rest,now,px(x,y))<6,'wink reopened');
    }
   }
   motion.restore();
   check(take(canvas).every((v,i)=>v===rest[i]),'failed to restore resting face');
   stats.blinks++;
  }finally{motion.close();canvas.width=canvas.height=0;}
 }
 return {...stats,distinct:shots.size};
}

(async()=>{
 const root=resolve(__dirname,'../docs');
 const browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
 try{
  const p=await browser.newPage();
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://127.0.0.1')return r.abort();
   if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'});
   const path=resolve(root,decodeURIComponent(u.pathname.slice(1)));
   if(!path.startsWith(root+sep))return r.abort();
   return r.fulfill({path,...(path.endsWith('.mjs')?{contentType:'application/javascript'}:{})});
  });
  await p.goto('http://127.0.0.1/');
  const counts=await p.evaluate(inspect);
  assert.deepEqual(counts,{expressions:36,blinks:36,skin:252,dyes:432,distinct:36});
  console.log('Studio face art PASS',counts);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
