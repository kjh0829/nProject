import {pieceArt} from './soft-graphics.mjs';
import {specialMarks} from './puzzle-specials.mjs';
import {guardianArt} from './guardian.mjs';
import {grid} from './puzzle-grid.mjs';

const tileSymbols={
 gift:'<rect x="8" y="17" width="32" height="26" rx="4" fill="#ee4676"/><rect x="5" y="12" width="38" height="10" rx="3" fill="#ff84a3"/><path d="M24 12V43M24 13Q4 14 12 5Q19 1 24 13Q39 -3 38 9Q38 15 24 13" fill="none" stroke="#ffe494" stroke-width="5"/>',
 box:'<rect x="3" y="3" width="42" height="42" rx="5" fill="#a6592f" stroke="#623427" stroke-width="3"/><path d="M6 17h36M6 31h36" stroke="#703b24" stroke-width="3"/><path d="M7 7L41 41M41 7L7 41" stroke="#ea9c56" stroke-width="6"/><rect x="5" y="5" width="38" height="38" rx="3" fill="none" stroke="#ffcf7d" stroke-width="5"/>',
 vine:'<path d="M10 43C39 29 4 12 39 5" fill="none" stroke="#eee782" stroke-width="5"/><path d="M21 34Q19 13 3 18Q1 34 21 34M22 24Q43 27 44 10Q22 8 22 24" fill="#529747" stroke="#98df66" stroke-width="2"/>'
};

// Render the same symbols for live buttons and read-only map previews.
export function decorateTile(b,t,i,config,ice,weak,damage){
  const {cols,mid,size}=grid(ice.length),cut=mid*cols,layout=config.layout;
  if(t.terrain)b.dataset.terrain=t.terrain;
  if(t.terrain==='boss'&&i===layout.boss[0]){
   b.innerHTML=guardianArt(config,damage);
   b.classList.add('guardian-anchor');
  }
  if(t.color>=0)b.innerHTML=pieceArt(t.color);
  else if(tileSymbols[t.terrain])b.innerHTML='<svg class="piece-art" viewBox="0 0 48 48" aria-hidden="true">'+tileSymbols[t.terrain]+'</svg>';
  const mark=(style,text)=>{
   const el=document.createElement('span');el.className=style;el.textContent=text;el.setAttribute('aria-hidden','true');b.append(el);
  };
  if(weak.includes(i))mark('weak-star','★');
  if(t.special)specialBadge(b,t.special);
  if(t.terrain==='lock')mark('cell-tag','🔒');
  if(ice[i]===2)mark('cell-tag','×2');
  if(layout?.belt?.[0]===(i/cols|0))mark('lane-mark','→');
  if(layout?.portal?.includes(i%cols)&&[mid-1,mid].includes(i/cols|0)){
   const entry=i<cut,first=i%cols===layout.portal[0];
   mark('lane-mark'+(entry?'':' exit'),(entry===first?'◆':'●')+'↓');
  }
  if(i>=size-cols&&layout?.gift?.some(k=>k%cols===i%cols))mark('lane-mark','▼');
}

// Keep the colour and the existing directional / blast marks visible.
const thread='<path d="M4 23Q12 8 23 24T44 23" fill="none" stroke="#702353" stroke-width="8"/><path d="M4 23Q12 8 23 24T44 23" fill="none" stroke="#ffeda5" stroke-width="4" stroke-dasharray="6 2"/><path d="M3 16v14m42-14v14" stroke="#fff" stroke-width="4"/>';
const tailoring={
 row:thread,col:'<g transform="rotate(90 24 24)">'+thread+'</g>',
 bomb:'<g stroke="#7e1d48" stroke-width="2" stroke-linejoin="round"><path fill="#db144c" d="M19 24L8 42l11-4 4 6 2-15 8 13 2-7 9 1-16-14Z"/><path fill="#ff4977" d="M24 18Q-3-6 4 29Q7 36 24 25Q46 37 44 17Q44 1 24 18Z"/><path d="M9 16l13 6 15-6" fill="none" stroke="#ffb9ad"/><circle cx="24" cy="22" r="6" fill="#ffe581"/></g>',
 rainbow:'<g transform="rotate(22 24 24)" stroke-linecap="round"><rect x="10" y="7" width="28" height="34" rx="5" fill="#70304c"/><path d="M7 7H41M7 41H41" stroke="#fff1a9" stroke-width="6"/>'+
  ['#ff6693','#ffbd56','#ffef91','#5be0a7','#58bafa','#bf82ff'].map((c,i)=>'<path d="M12 '+(15+i*4)+'l24-3" stroke="'+c+'" stroke-width="4"/>').join('')+'</g>'
};
export function specialBadge(tile,kind){
 tile.querySelectorAll('.tailor-mark,.special-mark').forEach(node=>node.remove());
 if(Object.hasOwn(tailoring,kind))tile.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="tailor-mark" viewBox="0 0 48 48">'+tailoring[kind]+'</svg>');
 const mark=document.createElement('span');
 mark.className='special-mark';
 mark.textContent=specialMarks[kind];
 mark.setAttribute('aria-hidden','true');
 tile.append(mark);
}
