const assert=require('node:assert/strict');
const engine=process.env.AVATAR_BROWSER||'chromium';
const base=new URL(process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/');
(async()=>{
 const browser=await require('playwright')[engine].launch();
 try{
  for(const lang of ['ko','en']){
   const p=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(10000);
   base.searchParams.set('lang',lang);
   base.hash='home';
   await p.goto(base.href);
   await p.waitForSelector('body.phone #home .quest-row');
   // Synthetic clears in a private context, with no real player data.
   const cleared=count=>p.evaluate(count=>{
    const records=Object.fromEntries(Array.from({length:count},(_,i)=>[i+1,{score:400,moves:3,stars:2}]));
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
   },count);
   const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const route=async hash=>{
    await p.evaluate(h=>{location.hash=h;},hash);
    await p.waitForFunction(h=>document.body.dataset.view===h.split('?')[0],hash);
    await frame();
   };
   const check=async selectors=>{
    const bad=await p.evaluate(selectors=>{
     const clipped=selectors.filter(s=>{
      const r=document.querySelector(s)?.getBoundingClientRect();
      return !r||!r.width||!r.height||r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1;
     });
     if(scrollX||scrollY||document.documentElement.scrollWidth>innerWidth+1||
         document.documentElement.scrollHeight>innerHeight+1){
       clipped.push(['document',scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
     }
     return clipped;
    },selectors);
    assert.deepEqual(bad,[],lang+' '+JSON.stringify(p.viewportSize())+' '+p.url()+' clipped '+bad);
   };
   const checkZoomGuard=async selector=>{
    const blocked=await p.locator(selector).first().evaluate(el=>
     ['gesturestart','gesturechange','dblclick'].map(type=>
      !el.dispatchEvent(new Event(type,{cancelable:true,bubbles:true}))));
    assert.deepEqual(blocked,[true,true,true],selector);
   };
   const cdp=engine==='chromium'?await p.context().newCDPSession(p):null;
   async function checkBottomRow(level){
    // Swipe left starting near the lower rim. The finger drifts just below
    // the last row, less than the old 22px threshold in either direction.
    const {from,to,initial,expected}=await p.evaluate(async id=>{
     const {applyMove,legalMoves}=await import('./puzzle-core.mjs');
     const board=document.getElementById('puzzle-board');
     const initial=JSON.parse(localStorage.getItem('teum-journey-v1')).slots[id].state;
     const start=initial.board.length-Number(board.dataset.cols);
     const [a,b]=legalMoves(initial.board).find(([i,j])=>i>=start&&j===i+1);
     const {left,bottom}=board.children[b].getBoundingClientRect();
     return {from:{x:Math.round(left)+7,y:Math.round(bottom)-6},to:{x:Math.round(left)-11,y:Math.round(bottom)+5},
       initial,expected:applyMove(initial,b,a).state};
    },level);
    const read=()=>p.evaluate(id=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[id].state,level);
    if(cdp){
     for(const [type,point] of [['touchStart',from],['touchMove',to],['touchEnd',null]]){
      if(type==='touchEnd')await frame();
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{id:1,...point}]:[]});
     }
    }else{
     await p.mouse.move(from.x,from.y);
     await p.mouse.down();
     await p.mouse.move(to.x,to.y);
     await p.mouse.up();
    }
    await p.waitForSelector('#puzzle-hint:enabled');
    assert.deepEqual(await read(),expected,'Last row swipe must resolve exactly once on board '+level);
    await p.tap('#puzzle-undo');
    assert.deepEqual(await read(),initial,'Undo bottom row swap');
   }
   async function pinch(selector){
    if(!cdp)return;
    const {x,y,width,height}=await p.locator(selector).first().boundingBox();
    const center=Math.round(x+width/2),row=Math.round(y+height/2);
    const reach=Math.min(110,center-2,p.viewportSize().width-center-2);
    assert(reach>45);
    for(let d=10;d<=reach;d+=8){
     await cdp.send('Input.dispatchTouchEvent',{type:d===10?'touchStart':'touchMove',
      touchPoints:[{id:1,x:center-d,y:row},{id:2,x:center+d,y:row}]});
     await frame();
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await frame();
    assert.equal(await p.evaluate(()=>visualViewport.scale),1,selector);
   }
   for(const [width,height] of [[360,640],[320,568]]){
    await p.setViewportSize({width,height});
    await frame();
    assert(await p.evaluate(()=>{
     const panel=document.querySelector('.lobby-tasks').getBoundingClientRect();
     const quests=document.querySelector('.quest-list').getBoundingClientRect();
     return document.querySelector('#home .avatar-entry').offsetHeight>=150 &&
      quests.top>=panel.top-1 && quests.bottom<=panel.bottom+1;
    }),'First outfit and all three quests must fit '+lang+' '+width);
    for(const count of [0,4,9,14,19]){
     await cleared(count);
     await route('journey');
     await p.waitForSelector('.journey-node.current[data-level="'+(count+1)+'"]');
     assert(await p.evaluate(()=>{
      const root=document.querySelector('#journey-map'), box=root.getBoundingClientRect();
      const items=root.querySelectorAll('.journey-node b,.node-stars,.guardian-crown,.node-pin,.boss-sample');
      return root.querySelector('.boss-sample') && [...items].every(el=>{
       const r=el.getBoundingClientRect();
       return r.width && r.height && r.left>=box.left-1 && r.right<=box.right+1 &&
        r.top>=box.top-1 && r.bottom<=box.bottom+1;
      });
     }),'Crown, outfit, stars and player must fit '+lang+' '+width+' after '+count+' clears');
     await route('home');
    }
   }
   await cleared(75);
   for(const [width,height] of [[320,568],[390,664],[667,315],[844,390]]){
    await p.setViewportSize({width,height});
    await frame();
    await checkZoomGuard('.avatar-entry');
    if(width===390)await pinch('.avatar-entry');
    await check(['.lobby-main','.lobby-tasks','#star-open']);
    const target=p.locator('#home-prize');
    if(await target.isVisible()){
     await check(['#home-prize']);
     assert(await target.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
     }),'Next outfit must remain tappable above the quest list');
    }
    const hero=await p.locator('#home .avatar-entry').boundingBox();
    await p.locator('.lobby-tasks').evaluate(e=>e.scrollTop=e.scrollHeight);
    await frame();
    assert.deepEqual(await p.locator('#home .avatar-entry').boundingBox(),hero);
    for(const mode of ['journey=2','journey=11','journey=18','journey=101','journey=75','journey=5','quest=3','mode=score']){
     await route('challenge?'+mode);
     await p.waitForSelector('#puzzle-board .puzzle-tile');
     await check(['.play-back','#puzzle-settings','#puzzle-goals','#puzzle-board','#puzzle-hint','#puzzle-undo']);
     if(width===320&&['journey=18','journey=101','journey=75'].includes(mode))await checkBottomRow(Number(mode.split('=')[1]));
     await checkZoomGuard('#puzzle-board');
     await checkZoomGuard('#puzzle-hint');
     if(mode==='journey=101'||mode==='journey=75'){
      const cols=mode==='journey=101'?7:8;
      assert.equal(await p.locator('#puzzle-board .puzzle-tile').count(),8*cols);
      const label=await p.locator('#puzzle-mission').textContent();
      if(mode==='journey=75'){
       assert.match(label,lang==='ko'?/4수 후 덩굴 공격/:/Vine in 4 moves/);
       assert.match(await p.locator('#puzzle-mission').evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient/);
      }
      assert.match(label,lang==='ko'?/1단계/:/Phase 1/);
      assert.match(await p.locator('#puzzle-title').textContent(),cols===7?/25$/:/106$/);
     }
     const board=await p.locator('#puzzle-board').boundingBox();
     const keys=await p.locator('#puzzle-hint').boundingBox();
     assert(board.width>145&&board.height>145);
     assert(board.y+board.height<=keys.y+1||board.x+board.width<=keys.x+1);
     assert.equal(await p.locator('header').first().isVisible(),false);
    }
    await p.tap('#puzzle-settings summary');
    await p.tap('#play-help summary');
    await p.waitForSelector('#play-help[open]');
    await p.tap('#play-menu .sheet-head button');
    if(width===320){
     await route('challenge?quest=3');
     const pair=await p.evaluate(async()=>{
      const {bestHint}=await import('./puzzle-core.mjs');
      return bestHint(JSON.parse(localStorage.getItem('teum-quest-v1-3')).run.state).pair;
     });
     for(const i of pair)await p.tap('[data-puzzle-index="'+i+'"]');
     await p.waitForSelector('#puzzle-hint:enabled');
     await p.tap('#puzzle-settings summary');
     await p.tap('#puzzle-restart');
     await p.waitForSelector('#puzzle-cancel-restart');
     assert(await p.evaluate(()=>{
      const outer=document.querySelector('#puzzle-restart-notice').getBoundingClientRect();
      return document.querySelector('#puzzle-cancel-restart').getBoundingClientRect().bottom<=outer.bottom+1;
     }),'Undo restart must fit inside its notice');
     await p.tap('#puzzle-cancel-restart');
    }
    await p.tap('.play-back');
    await p.waitForSelector('#home .quest-row');
    await p.tap('#star-open');
    await checkZoomGuard('#star-body [data-mode=boss]');
    await p.tap('#star-body [data-mode=boss]');
    await p.waitForSelector('.festival-board');
    await checkZoomGuard('.festival-board');
    await check(['.festival-board','#star-body .gold-btn','#star-close']);
    await p.tap('#star-close');
    await route('journey');
    await checkZoomGuard('#journey-map');
    assert.equal(await p.locator('.journey-node').count(),10);
    await check(['#journey-map','#journey-region-select','.map-info']);
    const selection=await p.locator('#journey-level-preview').boundingBox();
    await p.locator('#journey-map').evaluate(e=>e.scrollTop=e.scrollHeight);
    await frame();
    assert.deepEqual(await p.locator('#journey-level-preview').boundingBox(),selection);
    await check(['.board-preview','#journey-continue','#journey-current']);
    await p.tap('.region-gift summary');
    await p.waitForFunction(()=>{
     const map=document.querySelector('#journey-map'),a=map.getBoundingClientRect();
     const b=document.querySelector('#journey-region-prize').getBoundingClientRect();
     return map.inert&&['left','top','bottom','right'].every(k=>Math.abs(a[k]-b[k])<1);
    });
    await check(['.board-preview','#journey-continue','#journey-current']);
    assert(await p.locator('#journey-continue').evaluate(b=>{
     const r=b.getBoundingClientRect();
     return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),'Start is operable while inspecting prizes');
    await p.tap('.region-gift summary');
    await p.waitForFunction(()=>!document.querySelector('#journey-map').inert&&document.querySelector('.map-info').scrollTop===0);
    const save=()=>p.evaluate(()=>localStorage.getItem('teum-journey-v1'));
    const beforePreview=await save();
    await p.tap('.board-preview');
    await p.waitForSelector('.stage-zoom[open]');
    await check(['.zoom-close','.stage-board','.zoom-play','.stage-zoom .stage-next']);
    if(cdp&&width===390){
     const box=await p.locator('.stage-board').boundingBox();
     for(const fraction of [.8,.6,.4,.2]){
      await cdp.send('Input.dispatchTouchEvent',{type:fraction===.8?'touchStart':'touchMove',
       touchPoints:[{id:1,x:box.x+fraction*box.width,y:box.y+box.height/2}]});
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else await p.tap('.stage-zoom .stage-next');
    await p.waitForSelector('.stage-zoom .journey-locked-note');
    assert.equal(await p.locator('#journey-continue,.zoom-play').count(),0);
    await check(['.stage-zoom .journey-locked-note','.stage-board','.zoom-close']);
    await p.tap('.zoom-close');
    await p.tap('#journey-current');
    assert.equal(await p.getAttribute('#journey-continue','href'),'#challenge?journey=76');
    await p.tap('.journey-node.locked[data-level="77"]');
    assert.equal(await p.locator('#journey-continue').count(),0);
    await p.tap('#journey-current');
    await p.tap('#journey-level-preview .stage-prev');
    await p.waitForSelector('.journey-node.is-selected[data-level="75"]');
    await p.tap('.board-preview');
    await p.waitForSelector('.stage-zoom .guardian');
    assert.equal(await save(),beforePreview);
    await p.tap('.zoom-play');
    await p.waitForSelector('#puzzle-board .guardian');
    await p.tap('.play-back');
    await p.waitForSelector('.journey-node.is-selected[data-level="75"]');
    await p.tap('#journey-current');
    await p.waitForSelector('.journey-node.is-selected[data-level="76"]');
    await route('avatar?view=shop');
    await p.waitForSelector('.avatar-item');
    await checkZoomGuard('.avatar-room');
    if(width===390){
     await pinch('.avatar-room');
     await p.tap('#avatar-zoom');
     await p.waitForSelector('#avatar-zoom-dialog[open]');
     await checkZoomGuard('#avatar-zoom-stage');
     await p.tap('#avatar-zoom-close');
     await route('read?profile=1');
     await checkZoomGuard('#read');
     await route('avatar?view=shop');
     await p.waitForSelector('.avatar-item');
    }
    await check(['.avatar-shopping','.avatar-room']);
    if(width===667){
     await p.locator('#avatar-items .avatar-item').first().tap();
     await p.waitForSelector('#avatar-item-action');
     await check(['#avatar-item-action','#avatar-preview-cancel']);
     assert(await p.evaluate(()=>{
      const bar=document.querySelector('#avatar-item-detail').getBoundingClientRect();
      return document.querySelector('#avatar-item-action').getBoundingClientRect().bottom<=bar.bottom+1;
     }),'Wear button must be visible in landscape');
     await p.tap('#avatar-preview-cancel');
    }
    const room=await p.locator('.avatar-room').boundingBox();
    await p.locator('.avatar-shopping').evaluate(e=>e.scrollTop=e.scrollHeight);
    await frame();
    assert.deepEqual(await p.locator('.avatar-room').boundingBox(),room);
    assert.equal(await p.evaluate(()=>scrollY),0);
    await route('home');
   }
   await p.goto(new URL('about/',base).href);
   await checkZoomGuard('main');
   assert.deepEqual(errors,[]);
   await p.close();
   console.log(engine,lang,'phone portrait, landscape, six board sizes, quests and free play, menus, map, festival and fixed dressing room PASS');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
