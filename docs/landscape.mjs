// Only fixed, locally authored shapes and palette values enter this illustration.
import {fabric,skyline,runway} from './atelier-art.mjs';
import {regions} from './journey-content/expansion.mjs';
const palettes = {
 'citrus-lane':['#88ceed','#fff3cd','#8cc9bb','#69a895','#bddb86','#749e58','#3e8059','#ffac36'],
 'glass-garden':['#9adad3','#fff9d5','#80c5ad','#4f9f88','#ace292','#5db698','#247967','#ffe2ee'],
 'starlight-station':['#383f86','#efabc2','#7373ac','#57548b','#7673a3','#53518b','#36396c','#ffdc8c'],
 'prism-workshop':['#a79bea','#ffdcc1','#b89cce','#9685bd','#e5c3dd','#bc88bb','#715d9a','#aff6ff']
};
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const group=(x,y,scale,body)=>`<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
export function scenery(id, prefix) {
 const map=prefix==='map';
 // Keep landmarks upright on a taller map while stretching the distant terrain.
 const place=(x,y,s,shape)=>group(x,y,s,map?`<g class="map-prop" transform="scale(1 .55)">${shape}</g>`:shape);
 const region=regions.find(r=>r.id===id);
 const [sky,mist,,weather]=fabric(id);
 const [,,far,hill,grass,light,dark,fruit]=palettes[id]||(region?
  [region.color,'#ffedcf',region.color+'84',region.color+'ca','#f6d99f',region.color,'#443655',region.color]:palettes['citrus-lane']);
 const night=weather==='star', glass=id==='glass-garden', prism=id==='prism-workshop';
 const cloud='<path d="M0 0q2-9 14-9 6-22 26-12 11-20 29-4 14-2 19 12 21-1 23 13Z" fill="#fffcf1"/>';
 const tree=`<path d="M-3 0l-2-43h9L3 0Z" fill="#896255"/>
 <path fill="${dark}" d="M0-12Q-37-9-29-38Q-36-56-19-60Q-12-84 9-73Q30-73 27-48Q44-17 8-17Z"/>
 <path fill="${light}" d="M-28-38Q-36-56-19-60Q-12-84 9-73Q25-73 27-49Q19-56 12-45Q-3-51-5-38Q-15-45-28-38"/>
 ${[[-20,-38],[9,-56],[2,-28],[-8,-63],[22,-35]].map(([x,y])=>group(x,y,1,`<ellipse cy="1" rx="5" ry="5" fill="${fruit}"/><path d="M-1-1Q-8-2-6-7Q0-7 0-2" fill="#507948"/><circle cx="-2" cy="0" r="1.5" fill="#fff8c0"/>`)).join('')}`;
 const house=`<path d="M0 0V-48l32-25 58 25V0" fill="#fff1c9"/><path d="M46-45H90V0H46" fill="#f2c39a"/><path d="M70-62V-82H80V-62" fill="#ac6457"/>
 <path fill="#a55452" d="M-8-43l31-35h48l30 35H46L23-68 0-43Z"/><path fill="#ec795b" d="M23-78h53l25 31H49Z"/>
 <path d="M13 0V-25q9-10 18 0V0" fill="${dark}"/><circle cx="23" cy="-45" r="7" fill="#81b6b6" stroke="#fcdb9e" stroke-width="3"/>
 <path d="M57-30h20v19H57Z" fill="#80afb3" stroke="white" stroke-width="3"/><path d="M67-30v20M57-21h20" stroke="white" stroke-width="2"/>
 <path d="M-4 0H92" stroke="#b98374" stroke-width="5"/>`;
 const greenhouse=`<path d="M0 0V-41a50 50 0 0 1 100 0V0" fill="#bcf1e4" stroke="#fff9d9" stroke-width="5"/>
 <path d="M5-39h90M13-65h74M50-90v90M31 0q-7-70 19-90Q76-70 69 0" fill="none" stroke="#68afa5" stroke-width="3"/>
 <path d="M0 0q-10-40 21-18Q38-54 53 0M60 0q0-34 17-21Q92-43 105 0" fill="${dark}"/>`;
 const station=`<path d="M0-48h92V0H0" fill="#e19791"/><path d="M-9-43L6-63h80l16 20Z" fill="#674971"/>
 <path d="M29 0v-87h34V0" fill="#c77a85"/><path d="M22-84l24-32 24 32Z" fill="#58436c"/>
 <circle cx="46" cy="-65" r="12" fill="#ffe99c"/><path d="M46-74v9l7 2" stroke="#765573" stroke-width="2" fill="none"/>
 ${repeat(5,i=>`<path d="M${i*18+5} -16v-14q6-10 12 0v14" fill="#ffda8a"/>`)}`;
 const gem=`<path fill="#80dce1" d="M0 0L-13-42 0-68 16-42 10-9Z"/><path fill="#e4fcff" d="M0 0L-3-40 0-68 16-42Z"/><path fill="#9885dc" d="M0 0L16-42 10-9Z"/>`;
 const lighthouse=`<path d="M21 0L34-88H62L76 0Z" fill="#fff6cf"/><path d="M29-55H67L70-36H26Z" fill="#ed8867"/><path fill="#ffc657" stroke="#614466" stroke-width="4" d="M32-86v-18h32v18Z"/><path d="M20-102L48-124 76-102ZM16-88h64v7H16Z" fill="#614466"/><path d="M39 0v-17q9-15 18 0V0Z" fill="#746794"/>`;
 const market=`<path d="M6-60h86V0H6Z" fill="#ffedbc"/><path d="M13-42H85V-8H13Z" fill="#744764"/>
 ${repeat(6,i=>group(i*16,-45,1,`<path d="M0 0v-27h16V0q-8 14-16 0" fill="${i%2?'#fff4cc':light}"/><circle cx="8" cy="24" r="8" fill="${i%2?'#fa8677':'#b9df69'}"/>`))}
 <path d="M0-16h98V0H0Z" fill="#bd8058"/>`;
 const bridge=`<path d="M-16 0v-40Q46-87 110-40V0H89Q46-75 4 0Z" fill="#fff2ca"/><path d="M-20-40Q46-93 114-40" fill="none" stroke="#8f667d" stroke-width="8"/>`;
 const crystals=group(44,0,1.6,gem)+group(70,0,1,gem)+group(15,0,.8,gem);
 const sites={gap:lighthouse,box:market,thick:crystals,gift:house,lock:station,portal:bridge,belt:market,vine:greenhouse};
 const custom={
  'ribbon-post':house,'brass-tower':station,'moon-bridge':bridge,'melon-market':market,'ivy-maze':greenhouse,
  'cocoa-hill':house,aurora:crystals,'lemon-fair':market,'rose-gate':bridge,'shell-bay':lighthouse,
  'apple-pier':market,'snow-lake':crystals,'coral-reef':crystals,meteor:station
 };
 const landmark=custom[id]||(region?sites[region.kind]:prism?crystals:night?station:glass?greenhouse:house);
 const spark='<path fill="#fff9bb" d="M0-7Q0 0 5 0Q0 0 0 7Q0 0-5 0Q0 0 0-7"/>';
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 520 340" preserveAspectRatio="${map?'none':'xMidYMid slice'}">
 <defs>
 <linearGradient id="${prefix}-sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${mist}"/></linearGradient>
 <linearGradient id="${prefix}-lake" x2="0" y2="1">
  <stop stop-color="${night?'#676baa':'#6fbec5'}"/><stop offset=".46" stop-color="${night?'#a396c2':'#b0ece1'}"/><stop offset="1" stop-color="${mist}"/>
 </linearGradient>
 <radialGradient id="${prefix}-haze">
  <stop stop-color="${night?'#e0cfff':'#fff9cf'}" stop-opacity=".68"/><stop offset="1" stop-color="${mist}" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="${prefix}-depth" cx=".5" cy=".43" r=".7">
  <stop offset=".52" stop-color="#271042" stop-opacity="0"/><stop offset="1" stop-color="#260f44" stop-opacity=".3"/>
 </radialGradient>
 </defs>
 <path fill="url(#${prefix}-sky)" d="M0 0H520V228H0Z"/>
 <g transform="translate(402 68) scale(1 ${map ? .55 : 1}) translate(-402 -68)"><circle cx="402" cy="68" r="44" fill="#fff6cf" opacity=".25"/><circle cx="402" cy="68" r="32" fill="#fff5c3"/>
 ${night?'<circle cx="415" cy="60" r="28" fill="#75669e"/>':''}
 </g><g class="atelier-clouds" fill="#fff" opacity="${night ? .22 : .76}">${place(-19,84,1.36,cloud)}${place(105,48,.76,cloud)}${place(355,108,1.6,cloud)}${place(440,57,1,cloud)}</g>
 ${repeat(night?44:12,i=>place((i*133+33)%514,12+(i*67)%130,.48+(i%5)*.14,spark))}
 <path d="M0 144Q43 99 92 118L117 100Q143 84 209 140Q267 88 332 142L423 110Q478 66 520 127V225H0" fill="${far}"/>
 <path d="M0 161Q79 123 177 167Q219 150 322 175Q451 112 520 149V236H0" fill="${hill}"/>
 ${skyline(id,prefix)}
 <path fill="url(#${prefix}-lake)" d="M0 176H520V250H0Z"/>
 <ellipse cx="265" cy="155" rx="228" ry="107" fill="url(#${prefix}-haze)"/>
 <path d="M44 185h125m-35 15h65m81-11h21m13 16h98m-252 8h97" stroke="#fff5dc" opacity=".65" stroke-width="3" stroke-linecap="round"/>
 ${place(34,179,.80,landmark)}${place(118,183,.65,tree)}${place(4,188,.99,tree)}
 ${place(395,178,.54,landmark)}${place(368,180,.6,tree)}${place(465,187,.96,tree)}
 <path fill="${light}" d="M0 175Q122 183 286 239Q403 173 520 171V340H0Z"/>
 <path fill="${grass}" d="M0 212Q140 196 292 235Q433 182 520 196V340H0Z"/>
 <path fill="${night?'#d5aeaf':'#ffe3ac'}" d="M340 217Q314 236 222 255Q135 270 41 340H474Q386 294 298 277Q235 267 301 248Q343 236 340 217"/>
 <path d="M0 246Q26 207 56 246Q96 231 107 275Q138 254 167 294L114 340H0ZM520 210Q482 211 463 243Q406 218 405 276Q368 265 353 299L422 340H520" fill="${light}"/>
 ${place(39,271,1.53,tree)}${place(490,252,1.44,tree)}
 <path d="M0 275q19-32 47-5 59-16 54 36 46-14 54 34H0M520 252q-42-38-67 12-36-10-35 38-43-12-50 38h152" fill="${dark}"/>
 ${repeat(32,i=>place((i%2?490:14)+(i%2?-1:1)*((i*37)%115),265+(i*17)%75,.6+(i%4)*.17,`<path d="M0 3q5 15 12 5Q6 6 0 12" fill="${grass}"/><path d="M0 0q-10-6-3-8 2-7 6 0 7 2-3 8" fill="${i%3?'#fff4bc':'#ffad98'}"/>`))}
 ${map?'':runway(id,prefix)}
 <path d="M0 0H520V340H0Z" fill="url(#${prefix}-depth)"/>
 </svg>`;
}
