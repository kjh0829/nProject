// Fixed chapter art direction. The sky, reflection and accent are also used
// behind the board. Never interpolate a stored name or colour into SVG.
const fabrics={
 'citrus-lane':['#72c5ea','#ffedc7','#ea6a68','petal'],
 'glass-garden':['#61cbb6','#e6ffcb','#2f9987','leaf'],
 'starlight-station':['#202565','#bb95dc','#ffae75','star'],
 'prism-workshop':['#7156bf','#ffc5ef','#68e4ec','star'],
 'shell-bay':['#40b5de','#fff7cf','#f3837d','wave'],
 'apple-pier':['#d36180','#ffd398','#c04054','wave'],
 'snow-lake':['#5381c8','#e7fbff','#73bdd4','snow'],
 'ribbon-post':['#eb8fad','#fff4c3','#d93468','petal'],
 'brass-tower':['#563368','#ffcc85','#d5843f','star'],
 'moon-bridge':['#283568','#beb4fa','#94a9ed','star'],
 'melon-market':['#65cdb6','#fff9ae','#55ab6b','leaf'],
 'ivy-maze':['#0d6272','#c8dfac','#468976','leaf'],
 'coral-reef':['#2283b9','#81f5de','#ff8c82','wave'],
 'cocoa-hill':['#864e69','#ffdfa6','#a66455','petal'],
 aurora:['#302578','#72e5dc','#95d3ee','snow'],
 'kite-field':['#4284dd','#fff2b6','#ef8057','petal'],
 'rose-gate':['#943964','#ffc6c1','#d23864','petal'],
 meteor:['#1a184a','#8660dc','#e0a4ff','star'],
 'lemon-fair':['#f1935a','#ffedba','#efb82e','star'],
 evergreen:['#174b64','#a0e3bf','#328868','leaf']
};
export const fabric=id=>Object.hasOwn(fabrics,id)?fabrics[id]:fabrics['citrus-lane'];
const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
export function runway(id,prefix){
 const [,,accent,weather]=fabric(id);
 const pole='<path d="M0 0V-54" stroke="#673d53" stroke-width="3"/><path d="M-5-51L-8-68 0-76 8-68 5-51Z" fill="#ffefb6" stroke="#80485b" stroke-width="2"/><path d="M-9-68H9L0-78Z" fill="#77425c"/><circle cy="-59" r="21" fill="url(#'+prefix+'-lamp)"/>';
 const lamps=repeat(2,i=>`<g transform="translate(${i?520:0} 0) scale(${i?-1:1} 1)">
 <path d="M0 158Q90 260 189 208M189 208Q146 263 85 237" fill="none" stroke="#904352" stroke-width="3"/>
 ${[[189,245,.62],[85,293,1.21]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})">${pole}</g>`).join('')}
 ${repeat(6,n=>`<ellipse cx="${203-6*n-n*n*2}" cy="${227+5*n+n*n*3.2}" rx="${2+n*.83}" ry="${1+n*.35}" fill="#fff5be"/>`)}
 </g>`);
 return `<defs>
 <linearGradient id="${prefix}-silk" x2="0" y2="1"><stop stop-color="#fff6df"/><stop offset=".6" stop-color="#f6b4a0"/><stop offset="1" stop-color="${accent}"/></linearGradient>
 <radialGradient id="${prefix}-lamp"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffdf8a" stop-opacity="0"/></radialGradient></defs>
 <path fill="url(#${prefix}-silk)" stroke="#ffe4a5" stroke-width="5" d="M214 219H306L476 345H44Z"/>
 <path stroke="#fffde5" stroke-dasharray="5 4" stroke-width="2" d="M220 222L74 340M300 222L446 340" fill="none"/>
 <path fill="url(#${prefix}-haze)" opacity=".65" d="M169 0H351L415 340H105Z"/>
 <path fill="#fff8e6" opacity=".27" d="M231 219H242L201 340H161ZM280 219H286L369 340H348Z"/>
 ${lamps}
 <g class="drift">${repeat(11,i=>`<path transform="translate(${(i*83+27)%515} ${(i*57)%251+45}) rotate(${i*43})" fill="${weather==='petal'?'#fff2db':'#fffacf'}" opacity=".85" d="${weather==='petal'||weather==='leaf'?'M0 0Q-1-9 11-6Q10 2 0 0':'M-4 0Q0 0 0-6Q0 0 4 0Q0 0 0 6Q0 0-4 0'}"/>`)}</g>`;
}
export function skyline(id,prefix){
 const [,,accent,weather]=fabric(id);
 const city=weather==='star';
 const snow=weather==='snow';
 const windows=repeat(4,i=>`<path d="M${i*6+3} 10v18m0 4v7" stroke="#ffe6ac" stroke-width="2" opacity=".76"/>`);
 return `<defs><radialGradient id="${prefix}-sun"><stop stop-color="#fffacc" stop-opacity=".87"/><stop offset="1" stop-color="#ffdfae" stop-opacity="0"/></radialGradient></defs>
 ${snow?'<path d="M-10 0Q147 184 252 69T530 88V0" fill="#a6ffe8" opacity=".38"/><path d="M0 206L108 74 188 148 352 58 520 171V210" fill="#cadbfc"/>':''}
 ${city?repeat(16,i=>`<g transform="translate(${i*34-6} ${105+(i*41)%58})"><path d="M0 84V0H26V84" fill="#3a3672"/>${windows}</g>`):''}
 <circle cx="355" cy="100" r="147" fill="url(#${prefix}-sun)"/>
 <g fill="none" stroke="#734058" stroke-width="1.6" opacity=".82"><path d="M0 20Q92 122 208 0M312 0Q428 122 520 20"/></g>
 ${repeat(18,i=>{
  const j=i%9,t=(j+1)/10,x=184*t+24*t*t,y=20+204*t-224*t*t;
  return `<g transform="translate(${i<9?x:520-x} ${y})"><path d="M0 0v7" stroke="#744554"/><circle cy="8" r="4" fill="${j%3?'#fffbbe':accent}"/><circle cy="8" r="11" fill="url(#${prefix}-sun)"/></g>`;
 })}
 ${id==='kite-field'?'<path d="M350 50l20-20 25 12-16 33Z" fill="#fc8754"/><path d="M379 75q-40 35-20 64" fill="none" stroke="white"/>':''}`;
}

// Cut paper silhouettes sit in the margins. All geometry is static and the
// foreground board remains opaque even for an unusually tall viewport.
export function horizon(weather){
 const specks=repeat(14,i=>`<path d="M${i*137%400} ${9+i*19%39}v4m-2-2h4" stroke="currentColor" stroke-linecap="round"/>`);
 const shapes={
  snow:'<path d="M0 106V70L63 18 95 41 118 28 170 78 245 45 263 60 321 7 400 63V106"/><path fill="white" d="M32 44L63 18 95 41 68 32 59 39 53 34ZM288 37L321 7 365 38 333 29 324 35 315 28Z"/>',
  star:repeat(16,i=>`<g transform="translate(${i*26} ${22+i*31%58})"><path d="M0 100V0H23V100"/><path d="M5 8h13M5 16h13M5 24h13" stroke="white" stroke-dasharray="3 2" stroke-width="2"/></g>`),
  wave:'<path d="M0 56Q25 41 50 56T100 56T150 56T200 56T250 56T300 56T350 56T400 56V100H0Z"/><path d="M50 48h42L74 25v23m-3-39L47 44h24Z"/><path stroke="white" d="M0 66q25-12 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0" fill="none"/>',
  leaf:repeat(20,i=>`<path d="M${i*22-12} 100l-18 0 18-${48+i*31%44} 18 ${48+i*31%44}Z"/>`),
  petal:'<path d="M0 49Q66 8 160 60T310 52Q362 9 400 53V110H0Z"/>'+repeat(6,i=>`<g transform="translate(${i*73+6} ${45+i*13%22})"><path d="M0 56V6L13-5 26 6V56Z"/><path stroke="white" d="M8 12v7m10-7v7" stroke-width="4"/></g>`)
 };
 return `<svg class="horizon" viewBox="0 0 400 100" preserveAspectRatio="none">${specks}<circle cx="318" cy="45" r="24" opacity=".48"/>${shapes[weather]}</svg>`;
}
