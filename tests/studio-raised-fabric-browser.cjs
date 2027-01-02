// Inspect the moving sleeve in the original garment camera. A connectivity
// check alone cannot catch cloth copied onto skin or a projecting shoulder.
const {chromium}=require('playwright');
const path=require('node:path');

async function inspect(){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const {raisedArm}=await import('/studio-pose-arms.mjs');
 const frame=[528-235/.6183,1508-875/.6183,455/.6183,315/.6183];
 const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
 const coats=['m-top-stripe','m-top-coral','m-top-nocturne','m-rose-silk-top','m-melon-market-gold','m-aurora-top'];
 const capes=['evergreen-couture','rose-gate-couture','shell-bay-couture','shell-bay-couture-theme','kite-field-spotlight','lemon-fair-couture-theme'];
 const cuffs=['ice-crystal-top','moon-bridge-top','prism-light-top','deep-sea-top','meteor-spotlight','lemon-fair-spotlight'];
 let frames=0;
 for(const top of [...coats,...capes,...cuffs])for(const pose of ['wave','victory']){
  const male=top.startsWith('m-'),right=pose==='wave';
  if(male&&!right)continue;
  const base=male?maleStarter:starterOutfit;
  const value={body:male?'male':'female',equipped:{...base,hat:null,accessory:null,top},skin:'peach',dyes:{top:9}};
  let rig;
  const c=await renderAvatarCanvas(value,{pose,frame,width:455,height:315,onPoseRig:r=>{rig=r}});
  try{
   const ctx=c.getContext('2d',{willReadFrequently:true});
   for(const t of [0,.21,.48,.75,1]){
    const motion=gestureSample(pose,t);
    rig.draw(motion);
    const {width,data}=ctx.getImageData(0,0,c.width,c.height);
    const {elbow,wrist}=raisedArm(male,right,motion,base.hair);
    const sin=Math.sin(motion.tilt),cos=Math.cos(motion.tilt);
    function pixel(x,y){
     const a=Math.floor(230+cos*(x-335)-sin*(y-516));
     const b=Math.floor(376+sin*(x-335)+cos*(y-516));
     const p=4*(a+b*width);
     return data.subarray(p,p+4);
    }
    const where=[top,pose,t].join(' ');
    // Track colour down the bone independently of the current arm angle.
    function exposed(fraction,offset=0){
     const [x,y]=elbow;
     const [r,g,b,a]=pixel(x+fraction*(wrist[0]-x)+offset,y+fraction*(wrist[1]-y));
     return a>210&&r>g+18&&g>b+6;
    }
    if(male){
     ensure(pixel(403,264)[3]<80,'Resting shoulder spur '+where);
     for(let x=388;x<416;x++)for(let y=228;y<244;y++)
      ensure(pixel(x,y)[3]<80,'Floating epaulette '+where);
    }else if(capes.includes(top)){
     for(const f of [.04,.12,.28,.49,.72])ensure(exposed(f),'Cape covering forearm '+f+' '+where);
     if(right&&top==='evergreen-couture'){
      for(let y=382;y<409;y++){
       const [r,g,b]=pixel(400,y);
       ensure(!(r>g+30&&g>b+10),'Resting arm next to waist '+where);
      }
     }
    }else{
     ensure(exposed(.83),'Sleeve extends to the wrist '+where);
     // Organza reveals skin along the arm, except for its white wristband.
     ensure(!exposed(top==='deep-sea-top'?.67:.13),'Missing turned sleeve '+where);
     if(top==='ice-crystal-top'){
      // A cuff shorter than the old fixed elbow control point folded back.
      const x=elbow[0]+.36*(wrist[0]-elbow[0]),y=elbow[1]+.36*(wrist[1]-elbow[1]);
      for(let u=19;u<=22;u++)ensure(pixel(x-u,y)[3]<96,'Frost cuff spike '+where);
     }
    }
    frames++;
   }
  }finally{rig?.close();c.width=c.height=0}
 }
 return {coats:coats.length,capes:capes.length,cuffs:cuffs.length,frames};
}
async function main(){
 const root=path.resolve(__dirname,'../docs');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:680},isMobile:true,hasTouch:true});
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='https://runway.test')return r.abort();
   if(u.pathname==='/')return r.fulfill({body:'<!doctype html>',contentType:'text/html'});
   const file=path.resolve(root,'.'+u.pathname);
   if(!file.startsWith(root+path.sep))return r.abort();
   return r.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.goto('https://runway.test/');
  console.log('Raised fabric',await page.evaluate(inspect));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
