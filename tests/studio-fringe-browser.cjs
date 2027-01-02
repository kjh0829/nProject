// Use the actual gesture plate, then switch to the idle renderer exactly
// where an end could disappear. No account, remote assets or service.
const {chromium,webkit}=require('playwright');
const path=require('node:path');

async function inspect(matrix){
 const {renderAvatarCanvas,prepareAvatarMotion}=await import('/avatar-wardrobe-renderer.mjs');
 const {studioItems,starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const hairs=studioItems.filter(i=>i.slot==='hair');
 const hats=studioItems.filter(i=>i.slot==='hat');
 const view=(x,y,width,height)=>({
  frame:[528+(x-340)/.6183,1508+(y-1015)/.6183,width/.6183,height/.6183],
  width,height,zoom:true,fitting:true
 });
 const stats={victory:0,full:0,crowned:0,peakPixels:0};
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 async function inspectCut(hair,hat,accessory,opts,key){
  const body=hairs.find(h=>h.id===hair).body||'female',male=body==='male';
  const equipped={...(male?maleStarter:starterOutfit),hair,hat,accessory,
   top:male?'m-top-night':'evergreen-couture'};
  const crown=key==='crowned';
  const value={body,equipped,skin:'peach',face:crown?'calm':'smile',dyes:crown?{hair:9,tips:5}:{}};
  const label=[hair,hat,accessory,key].join('/');
  let rig,motion;
  const c=await renderAvatarCanvas(value,{...opts,onPoseRig:r=>rig=r});
  try{
   const ctx=c.getContext('2d',{willReadFrequently:true});
   const read=()=>ctx.getImageData(0,0,c.width,c.height).data;
   const still=read();
   rig.close();
   motion=await prepareAvatarMotion(c,value,opts);
   check(motion.pixels<=1600000,'Unbounded crop '+label);
   stats.peakPixels=Math.max(stats.peakPixels,motion.pixels);
   motion.draw(0,0);
   const start=read();
   for(let k=3;k<still.length;k+=4){
    if(still[k]>192&&start[k]<80)throw Error('Missing silhouette '+label+' at '+((k>>2)%c.width)+','+Math.floor((k>>2)/c.width));
   }
   motion.draw(.42,0);
   if(crown){
    const now=read();
    let count=0;
    for(let k=0;k<still.length;k+=4){
     if(Math.abs(start[k]-now[k])+Math.abs(start[k+1]-now[k+1])+
      Math.abs(start[k+2]-now[k+2])+Math.abs(start[k+3]-now[k+3])<=30)continue;
     const x=166+(k>>2)%c.width,y=60+Math.floor((k>>2)/c.width);
     check(y>=174&&(x<300||x>=383),'Cap or lens moved '+label);
     if(accessory==='acc-glasses')check(y>=193,'Glasses moved '+label);
     if(hat==='hat-beret')check(x>=383||y>=215,'Beret ribbon moved '+label);
     if(hat==='hat-starlit')check(x<383||y>=192,'Book tassel moved '+label);
     count++;
    }
    if(hat==='hat-sprout')check(!count,'Bonnet ribbon moved '+label);
    if(['hair-cocoa','hair-peach'].includes(hair)&&hat!=='hat-sprout'||
      hair==='hair-part'&&!accessory&&['hat-starlit','hat-blossom'].includes(hat))
     check(count>0,'Frozen exposed temple '+label);
   }
   motion.restore();
   check(read().every((v,i)=>still[i]===v),'Still did not return '+label);
   stats[key]++;
  }finally{rig?.close();motion?.close();c.width=c.height=0}
 }
 check(hairs.length>=32&&hats.length>=8,'Incomplete wardrobe');
 const close={...view(100,0,490,490),pose:'victory'};
 for(const {id} of hairs)await inspectCut(id,null,null,close,'victory');
 for(const [hair,hat,accessory] of [['hair-ronin','hat-sprout','acc-bird'],
  ['hair-plait','hat-starlit',null],['hair-wolf',null,null],['hair-peach',null,null]])
  await inspectCut(hair,hat,accessory,{width:560,height:1312,pose:'victory'},'full');
 const portrait={...view(166,60,340,450),pose:'idle'};
 for(const {id:hair,style} of hairs){
  if(matrix?style!=='short'&&hair!=='hair-peach':!['hair-cocoa','hair-peach','hair-part'].includes(hair))continue;
  for(const {id:hat} of hats)await inspectCut(hair,hat,null,portrait,'crowned');
 }
 await inspectCut('hair-peach','hat-beret','acc-glasses',portrait,'crowned');
 return stats;
}

(async()=>{
 const root=path.resolve(__dirname,'../docs');
 const b=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://runway.test')return route.abort();
   if(url.pathname==='/')return route.fulfill({body:'<!doctype html><body>',contentType:'text/html'});
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep))return route.abort();
   return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await p.goto('https://runway.test/');
  console.log('PASS hair transition',await p.evaluate(inspect,process.argv.includes('--matrix')));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
