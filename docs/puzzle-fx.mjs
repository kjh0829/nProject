import {ornament,runwayTrim,runwayMark} from './runway-motifs.mjs';
import {msg} from './locale.mjs';
import {guardianPortrait} from './guardian.mjs';
import {specialBadge} from './tile-art.mjs';
// Include the extremes of a cross or blast under a fixed per-frame budget.
// Sampling the whole list also keeps a nova from lighting just its first rows.
export function spreadTargets(indices,limit){
 if(limit<=0)return [];
 if(indices.length<=limit)return indices;
 if(limit===1)return [indices[indices.length>>1]];
 return Array.from({length:limit},(_,i)=>indices[Math.round(i*(indices.length-1)/(limit-1))]);
}
// Animation samples only. The engine has already resolved the entire move.
// Retain the opening swap, chain celebrations, deliveries, guardian defeat
// and the exact final count even on the engine's longest (40-step) chain.
export function cascadeFrames(frames,quiet){
 if(quiet)return frames.slice(-1);
 if(frames.length<=4)return frames;
 return frames.filter((f,i)=>i<3||[5,8,12].includes(f.combo)||f.bossDown||f.delivered?.length||i===frames.length-1);
}
export function cascadeTiming(frame){
 const n=frame.combo||1;
 const emphasis=frame.bossDown?320:n===12?100:frame.combination||n===5?72:0;
 const fall=n<=2?150-12*(n-1):Math.max(48,106-(n-3)*16);
 const hold=n<=2?(frame.fired?162:120)-11*(n-1):
  Math.max(46,83-(n-3)*12)+(frame.fired?18:0);
 return {hold:hold+emphasis,fall};
}
// Presentation only: no changes to puzzle rules, random sequence or saved state.
export function createPuzzleFX(board,{prefix='',activeView='challenge'}={}) {
  const get=id=>document.getElementById(prefix+id);
  const stage=document.createElement('div');stage.className='puzzle-stage';board.before(stage);stage.append(board);
  const layer=document.createElement('div');layer.className='puzzle-fx';layer.setAttribute('aria-hidden','true');stage.append(layer);
  const collection=document.createElement('div');collection.className='puzzle-collect-fx';collection.setAttribute('aria-hidden','true');stage.append(collection);
  const banner=document.createElement('div');banner.className='puzzle-burst';banner.setAttribute('aria-hidden','true');layer.append(banner);
  const section = board.closest('section');
  const controls = section.querySelector('.puzzle-setting-actions') || section.querySelector('.puzzle-controls');
  const sound = document.createElement('button');
  sound.type = 'button';
  sound.id = prefix + 'puzzle-sound';
  controls.append(sound);
  let enabled = false, context, bannerEpoch = 0;
  const animations = new Set(), timers = new Set();
  const compact=document.documentElement.classList.contains('compact-fx');
  const budget=compact?22:72;
  let particles = 0, look=null;
  function sparkle(point,combo){
    const family=look.full?runwayMark(look.edition).family:null;
    const n=look.full?6:2;
    for(let k=0;k<n&&particles<budget;k++){
      const dot=document.createElement('i');
      dot.className='outfit-sparkle'+(look.full?' complete':'');
      dot.style.left=point.x+'px';dot.style.top=point.y+'px';
      dot.style.color=look.color;
      if(look.full&&k%2===0)dot.innerHTML=ornament(look.edition);
      else dot.textContent=look.symbol;
      layer.append(dot);particles++;
      const angle=family==='fan'?-Math.PI*(.92-.84*k/(n-1)):Math.PI*2*k/n-.7;
      const radius=point.w*(combo>=5?1.65:combo>=3?1.25:1);
      const curl=family==='peel'||family==='rose'||family==='bow';
      const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius;
      const pos=(x,y)=>'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px))';
      const lift=family==='leaf'||family==='sea'?radius*.42:0;
      animate(dot,[
        {transform:'translate(-50%,-50%) scale(.2)'},
        {transform:pos(dx*.58+(curl?dy*.5:0),dy*.58-(curl?dx*.5:lift))+' scale(1.06)',offset:.39},
        {transform:pos(dx,dy+(family==='rose'?radius*.48:0))+' rotate('+(curl?135:35)+'deg) scale(.5)',opacity:0}
      ],{duration:360});
      later(()=>{dot.remove();particles--;},370);
    }
  }
  function constellation(indices,center){
    const points=spreadTargets(indices,compact?6:10).map(center);
    const trail=document.createElementNS('http://www.w3.org/2000/svg','svg');
    trail.classList.add('stellar-thread');
    const line=document.createElementNS(trail.namespaceURI,'polyline');
    line.setAttribute('points',points.map(p=>p.x+','+p.y).join(' '));
    line.setAttribute('pathLength','1');
    trail.append(line);
    layer.append(trail);
    animate(line,[{strokeDasharray:'0 1'},{strokeDasharray:'1 0',offset:.35},{opacity:0}],{duration:220,fill:'forwards'});
    later(()=>trail.remove(),245);
  }
  // Never park a guardian over a tile. A short board gets a corner
  // glint in the frame instead, leaving the target and feedback tappable.
  function cheer(point,width){
    const badge=document.createElement('span');
    const frame=stage.closest('.board-frame');
    const room=frame?stage.getBoundingClientRect().top-frame.getBoundingClientRect().top:0;
    const side=point.x<width/2?'right':'left';
    const feedback=!frame&&section.querySelector('.puzzle-feedback');
    const alongside=feedback&&feedback.clientWidth>=200&&!feedback.querySelector('.puzzle-guide:not([hidden])');
    badge.className=room>=54||alongside?'guardian-cheer':'guardian-rim';
    badge.setAttribute('aria-hidden','true');
    badge.style[side]='3%';
    badge.style.setProperty('--aura',look?.color||'#ffce65');
    if(room>=54||alongside){
      badge.style.width=alongside?'30px':Math.min(room-12,52,width*.15)+'px';
      badge.innerHTML=guardianPortrait(look?.guardian??0);
    }
    (alongside?feedback:stage).append(badge);
    animate(badge,[
      {transform:'translateY(0) rotate(-12deg) scale(.3)',opacity:0},
      {transform:'translateY(-2px) rotate(5deg) scale(1)',opacity:1,offset:.28},
      {transform:'rotate(-4deg) scale(.98)',opacity:1,offset:.66},
      {transform:'scale(.82)',opacity:0}
    ],{duration:570,easing:'ease-out',fill:'forwards'});
    later(()=>badge.remove(),590);
  }
  function flourish(level){
    const trim=runwayTrim(look?.full?look.edition:'starlit',look?.full?look.color:'#e39346');
    trim.classList.add('chain-weave');
    trim.dataset.tier=level>=5?'grand':'first';
    // Use the runway below tall phone layouts. In a tight layout remove
    // the smaller in-board accent as soon as the next tiles begin to fall.
    const frame=stage.closest('.board-frame');
    const rect=stage.getBoundingClientRect();
    const room=frame?frame.getBoundingClientRect().bottom-rect.bottom:0;
    if(room>=60){
      trim.style.maxWidth=Math.floor((room-18)*3)+'px';
      stage.append(trim);
    }else{
      trim.style.maxWidth='96px';
      layer.append(trim);
    }
    later(()=>trim.remove(),520);
  }
  const soundKey = 'teum-puzzle-sound';
  const reduced = () => document.body.classList.contains('gentle')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visible = () => document.body.dataset.view === activeView && !document.hidden;
  const mainBoard = activeView === 'challenge';

  function updateSound(value) {
    enabled = value;
    sound.textContent = enabled ? msg('효과음 켬') : msg('효과음 끔');
    sound.setAttribute('aria-pressed', String(enabled));
    if (!enabled && context) void context.suspend().catch(() => {});
  }

  function prepareAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context ??= new Audio();
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch {}
  }

  try { updateSound(localStorage.getItem(soundKey) === 'on'); }
  catch { updateSound(false); }
  // Enter and pointer gestures unlock audio again after refresh on mobile browsers.
  for (const event of ['pointerup', 'keydown']) {
    board.addEventListener(event, () => { if (enabled) prepareAudio(); });
  }
  window.addEventListener('teum-sound-setting', event => updateSound(event.detail));
  window.addEventListener('storage', event => {
    if (event.key === soundKey || event.key === null) updateSound(event.newValue === 'on');
  });
  function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);}
  function animate(el,frames,options){if(reduced()||!visible()||!el.animate)return null;const a=el.animate(frames,options);animations.add(a);a.finished.catch(()=>{}).finally(()=>animations.delete(a));return a;}
  const specialNotes = {
    phase: [7,16], guardian: [-9,-2], critical: [0,7,14], break: [0,7,12,16],
    color: [4, 7, 12], nova: [4, 7, 12],
    row:[2,9], col:[5,12], cross:[0,7,14], 'wide-cross':[2,9,16], star:[7,12], coin:[12,19], low:[-5,0], bomb: [0, 7], mega: [0, 7], rocket: [7, 12], vortex: [0, 3, 7]
  };

  function playNote(type, frequency, endFrequency, start, volume, decay, stopAfter) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + Math.min(.085, decay * .85));
    gain.gain.setValueAtTime(.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + .004);
    gain.gain.exponentialRampToValueAtTime(.001, start + decay);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + stopAfter);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  function tone(combo = 1, win = false, kind = '', size = 3) {
    if (!enabled || !visible() || !context) return;
    try {
      if (context.state === 'suspended') void context.resume().catch(() => {});
      const start = context.currentTime;
      const root = [0,2,4,7,9,12,14,16,17,19,21,24][Math.min(combo,12)-1]||0;
      if(!win&&[5,8,12].includes(combo)){
        playNote('sine',combo===12?270:215,55,start,.048,.17,.21);
        playNote('sine',1080,1440,start+.07,.018,.11,.14);
      }
      const ordinary = combo >= 3 ? [root, root + 7] : [root];
      const notes = win ? [0, 4, 7, 12] : specialNotes[kind] || ordinary;
      if (!win) {
        const strong = combo >= 3 || kind || size >= 6;
        playNote('sine', 150 + Math.min(size, 20) * 3, 48, start, strong ? .046 : .021, .10, .11);
      }
      for (const [index, step] of notes.entries()) {
        const frequency = 360 * 2 ** ((step+(kind==='star'?root:0)) / 12);
        playNote(win ? 'sine' : 'triangle', frequency * 1.2, frequency,
          start + index * .055, win ? .035 : .026, win ? .15 : .09, .17);
      }
    } catch {}
  }
  sound.addEventListener('click', () => {
    const next = !enabled;
    if (next && !window.AudioContext && !window.webkitAudioContext) {
      sound.textContent = msg('효과음 지원 안 됨');
      sound.disabled = true;
      return;
    }
    window.dispatchEvent(new CustomEvent('teum-sound-setting', {detail: next}));
    try { localStorage.setItem(soundKey, next ? 'on' : 'off'); } catch {}
    if (next) {
      prepareAudio();
      tone();
    }
  });

  async function swap(first, second, valid = true) {
    if (reduced() || !visible()) return;
    const a = board.children[first], b = board.children[second];
    const origin = a.getBoundingClientRect(), target = b.getBoundingClientRect();
    const dx = target.x - origin.x, dy = target.y - origin.y;
    const animations = [a, b].map((tile, index) => {
      const direction = index === 0 ? 1 : -1;
      const move = (fraction, scale = 1) =>
        `translate(${dx * direction * fraction}px, ${dy * direction * fraction}px) scale(${scale})`;
      const frames = valid
        ? [{transform: move(0, .96)}, {transform: move(.94, 1.05), offset: .74}, {transform: move(1)}]
        : [{transform: move(0)}, {transform: move(.84, .95), offset: .45}, {transform: move(0)}];
      return animate(tile, frames, {duration: valid ? 116 : 150, easing: 'cubic-bezier(.22,.75,.3,1)'});
    });
    await Promise.all(animations.map(animation => animation?.finished.catch(() => {})));
  }
  // A label must never cover a playable cell. Reserve the swatch's place
  // only when there is enough space above the rendered grid.
  function placeBanner(){
    if(!mainBoard)return;
    const frame=stage.closest('.board-frame');
    const above=frame&&stage.getBoundingClientRect().top-frame.getBoundingClientRect().top>=62;
    const host=above?stage:section.querySelector('.puzzle-feedback');
    if(host&&host!==banner.parentElement)host.append(banner);
  }
  // Two strands of the bow unwind at the actual blast origin.
  function unwind(point,large){
    for(const side of [-1,1]){
      const strand=document.createElement('i');
      strand.className='silk-strand';
      strand.style.left=point.x+'px';strand.style.top=point.y+'px';
      strand.style.width=point.w*(large?2.55:1.45)+'px';
      layer.append(strand);
      animate(strand,[
        {transform:'scale('+side*.06+',.4)',opacity:0},
        {transform:'rotate('+side*15+'deg) scaleX('+side+')',opacity:1,offset:.34},
        {transform:'translateY(-22px) rotate('+side*-16+'deg) scale('+side*1.12+',.3)',opacity:0}
      ],{duration:400,fill:'forwards'});
      later(()=>strand.remove(),420);
    }
  }
  // Open a pair of embroidered ribbons at the last hit. They live in
  // the non-interactive effects layer so tile coordinates never move.
  function finishGuardian(anchor,bounds){
    const rect=anchor.getBoundingClientRect();
    const seal=document.createElement('span');
    seal.className='guardian-finish';
    seal.style.left=rect.left+rect.width/2-bounds.left+'px';
    seal.style.top=rect.top+rect.height/2-bounds.top+'px';
    seal.style.width=Math.min(bounds.width*.52,rect.width*1.95)+'px';
    seal.textContent='✦';
    layer.append(seal);
    animate(seal,[
      {transform:'translate(-50%,-50%) scale(.25) rotate(-15deg)',opacity:0},
      {transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.32},
      {transform:'translate(-50%,-50%) scale(1.12)',opacity:1,offset:.54},
      {transform:'translate(-50%,-50%) scale(1.38)',opacity:0}
    ],{duration:540,fill:'forwards'});
    later(()=>seal.remove(),560);
  }
  function clear(){stopEncore?.();bannerEpoch++;for(const a of animations)a.cancel();animations.clear();for(const t of timers)clearTimeout(t);timers.clear();particles=0;
    section.querySelectorAll('.guardian-cheer,.guardian-rim,.chain-weave').forEach(el=>el.remove());
    layer.replaceChildren(banner);collection.replaceChildren();banner.textContent='';banner.className='puzzle-burst';stage.classList.remove('is-winning');}
  function particle(x,y,color,k,level=1,direction=k){if(particles>=budget)return;particles++;const dot=document.createElement('i');dot.className='puzzle-particle';dot.style.left=x+'px';dot.style.top=y+'px';dot.style.background=color;dot.style.borderRadius=k%2?'60% 10% 60% 30%':'50%';layer.append(dot);const angle=direction*Math.PI/3,radius=30+Math.min(level,5)*7;animate(dot,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(${Math.cos(angle)*radius-4}px,${Math.sin(angle)*radius+18}px) scale(.2)`,opacity:0}],{duration:430,easing:'ease-out',fill:'forwards'});later(()=>{dot.remove();particles--;},450);}
  async function anticipate(frame){if(reduced()||!visible()||!frame.fired||frame.combo>1)return;const active=[];for(const effect of (frame.effects||[]).slice(0,8)){const tile=board.children[effect.at];if(tile){const a=animate(tile,[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.13)',filter:'brightness(1.2)',offset:.65},{transform:'scale(1.13)',filter:'brightness(1.2)'}],{duration:mainBoard?72:90,easing:'ease-in-out'});if(a)active.push(a.finished.catch(()=>{}));}}await Promise.all(active);}
  function frame(frame,previous){if(!visible())return;const epoch=++bannerEpoch,effects=frame.effects||[],primary=effects[0]?.type||'';tone(frame.combo,false,frame.bossDown?'break':frame.bossHit===2?'critical':frame.bossHit?'guardian':primary,frame.clear.length);
    for(const animation of animations)if(animation.effect?.target===banner)animation.cancel();
    const points = frame.score - (previous?.score || 0);
    const comboText = frame.combo > 1 ? msg("{0}연쇄!", frame.combo) : '';
    const bannerText = mainBoard
      ? frame.bossDown?'★ K.O. ★':frame.combo>=12?'RUNWAY POP! '+comboText:frame.combination || (frame.combo >= 3 ? comboText : '')
      : frame.bonus ? `BONUS! +${points}` : frame.combination ||
        (comboText ? `${comboText} +${points}` : frame.fired ? 'SPECIAL!' : frame.created ? 'SPECIAL READY!' : `+${points}`);
    if(bannerText)placeBanner();
    banner.textContent = bannerText;
    banner.className = bannerText ? 'puzzle-burst show' : 'puzzle-burst';
    banner.dataset.chain = String(Math.min(5, frame.combo));
    if (bannerText) animate(banner, [
      {transform: 'translate(-50%,-2px) scale(.86)', opacity: 0},
      {transform: 'translate(-50%,0) scale(1.05)', opacity: 1, offset: .20},
      {transform: 'translate(-50%,-4px) scale(1)', opacity: 1, offset: .72},
      {transform: 'translate(-50%,-8px) scale(.97)', opacity: 0}
    ], {duration: 480, fill: 'forwards'});
    if(reduced()){later(()=>{if(epoch===bannerEpoch)banner.classList.remove('show');},650);return;}
    const score=get('puzzle-score');animate(score,[{transform:'scale(1)'},{transform:'scale(1.15)',color:'#ffe3a6'},{transform:'scale(1)'}],{duration:300});
    for(const birth of frame.births||[]){const tile=board.children[birth.at];if(!tile)continue;tile.dataset.special=birth.special;specialBadge(tile,birth.special);animate(tile,[{transform:'scale(.85)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:350});}
    if(frame.bossHit){
      const guardian=board.querySelector('.guardian');
      if(guardian){
        if(!reduced()&&guardian.dataset.chapter!=null){
          guardian.querySelector('svg').outerHTML=guardianPortrait(Number(guardian.dataset.chapter),true,true);
        }
        const hp=guardian.querySelector('b');
        const critical=frame.bossHit>1;
        hp.textContent='−'+frame.bossHit;
        // Keep the hit inside the guardian's footprint on dense boards.
        // The meter survives tile repaints and never changes the touch grid.
        const meter=get('puzzle-mission');
        if(meter)animate(meter,[
          {backgroundColor:critical?'#9d4225':'#b72d58',boxShadow:'inset 0 0 0 2px #ffdf92',color:'#fff'},
          {boxShadow:'inset 0 0 0 0 transparent'}
        ],{duration:critical?340:245,easing:'ease-out'});
        animate(guardian,[
          {transform:'scale(1)'},
          {transform:'scale(.82,.9) rotate(-7deg)',filter:'brightness(1.75)',offset:.32},
          {transform:'scale(1,.96) rotate(3deg)',offset:.7},
          {transform:'scale(1)'}
        ],{duration:165,easing:'ease-out'});
      }
    }
    const bounds=stage.getBoundingClientRect(),colors=['#ffb36e','#d4eaa8','#d4c7f7','#a8d9e2','#ffe59b'];
    // Measure each used cell at most once during a burst. Lasers, sparks
    // and area hits often target the same cells between DOM writes.
    const centers=[];
    const center=i=>{
      if(centers[i])return centers[i];
      const r=board.children[i].getBoundingClientRect();
      return centers[i]={x:r.x-bounds.x+r.width/2,y:r.y-bounds.y+r.height/2,w:r.width,h:r.height};
    };
    // Read the cleared cells together before particle writes trigger layout.
    for(const i of frame.clear)center(i);
    if (mainBoard) {
      // A single accent at the impact site. Animate only the overlay, never
      // the board or its input coordinates.
      const blasts=effects.filter(e=>e.type==='bomb'||e.type==='mega');
      for(const e of blasts.slice(0,compact?1:3))unwind(center(e.at),e.type==='mega');
      const anchor=frame.bossHit&&board.querySelector('.guardian-anchor');
      if(frame.bossDown&&anchor)finishGuardian(anchor.querySelector('.guardian')||anchor,bounds);
      if([3,5,8,12].includes(frame.combo)||frame.bossDown){
        if(!frame.bossDown&&(look?.full||frame.combo>=5))flourish(frame.combo);
        const shade=frame.bossDown?'#ff7892':frame.combo>=8?'#74f6ea':'#ffce67';
        const ribbon=document.createElement('i');
        ribbon.className='chain-stitch';
        ribbon.style.color=shade;
        layer.append(ribbon);
        animate(ribbon,[{opacity:0,transform:'scale(.83)'},{opacity:1,offset:.36},{opacity:0,transform:'scale(1.04)'}],{duration:440,easing:'ease-out',fill:'forwards'});
        later(()=>ribbon.remove(),470);
        if(frame.combo===8||frame.combo===12)cheer(center(frame.clear[0]??0),bounds.width);
      }
      if(anchor||(frame.clear.length&&[3,5,8,12].includes(frame.combo))){
        const p=center(frame.bossHit&&anchor?Number(anchor.dataset.puzzleIndex):frame.clear[Math.floor(frame.clear.length/2)]);
        const hit=document.createElement('span');
        hit.className='strike-flare';
        hit.dataset.kind=frame.bossDown?'break':frame.bossHit?'hit':'chain';
        hit.style.left=p.x+(frame.bossHit?p.w/2:0)+'px';
        hit.style.top=p.y+(frame.bossHit?p.h/2:0)+'px';
        const dense=frame.bossHit&&p.w<43;
        hit.style.width=(dense?1.55:frame.bossHit?2.8:2)*p.w+'px';
        if(dense)hit.style.fontSize='20px';
        if(frame.bossHit)hit.textContent=frame.bossDown?'★':'−'+frame.bossHit;
        layer.append(hit);
        animate(hit,[{opacity:0,transform:'translate(-50%,-50%) scale(.3) rotate(-15deg)'},
          {opacity:1,transform:'translate(-50%,-50%) scale(1.05)',offset:.18},
          {opacity:0,transform:'translate(-50%,-65%) scale(1.32) rotate(6deg)'}],
          {duration:dense?210:390,easing:'ease-out',fill:'forwards'});
        later(()=>hit.remove(),dense?230:410);
      }
      if(frame.clear.length&&(frame.combination||frame.combo===5||look?.full&&frame.combo===3)){
        const p=center(frame.clear[Math.floor(frame.clear.length/2)]);
        const count=compact?5:frame.combination?16:10;
        for(let i=0;i<count;i++){
          const dot=document.createElement('b'),a=Math.PI*2*i/count;
          dot.textContent=look?.full?look.symbol:i%2?'✦':'✧';
          dot.style.cssText='position:absolute;pointer-events:none;left:'+p.x+'px;top:'+p.y+'px;font-size:23px;color:'+(i%2&&look?.full?look.color:'#ffe695')+';text-shadow:0 1px 3px #63274b';
          layer.append(dot);
          const radius=p.w*(1.2+i%4*.6);
          animate(dot,[{opacity:0,transform:'translate(-50%,-50%) scale(.1)'},{opacity:1,offset:.2},{opacity:0,transform:'translate('+Math.cos(a)*radius+'px,'+(Math.sin(a)*radius+14)+'px) rotate(145deg)'}],{duration:560,easing:'ease-out',fill:'forwards'});
          later(()=>dot.remove(),580);
        }
      }
      if(look&&frame.clear.length){
        const point=center(frame.clear[Math.floor(frame.clear.length/2)]);
        sparkle(point,frame.combo);
        if(look.full&&runwayMark(look.edition).family==='stars')constellation(frame.clear,center);
        if(look.guardian!=null&&frame.combo===3)cheer(point,bounds.width);
      }
      for (const birth of (frame.births || []).slice(0, 4)) {
        const point = center(birth.at);
        const ring = document.createElement('i');
        ring.className = 'puzzle-birth-ring';
        ring.style.left = point.x + 'px';
        ring.style.top = point.y + 'px';
        ring.style.width = point.w + 'px';
        ring.style.height = point.h + 'px';
        layer.append(ring);
        animate(ring, [
          {transform: 'translate(-50%,-50%) scale(1.65)', opacity: .25},
          {transform: 'translate(-50%,-50%) scale(.54)', opacity: 1, offset: .60},
          {transform: 'translate(-50%,-50%) scale(.95)', opacity: 0}
        ], {duration: 230, easing: 'ease-out', fill: 'forwards'});
        later(() => ring.remove(), 245);
      }
    }
    const collectTime = mainBoard ? 235 : 520;
    if(mainBoard&&frame.collect?.length){
      const streak=document.createElement('i');
      streak.className='thread-flight';
      const start=center(frame.collect[0]),target=get('puzzle-collected').getBoundingClientRect();
      const dx=target.x-bounds.x+target.width/2-start.x,dy=target.y-bounds.y+target.height/2-start.y;
      streak.style.cssText='left:'+start.x+'px;top:'+start.y+'px;width:'+Math.hypot(dx,dy)+'px;rotate:'+Math.atan2(dy,dx)+'rad';
      collection.append(streak);
      animate(streak,[{transform:'scaleX(0)',opacity:1},{transform:'scaleX(1)',offset:.76,opacity:.78},{opacity:0}],{duration:collectTime,fill:'forwards'});
      later(()=>streak.remove(),collectTime+20);
    }
    const destination=get('puzzle-collected')?.getBoundingClientRect();if((frame.collect||frame.clear).length)later(()=>animate(get('puzzle-collected'),[{transform:'scale(1)'},{transform:'scale(1.12)',color:'#ffe1a5'},{transform:'scale(1)'}],{duration:155}),collectTime);
    if(destination){for(const i of (frame.collect||frame.clear.slice(0,3)).slice(0,4)){const p=center(i),dot=document.createElement('i');dot.className='puzzle-collection-spark';if(mainBoard)dot.classList.add('button-spark');dot.style.background=colors[frame.board[i].color];collection.append(dot);const dx=destination.x-bounds.x+destination.width/2,dy=destination.y-bounds.y+destination.height/2;animate(dot,[{transform:`translate(${p.x}px,${p.y}px) scale(1)`,opacity:1},{transform:`translate(${(p.x+dx)/2+25}px,${Math.min(p.y,dy)-25}px) scale(.8)`,opacity:1,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(.2)`,opacity:0}],{duration:collectTime,easing:'ease-in-out',fill:'forwards'});later(()=>dot.remove(),collectTime+20);}}
    const burstBudget=Math.min(frame.combo>=3&&!frame.bossDown?10:compact?16:48,budget-particles);
    const spots=mainBoard?spreadTargets(frame.clear,burstBudget):frame.clear;
    const particleCount=mainBoard
      ? Math.min(frame.combo>=3||frame.fired?5:frame.combo+1,Math.floor(burstBudget/Math.max(1,spots.length)))
      : Math.min(6,3+frame.combo);
    for(const [index,i] of spots.entries()){
      const p=center(i);
      // Rotate the fan at each impact so one shard per tile is still radial.
      const direction=Math.atan2(p.y-bounds.height/2,p.x-bounds.width/2)*3/Math.PI;
      for(let k=0;k<particleCount;k++)particle(p.x,p.y,colors[frame.board[i].color]||'#ffcb84',
        k+index,frame.combo,mainBoard?direction+6*k/particleCount+(index%2)*.45:k);
    }
    let beams=0;
    for(const effect of effects.slice(0,compact?7:16)){const p=center(effect.at),flash=document.createElement('i');flash.className='puzzle-energy '+effect.type;flash.dataset.effect=effect.type;flash.style.left=p.x+'px';flash.style.top=p.y+'px';layer.append(flash);const size=effect.type==='nova'?bounds.width*2:effect.type==='mega'?p.w*5:effect.type==='bomb'?p.w*3: p.w*1.8;flash.style.width=size+'px';flash.style.height=size+'px';animate(flash,[
        {opacity:.72,transform:'translate(-50%,-50%) scale(.08)'},
        {opacity:1,transform:'translate(-50%,-50%) scale(.42)',offset:.17},
        {opacity:0,transform:'translate(-50%,-50%) scale(1)'}
      ],{duration:260,fill:'forwards'});later(()=>flash.remove(),500);
      if(['rocket','link','portal'].includes(effect.type)){for(const target of (effect.targets||[]).slice(0,effect.type==='link'?1:3)){const q=center(effect.type==='link'?(effect.targets||[]).at(-1):target),object=document.createElement('i');object.className='puzzle-traveler '+effect.type;object.textContent=effect.type==='rocket'?'➤':effect.type==='portal'?'◎':'⌁';layer.append(object);animate(object,[{transform:`translate(${p.x}px,${p.y}px) rotate(-30deg) scale(.8)`,opacity:1},{transform:`translate(${(p.x+q.x)/2+20}px,${Math.min(p.y,q.y)-35}px) rotate(20deg) scale(1.3)`,opacity:1,offset:.5},{transform:`translate(${q.x}px,${q.y}px) rotate(75deg) scale(.3)`,opacity:0}],{duration:520,easing:'ease-in-out',fill:'forwards'});later(()=>object.remove(),540);}}
      if(effect.type==='belt'){const points=effect.targets||[];for(let n=0;n<points.length;n++){const at=points[n],next=points[n+1],source=center(at),target=next===undefined?{x:source.x+15,y:source.y}:center(next);animate(board.children[at],[{transform:'translate(0,0)',opacity:1},{transform:`translate(${target.x-source.x}px,${target.y-source.y}px)`,opacity:next===undefined?0:1}],{duration:270,fill:'forwards'});}}
      if(effect.type==='vortex'){const points=effect.targets||[];for(let n=0;n<points.length;n++){const at=points[n];if(frame.clear.includes(at))continue;const source=center(at),target=center(points[(n+1)%points.length]);animate(board.children[at],[{transform:'translate(0,0)'},{transform:`translate(${target.x-source.x}px,${target.y-source.y}px)`}],{duration:300,easing:'ease-in-out',fill:'forwards'});}flash.classList.add('spiral');animate(flash,[{transform:'translate(-50%,-50%) rotate(0) scale(.2)',opacity:.8},{transform:'translate(-50%,-50%) rotate(270deg) scale(1.7)',opacity:0}],{duration:500,fill:'forwards'});}
      const targets=effect.targets||[];
      if(['row','col','cross','wide-cross'].includes(effect.type)){const vertical=effect.type==='col';const axes=effect.type==='row'||effect.type==='col'?[vertical]:[false,true];for(const v of axes){const beam=document.createElement('i');beam.className='puzzle-laser '+(v?'vertical':'horizontal')+(effect.type==='wide-cross'?' wide':'');beam.dataset.effect=effect.type;beam.style.left=(v?p.x:0)+'px';beam.style.top=(v?0:p.y)+'px';layer.append(beam);animate(beam,[{opacity:0,filter:'blur(4px)'},{opacity:1,filter:'blur(0)',offset:.18},{opacity:0,filter:'blur(2px)'}],{duration:250,fill:'forwards'});later(()=>beam.remove(),260);}}
      if(['color','nova','link'].includes(effect.type)){for(const target of (effect.type==='link'?targets.slice(-1):spreadTargets(targets,compact?12:40))){if(beams++>=(compact?12:40))break;const q=center(target),from=mainBoard&&effect.type==='color'?q:p,to=from===q?p:q,dx=to.x-from.x,dy=to.y-from.y,angle=Math.atan2(dy,dx),beam=document.createElement('i');beam.className='puzzle-color-beam';beam.style.left=from.x+'px';beam.style.top=from.y+'px';beam.style.width=Math.hypot(dx,dy)+'px';layer.append(beam);animate(beam,[{transform:`rotate(${angle}rad) scaleX(0)`,opacity:.9},{transform:`rotate(${angle}rad) scaleX(1)`,opacity:.92,offset:.34},{transform:`rotate(${angle}rad) scaleX(1)`,opacity:0}],{duration:260,fill:'forwards'});later(()=>beam.remove(),270);}}
    }
    if(frame.combination||frame.combo>=(mainBoard?3:2)||frame.clear.length>=6){const kick=Math.min(3,1+frame.combo*.4);animate(mainBoard?layer:board,[{transform:'translate(0,0)'},{transform:`translate(${-kick}px,1px)`,offset:.2},{transform:`translate(${kick}px,-1px)`,offset:.5},{transform:'translate(0,0)'}],{duration:130});}
    if(frame.clear.length&&(frame.clear.length>=6||frame.combo>=(mainBoard?3:2))){const pts=frame.clear.map(center),ring=document.createElement('i');ring.className='puzzle-hit-ring';ring.style.left=(pts.reduce((n,p)=>n+p.x,0)/pts.length)+'px';ring.style.top=(pts.reduce((n,p)=>n+p.y,0)/pts.length)+'px';const diameter=Math.min(260,90+frame.clear.length*4);ring.style.width=diameter+'px';ring.style.height=diameter+'px';layer.append(ring);animate(ring,[{transform:'translate(-50%,-50%) scale(.15)',opacity:.65},{transform:'translate(-50%,-50%) scale(1)',opacity:0}],{duration:260,easing:'ease-out',fill:'forwards'});later(()=>ring.remove(),280);}
    if (mainBoard && (frame.combo >= 3 || frame.combination)) {
      animate(stage, [
        {boxShadow: '0 0 0 0 #ffcf7144'},
        {boxShadow: '0 0 0 3px #ffda91cc, 0 0 24px #ffb75f70', offset: .23},
        {boxShadow: '0 0 0 0 #ffcf7100'}
      ], {duration: 300});
    }
    if(frame.cleared>(previous?.cleared||0)){const box=get('puzzle-ice');animate(box,[{color:'#fff',transform:'scale(1.2)'},{color:'#a8d9e2',transform:'scale(1)'}],{duration:350});}
    later(()=>{if(epoch===bannerEpoch)banner.classList.remove('show');},650);
  }
  async function drop(previous){if(!previous||reduced()||!visible())return;const cols=Number(board.dataset.cols)||6;const step=board.children[cols]?.getBoundingClientRect().y-board.children[0]?.getBoundingClientRect().y;if(!step)return;const cleared=new Set(previous.clear),active=[];
    // A rapid cascade may enter the drop earlier than the longest glow.
    if(mainBoard)layer.querySelectorAll('.puzzle-color-beam,.puzzle-laser,.puzzle-energy,.stellar-thread,.chain-weave').forEach(el=>el.remove());
    const fallTime=cascadeTiming(previous).fall;
    if(previous.from){
      previous.from.forEach((from,i)=>{
        if(from===null||from===i)return;
        const dx=from===-1?0:from%cols-i%cols;
        const dy=from===-1?-1:(from/cols|0)-(i/cols|0);
        const a=animate(board.children[i],[{transform:'translate('+dx*step+'px,'+dy*step+'px)',opacity:from===-1?.35:1},{transform:'scale(1.06,.95)',offset:.8},{transform:'scale(1)',opacity:1}],{duration:mainBoard?fallTime:155,easing:'ease-out'});
        if(a)active.push(a.finished.catch(()=>{}));
      });
      await Promise.all(active);return;
    }
    const fall=rows=>{const survivors=rows.filter(r=>!cleared.has(r.i));for(let n=rows.length-1;n>=0;n--){const entry=rows[n],from=survivors.pop(),distance=from?entry.r-from.r:n+1;if(!distance)continue;const a=animate(board.children[entry.i],[{transform:`translateY(${-distance*step}px)`,opacity:from?1:.4},{transform:'translateY(0) scale(1.06,.93)',opacity:1,offset:.79},{transform:'translateY(0)',opacity:1}],{duration:mainBoard?Math.min(128,fallTime):180,easing:'cubic-bezier(.24,.74,.38,1)'});if(a)active.push(a.finished.catch(()=>{}));}};
    for(let c=0;c<6;c++){let rows=[];for(let r=0;r<6;r++){const i=r*6+c;if(previous.boxes?.[i]||previous.chains?.[i]){fall(rows);rows=[];}else rows.push({r,i});}fall(rows);}await Promise.all(active);
  }
  // This is a projection of the saved win. No board changes or additional receipts.
  let stopEncore;
  function encore(moves,stars){
    if(!moves||reduced()||!visible())return;
    const cells=[...board.children].filter(t=>!t.dataset.terrain);
    if(!cells.length)return;
    const skip=document.createElement('button');
    skip.type='button';skip.className='encore-skip';
    skip.textContent=msg('남은 {0}수 · 건너뛰기',moves);
    const fx=document.createElement('div');
    fx.className='encore-layer';fx.setAttribute('aria-hidden','true');
    stage.append(fx,skip);
    const bounds=stage.getBoundingClientRect();
    const tokens=Array.from({length:moves},(_,i)=>{
      const cell=cells[(i*13+7)%cells.length],rect=cell.getBoundingClientRect();
      const token=document.createElement('span');
      token.style.left=rect.left+rect.width/2-bounds.left+'px';
      token.style.top=rect.top+rect.height/2-bounds.top+'px';
      token.textContent=['✦','↔','↕'][i%3];
      fx.append(token);return token;
    });
    return new Promise(done=>{
      const tasks=[];
      const finish=()=>{
        tasks.forEach(clearTimeout);skip.remove();fx.remove();
        stopEncore=null;done();
      };
      stopEncore=finish;
      skip.onclick=finish;
      fx.onclick=finish;
      const waves=Math.min(6,moves);
      for(let n=0;n<waves;n++)tasks.push(setTimeout(()=>{
        tone(n+1,false,'cross');
        for(let i=n;i<moves;i+=waves){
          const token=tokens[i];
          token.classList.add('bursting');
          token.style.setProperty('--ray',((i%3)*45)+'deg');
        }
      },240+n*115));
      tasks.push(setTimeout(finish,490+waves*115));
    });
  }
  function chime(stars,paid){
    if(!visible()||reduced())return;
    for(let i=0;i<stars;i++)later(()=>tone(i+2,false,'star'),160+i*165);
    if(paid)later(()=>{
      if(!visible())return;
      tone(4,false,'coin');
      const coins=document.querySelector('.player-coins');
      coins?.animate?.([{transform:'scale(1)'},{transform:'scale(1.22)',color:'#e6981f'},{transform:'scale(1)'}],{duration:450});
      const source=get('puzzle-avatar-reward'),dialog=source.closest('dialog[open]');
      if(!dialog||!coins?.offsetWidth)return;
      const start=source.getBoundingClientRect();
      for(let n=0;n<5;n++){
        const dot=document.createElement('i');
        dot.className='reward-coin';dot.textContent='★';dot.setAttribute('aria-hidden','true');
        dialog.append(dot);
        const animation=animate(dot,[{transform:'translate(0,0)',opacity:0},{transform:'translate('+(n-2)*20+'px,-18px)',opacity:1,offset:.35},{transform:'translate(0,-62px)',opacity:0}],{duration:520,delay:45*n});
        animation?.finished.catch(()=>{}).finally(()=>dot.remove());
        dot.style.top=Math.max(46,start.top-dialog.getBoundingClientRect().top+30)+'px';
      }
    },220+stars*165);
  }
  function win(label='STAGE CLEAR!'){if(!visible())return;if(mainBoard)animate(get('puzzle-collected'),[{transform:'scale(1)'},{transform:'scale(1.16)',color:'#ffdb8c'},{transform:'scale(1)'}],{duration:290});for(const a of animations)if(a.effect?.target===banner)a.cancel();const epoch=++bannerEpoch;tone(1,true);stage.classList.add('is-winning');placeBanner();banner.textContent=label;banner.className='puzzle-burst show';if(!reduced()){const rect=stage.getBoundingClientRect();for(let i=0;i<24;i++)particle(rect.width*(.15+Math.random()*.7),rect.height*.35,['#ffb36e','#d4eaa8','#d4c7f7'][i%3],i);}later(()=>{if(epoch===bannerEpoch){banner.classList.remove('show');stage.classList.remove('is-winning');}},1400);}
  window.addEventListener('hashchange',()=>{clear();if(!visible()&&context)void context.suspend().catch(()=>{});});document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if(context)void context.suspend().catch(()=>{});}});
  function impact(left,finish){
    if(!visible()||reduced())return;
    if(!finish&&left<=3)tone(1,false,'low');
    if(enabled&&navigator.vibrate&&document.hasFocus()){
      try{navigator.vibrate(finish?22:9);}catch{}
    }
  }
  return {setLook:value=>{look=value;},frame,drop,win,clear,anticipate,swap,encore,chime,impact,phase:()=>tone(1,false,'phase')};
}
