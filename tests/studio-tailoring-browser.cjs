// Use the production camera and paired exposures. A thumbnail alone cannot
// detect dye crossing the bib, hidden hood ties or a gap above a shoe.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const {createApp}=await import('../server/main.mjs');
  const origin='http://127.0.0.1:29861';
  const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
  const engine=process.env.BROWSER||'chromium';
  let browser;
  try{
    await new Promise((ok,no)=>server.once('error',no).listen(29861,'127.0.0.1',ok));
    browser=await (engine==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ko-KR'});
    await page.goto(origin+'/');
    const report=await page.evaluate(async()=>{
      const {renderAvatarCanvas}=await import('./avatar-wardrobe-renderer.mjs');
      const {starterOutfit,maleStarter,studioSkins,owns,regularId}=await import('./avatar-data.mjs');
      const {wearables}=await import('./wardrobe-core.mjs');
      const {collectionCut}=await import('./collection-cuts.mjs');
      const {lowerFit}=await import('./avatar-garment-fit.mjs');
      const check=(test,label)=>{if(!test)throw Error(label);};
      const camera=async(male,items,[x,y,w,h],scale,look={},options={})=>{
        const equipped={...(male?maleStarter:starterOutfit),...items};
        const frame=[528+(x-340)/.6183,1508+(y-1015)/.6183,w/.6183,h/.6183];
        const canvas=await renderAvatarCanvas({body:male?'male':'female',equipped,...look},
          {frame,width:w*scale,height:h*scale,highResolution:scale===2,...options});
        for(const [slot,id] of Object.entries(items)){
          check(canvas.querySelector('[data-layer="'+slot+'"]')?.dataset.item===id,'Lost '+id);
        }
        const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
        canvas.width=canvas.height=0;
        return (u,v)=>{
          const k=4*((v-y)*w*scale*scale+(u-x)*scale);
          return data.slice(k,k+4);
        };
      };
      const pins=wearables.filter(i=>i.style==='pin');
      const cuts=new Map(),shoes=new Map();
      let changed=0,pairs=0;
      for(const item of wearables.filter(i=>i.body==='male')){
        const part=item.regular&&collectionCut(item)?.part;
        if(item.slot==='shoes')shoes.set(part||item.plate,item.id);
        if(item.slot!=='bottom')continue;
        const fit=lowerFit(item);
        if(!(fit.crop||fit.flare||fit.gusset))continue;
        check(item.regular===regularId(item.id)&&owns([item.regular],item.id),'Ownership '+item.id);
        cuts.set(part,item);
        changed++;
      }
      for(const scale of [1,2]){
        const chest=[270,260,160,165];
        const plain=await camera(false,{top:'top-mint'},chest,scale);
        for(const pin of pins){
          const worn=await camera(false,{top:'top-mint',accessory:pin.id},chest,scale);
          let metal=0;
          for(let y=270;y<348;y++)for(let x=290;x<391;x++){
            if(String(plain(x,y))===String(worn(x,y)))continue;
            // The left tie slopes rightward from the eyelet at (335,272).
            check(x<333+(y-272)*.4,'Pin crosses hood ties '+[pin.id,x,y]);
            metal++;
          }
          check(metal>200,'Missing pin '+pin.id);
        }
        const overalls={top:'brass-tower-top-theme',bottom:'bottom-overall'};
        const clock=await camera(false,overalls,chest,scale);
        const dyed=await camera(false,overalls,chest,scale,{dyes:{bottom:5}});
        for(let y=386;y<=402;y++)for(let x=409;x<=413;x++){
          const [r,g,b]=clock(x,y);
          check(r>g&&g>b,'Mint fragment '+[x,y]);
          check(String(clock(x,y))===String(dyed(x,y)),'Bib dye on sleeve '+[x,y]);
        }
        check(String(clock(374,390))!==String(dyed(374,390)),'Bib failed to dye');
        const legs=[164,795,282,200];
        for(const [cut,item] of cuts){
          const bottom=item.id,{crop}=lowerFit(item);
          for(const [style,id] of shoes){
            const foot=await camera(true,{bottom,shoes:id},legs,scale);
            for(let y=840;y<=964;y++)for(const x of [227,386]){
              check(foot(x,y)[3]>220,'Open ankle '+[cut,style,scale,x,y]);
            }
            pairs++;
          }
          if(!crop)continue;
          const card=await camera(true,{bottom},legs,scale,{}, {framing:'slot',focusSlot:'bottom'});
          const ankleColors=new Set();
          for(const {id:skin} of studioSkins){
            const plain=await camera(true,{bottom},legs,scale,{skin});
            const dyed=await camera(true,{bottom},legs,scale,{skin,dyes:{bottom:5}});
            for(const x of [228,386]){
              check(card(x,crop-7)[3]>220&&card(x,crop+5)[3]===0,'Cuff thumbnail '+cut);
              check(String(plain(x,899))===String(dyed(x,899)),'Dyed skin '+[skin,cut]);
              check(String(plain(x,815))!==String(dyed(x,815)),'Missing cloth dye '+cut);
            }
            ankleColors.add(String(plain(228,899)));
          }
          check(ankleColors.size===studioSkins.length,'Lost skin tones '+cut);
        }
      }
      return {changed,cuts:cuts.size,shoes:shoes.size,pairs,pins:pins.length,skin:studioSkins.length};
    });
    assert.ok(report.cuts>=8&&report.changed>=19&&report.shoes>=10&&report.pins>=20);
    console.log('Studio tailoring PASS',engine,report);
  } finally {await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
