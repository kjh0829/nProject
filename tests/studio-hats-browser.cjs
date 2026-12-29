// Follow the production render path for both the fitted exposures and
// individually painted parts. No account, purchase or disk wallet is needed.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');

async function checkStudio(){
 const {studioItems,starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {renderAvatarCanvas,prepareAvatarMotion}=await import('/avatar-wardrobe-renderer.mjs');
 const {palette}=await import('/atelier-color.mjs');
 const {hatCuts}=await import('/studio-hats.mjs');
 const cuts=studioItems.filter(i=>i.slot==='hair');
 const hats=studioItems.filter(i=>i.slot==='hat');
 const counts={female:0,male:0,cards:0,tips:0,fittings:0,brims:0};
 const issues=[];
 const check=(condition,why)=>{if(!condition)issues.push(why)};
 const signature=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join(',');
 const mint=9,cherry=5;

 async function render(cut,hat,dyes,size=192,hd=false){
  const body=cut.body||'female';
  const equipped={...(body==='male'?maleStarter:starterOutfit),hair:cut.id,hat};
  const canvas=await renderAvatarCanvas({body,equipped,dyes},{
   width:size,height:size,framing:'slot',focusSlot:hat?'hat':'hair',thumbnail:!hd,highResolution:hd
  });
  try{
   for(const id of [cut.id,hat].filter(Boolean)){
    check(canvas.querySelector('[data-item="'+id+'"]'),'Missing '+id);
   }
   const {width,height}=canvas;
   const data=canvas.getContext('2d').getImageData(0,0,width,height).data;
   // Convert the real crop back to the studio coordinates used by the
   // fitting tools. Test changes in the crop as well as changes in the art.
   const [u,v,w,h]=canvas.dataset.avatarFrame.split(' ').map(Number);
   const left=340+(u-528)*.6183,top=1015+(v-1508)*.6183;
   const scale=width/(w*.6183);
   const pixel=(x,y)=>4*(Math.round((y-top)*scale)*width+Math.round((x-left)*scale));
   return {data,pixel,left,top,right:left+w*.6183,bottom:top+h*.6183};
  }finally{canvas.width=canvas.height=0}
 }

 function changed(a,b){
  let n=0;
  for(let i=0;i<a.length;i+=4){
   if(a[i+3]<128)continue;
   if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45)n++;
  }
  return n;
 }
 async function hairCards(cut){
  const tones=new Set();
  let dark,bright;
  for(let hair=0;hair<palette.length;hair++){
   const {data}=await render(cut,null,{hair});
   tones.add(await signature(data));
   if(hair===0)dark=data;
   if(hair===mint)bright=data;
   counts.cards++;
  }
  check(tones.size===palette.length,cut.id+' duplicate hair swatch');
  check(changed(dark,bright)>100,cut.id+' root dye not visible');
  const ends=await render(cut,null,{hair:mint,tips:cherry,fade:1});
  check(changed(ends.data,bright)>20,cut.id+' tip dye not visible');
  counts.tips++;
 }

 async function fittings(cut,scale){
  const seen=new Set();
  for(const {id:hat} of hats){
   const name=cut.id+'/'+hat+' '+scale+'x';
   const shot=await render(cut,hat,{hair:mint,tips:cherry},270*scale,scale===2);
   const {data,pixel}=shot;
   seen.add(await signature(data));
   const [x,y,w,h]=hatCuts[hat].frame;
   check(x>shot.left&&y>shot.top&&x+w<shot.right&&y+h<shot.bottom,name+' clipped hat or ribbon');
   let holes=0,crown=0,leaks=0;
   for(let row=16;row<=193;row++)for(let col=211;col<=455;col++){
    const i=pixel(col,row),alpha=data[i+3];
    if(row>=128&&col>=309&&col<=366&&alpha<160)holes++;
    if(alpha<100)continue;
    if(row<110)crown++;
    // The old high part leaked a thin dyed triangle just above the left
    // edge of the pointed hat. The brim dips here, below the other crowns.
    const brim=hat==='hat-wizard'&&col>=263&&col<=297&&row<=129;
    if((row<110||brim)&&data[i+1]-data[i]>40&&data[i+2]-data[i]>27)leaks++;
   }
   check(!holes,name+' gap at forehead or face: '+holes);
   check(crown>250,name+' missing crown');
   check(!leaks,name+' hair visible above hat: '+leaks);
   if(hat==='hat-wizard')counts.brims++;
   if(scale===1){
    // Compare two dyes at identical density, including both the original
    // WebP fabric and the top decoration of the three new vector shapes.
    const plain=await render(cut,hat,{hair:0},270);
    check(changed(data,plain.data)>30,name+' no visible dyed hair');
    let tint=0;
    for(let row=20;row<=117;row++)for(let col=240;col<=420;col++){
     const i=pixel(col,row);
     if(data[i+3]<230)continue;
     if(Math.abs(data[i]-plain.data[i])+Math.abs(data[i+1]-plain.data[i+1])+Math.abs(data[i+2]-plain.data[i+2])>12)tint++;
    }
    check(!tint,name+' dye changed the hat: '+tint);
   }
   counts.fittings++;
  }
  check(seen.size===hats.length,cut.id+' duplicate hat at '+scale+'x');
 }
 // The shop shows one face scale across all lengths. Compare equally
 // dyed 64px cards and repeat the comparison with the same beret.
 for(const body of ['female','male'])for(const hat of [null,'hat-beret']){
  const prior=[];
  for(const cut of cuts.filter(c=>(c.body||'female')===body)){
   const shot=await render(cut,hat,{hair:0},64);
   for(const [id,other] of prior){
    check(shot.left===other.left&&shot.top===other.top&&shot.right===other.right&&shot.bottom===other.bottom,'Mismatched crop '+cut.id);
    check(changed(shot.data,other.data)>12,'Indistinguishable at 64px: '+[cut.id,id,hat]);
   }
   prior.push([cut.id,shot]);
  }
 }
 // The bird is a separate foreground layer when a braid swings. Include
 // the gold clasp in that buffer and restore the still exactly on close.
 for(const hair of ['hair-plait','hair-aurora','hair-ronin']){
  const body=cuts.find(c=>c.id===hair).body||'female';
  const equipped={...(body==='male'?maleStarter:starterOutfit),hair,hat:'hat-blossom',accessory:'acc-bird'};
  const value={body,equipped,dyes:{hair:9,tips:5,fade:2}},options={width:304,height:712};
  const c=await renderAvatarCanvas(value,options);
  const original=c.toDataURL();
  const motion=await prepareAvatarMotion(c,value,options);
  try{
   motion.draw(1,2);
   check(original!==c.toDataURL(),'No blink '+hair);
   motion.restore();
   check(original===c.toDataURL(),'Resting frame changed '+hair);
  }finally{motion.close();c.width=c.height=0}
 }
 for(const cut of cuts){
  counts[cut.body||'female']++;
  await hairCards(cut);
  await fittings(cut,1);
  await fittings(cut,2);
 }
 return {counts,issues};
}

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=Number(process.env.HATS_PORT||39322),origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ko-KR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);
  const {counts,issues}=await page.evaluate(checkStudio);
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
  assert.deepEqual(counts,{female:22,male:10,cards:384,tips:32,fittings:512,brims:64});
  console.log('Studio hats',counts);
 }finally{await browser?.close();app.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
