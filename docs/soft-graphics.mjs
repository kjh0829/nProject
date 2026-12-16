// Shape and stitch are independent of the engine's saved color index.
// Layered fills have no per-cell SVG IDs and can be cloned in impact effects.
const bead=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const gloss=(d,w=3)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".85"/>`;
const star='M24 3Q26 3 28 7L32 15L41 16Q48 17 43 23L36 30L37.5 40Q38 46 32 43L24 39L15 43Q9 46 10 39L11.5 30L5 23Q0 17 7 16L16 15L21 5Q22 3 24 3';
const heart='M24 43C18 39 3 28 3 17C3 5 17 1 24 11C31 1 45 5 45 17C45 28 30 39 24 43';
// A four-lobed clover and a five-petal flower stay distinct at 28px.
const leaf='M24 10C34-3 50 12 38 23C51 33 35 49 24 36C14 49-3 33 10 23C-3 12 14-3 24 10Z';
const gem='M20 4Q24 0 28 4L44 20Q47 23 44 27L28 43Q24 47 20 43L4 27Q1 23 4 20Z';
const charm=(path,shade,edge,fill,light,shine)=>`
 <path d="${path}" transform="translate(0 2)" fill="${shade}" stroke="${shade}" stroke-width="2"/>
 <path d="${path}" fill="${edge}" stroke="${shade}" stroke-width="1.6"/>
 <path d="${path}" transform="translate(1.92 .1) scale(.92)" fill="${fill}"/>
 <path d="${path}" transform="translate(3.6 1.5) scale(.85 .76)" fill="${light}" opacity=".68"/>
 ${gloss(shine)}`;
const stitch=`<g transform="rotate(-8 24 25)">
 ${[[19,20],[29,20],[19,30],[29,30]].map(([x,y])=>bead(x,y,3.5,'#fff598')+bead(x,y-.6,3,'#98400f')).join('')}
 <path d="M19 20L29 30M19 30L29 20" stroke="#941344" stroke-width="5" stroke-linecap="round"/>
 <path d="M19 20L29 30M19 30L29 20" stroke="#ff3971" stroke-width="3.5" stroke-linecap="round"/>
 ${gloss('M18 19L21 22M18 29L28 19',1.3)}</g>`;
const shapes=[
 charm(star,'#ad490f','#f58a0d','#ffbd05','#ffea43','M8 19L17 18Q19 18 21 12L23 8')+stitch,
 charm(leaf,'#075337','#0da343','#55d73f','#b1f657','M10 16Q11 8 19 11M29 10Q36 7 38 15')+
 '<path fill="#17a842" d="M22 24L14 15L24 21L33 14L27 23L35 32L24 26L15 33Z"/>'+bead(24,23,4.5,'#168741')+bead(24,22,3.7,'#ecffb4'),
 charm(heart,'#951744','#da1753','#ff3861','#ff839f','M9 18Q10 9 18 12M30 13Q34 10 38 14')+
 '<path d="M22 37Q34 30 40 19Q41 27 24 40Z" fill="#ff9ba2"/>',
 charm(gem,'#1a459d','#1d85f0','#25ccff','#79faff','M9 21L22 8')+
 '<path d="M24 5L33 21L43 23L24 42L5 23L16 21Z" fill="#159efa"/><path d="M5 23L16 21L24 42Z" fill="#90eaff"/><path d="M24 5L16 21L33 21Z" fill="#b0ffff"/><path d="M33 21L24 42L43 23Z" fill="#0066c1"/><path d="M24 5L33 21L43 23Z" fill="#3acce9"/>'+gloss('M16 21H33',1.5),
 Array.from({length:5},(_,i)=>`<g transform="rotate(${i*72} 24 24)">${bead(24,14,11,'#6329a0')+bead(24,13,9.6,'#af58e9')+bead(24,11.5,8,'#d299ff')+gloss('M20 9Q22 6 25 7',2.5)}</g>`).join('')+bead(24,24,8,'#962fb7')+bead(24,23,6,'#ffdd69')
];
export function pieceArt(color){return '<svg class="piece-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+shapes[color]+'</svg>';}
const icons={home:'<path d="M3 10l9-7 9 7v10H7V10m3 10v-7h5v7"/>',game:'<path d="M8 6h8c3 0 5 9 5 12s-3 3-6-1H9c-3 4-6 4-6 1s2-12 5-12zM7 10v5m-2-2h5m6-2h.01m2 3h.01"/>',leaf:'<path d="M5 20C2 7 12 3 21 3c0 11-5 18-16 17zm0 0L16 9"/>',wallet:'<path d="M4 5h15v15H4zM4 5l13-3v3m-3 6h7v5h-7z"/>',bookmark:'<path d="M6 3h12v19l-6-4-6 4z"/>',book:'<path d="M12 5v16M3 3c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 3-3-3-5-4-9-3z"/>',bowl:'<path d="M3 11h18c0 7-4 10-9 10s-9-3-9-10zm5-8v4m4-5v5m4-4v4"/>'};
export function uiIcon(name){return '<svg class="soft-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.bookmark)+'</svg>';}
