// Worn details must sit on the garment, including while the torso tilts.
// Use real sprites and compare each pose with the same unadorned outfit.
const {chromium,webkit}=require('playwright');
const path=require('node:path');

async function inspect(matrix){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const {wearables}=await import('/wardrobe-core.mjs');
 const pins=wearables.filter(i=>i.slot==='accessory'&&['pin','brooch'].includes(i.style));
 const bags=wearables.filter(i=>i.slot==='accessory'&&i.style==='bag');
 const cape='evergreen-couture',uniform='m-brass-tower-gold',jacket='m-top-night';
 const stats={pins:0,straps:0,perches:0};
 if(pins.length<22||bags.length!==6)throw Error('Missing accessory cuts');
 const left=132,top=192,width=351,height=394;
 const frame=[528+(left-340)/.6183,1508+(top-1015)/.6183,width/.6183,height/.6183];
 const times=matrix?[0,.24,.5,.76,1]:[0,.5,1];
 async function shots(t,hair,accessory,pose,hide=false,skin='peach'){
  const man=t.startsWith('m-');
  const equipped={...(man?maleStarter:starterOutfit),top:t,accessory,hair};
  let rig;
  const separate=hide?(key,base)=>key===accessory?document.createElement('canvas').getContext('2d'):base:undefined;
  const c=await renderAvatarCanvas({body:man?'male':'female',skin,equipped,dyes:{top:7}},
   {frame,width,height,fitting:true,pose,separate,onPoseRig:pose?r=>rig=r:undefined});
  try{
   const ctx=c.getContext('2d');
   return (pose?times:[1]).map(t=>{
    const move=pose?gestureSample(pose,t):{tilt:0};
    if(pose)rig.draw(move);
    const a=Math.cos(move.tilt),b=Math.sin(move.tilt);
    const index=(x,y)=>4*(Math.round(516+b*(x-335)+a*(y-516)-top)*width+Math.round(335+a*(x-335)-b*(y-516)-left));
    return {data:ctx.getImageData(0,0,width,height).data,index};
   });
  }finally{rig?.close();c.width=0}
 }
 const delta=(a,b,i)=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3]);
 function diff(a,b,x,y,w,h){
  let sum=0;
  for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++)if(delta(a.data,b.data,a.index(u,v))>50)sum++;
  return sum;
 }
 const capeHair='hair-ribbon';
 // Take the worn jewel off its plate only, to reveal the cloth underneath.
 // The empty capsule must still carry its leaf, including after an unequip.
 const bare=(await shots(cape,capeHair,null))[0];
 const leafless=(await shots(cape,capeHair,'acc-satin',null,true))[0];
 if(diff(bare,leafless,316,285,54,54)<300)throw Error('Cape leaf was not replaced');
 for(const [t,hair,x,y] of [[cape,capeHair,341,312],[uniform,'hair-wolf',293,353],[jacket,'hair-part',289,340]]){
  const plain=t===cape?leafless:(await shots(t,hair,null))[0];
  for(const {id} of pins){
   if(!matrix&&!['acc-satin','acc-camellia','starlight-station-jewel','ivy-maze-jewel'].includes(id))continue;
   const worn=(await shots(t,hair,id))[0];
   const center=diff(worn,plain,x-29,y-31,58,62);
   if(center<250||diff(worn,plain,219,231,225,171)>center+35)throw Error('Outside lapel '+[t,id,center]);
   stats.pins++;
  }
 }
 if(diff(bare,(await shots(cape,capeHair,null))[0],300,260,95,115))throw Error('Leaf did not return');
 // Other guard rewards include the opposite sash direction. The pin
 // switches sides, while the bag always stays on the near shoulder.
 for(const t of ['m-meteor-gold','m-starlight-station-gold','m-kite-field-gold']){
  const sample=async id=>(await shots(t,'hair-wolf',id))[0];
  const vest=await sample(null),bag=await sample('acc-cafe'),pin=await sample('starlight-station-jewel');
  const x=t==='m-meteor-gold'?293:380;
  if(diff(vest,bag,311,271,89,142)||diff(vest,bag,232,300,36,60)<450||diff(vest,pin,x-22,320,44,74)<390)
   throw Error('Misplaced guard detail '+t);
 }
 for(const pose of ['victory','runway','wave']){
  const wear=(id,skin)=>shots(uniform,'hair-wolf',id,pose,false,skin);
  const plain=await wear(null),dark=await wear(null,'cocoa');
  for(const {id} of bags){
   const pack=await wear(id);
   for(const [i,s] of pack.entries()){
    const label=[id,pose,times[i]];
    if(diff(s,plain[i],311,271,89,142)>0)throw Error('Strap crosses sash '+label);
    for(let y=277;y<=445;y+=7){
     if(diff(s,plain[i],213,y,91,3)<8)throw Error('Gap in shoulder strap '+[label,y]);
    }
    for(let y=452;y<580;y++)for(let x=145;x<235;x++){
     const k=4*((y-top)*width+x-left);
     if(plain[i].data[k+3]>200&&delta(plain[i].data,dark[i].data,k)>100&&delta(s.data,plain[i].data,k)>50)
      throw Error('Covered wrist '+[label,x,y]);
    }
    stats.straps++;
   }
  }
  for(const hair of ['hair-plait',capeHair]){
   const costume=hair===capeHair?cape:'brass-tower-top';
   const plain=await shots(costume,hair,null,pose);
   const birds=await shots(costume,hair,'acc-bird',pose);
   for(const [i,shot] of birds.entries()){
    if(diff(shot,plain[i],207,230,44,58)<600||diff(shot,plain[i],260,292,14,14)<40)
     throw Error('Floating perch '+[hair,pose,times[i]]);
    stats.perches++;
   }
  }
 }
 return stats;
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
  console.log('PASS',await page.evaluate(inspect,process.argv.includes('--matrix')));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
