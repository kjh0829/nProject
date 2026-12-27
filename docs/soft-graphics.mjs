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
// Coloured enamel on a metal rim. The highlights come from upper left.
// These fixed paths can also be drawn inside the map without filter/ID collisions.
const starRim='<path d="M7 22l7 7-1.5 11L24 35l11 5-1.4-11 7-7M26 7l5 10 8 1" fill="none" stroke="#fff2a4" stroke-linejoin="round" stroke-width="1.5"/>';
const pearl=(x,y,r)=>bead(x,y+1,r+.8,'#774262')+bead(x,y,r,'#ffc445')+
 bead(x,y-.8,r-.8,'#ffec95')+bead(x-r*.3,y-r*.5,r*.38,'#fffef4');
const shapes=[
 charm(star,'#99390c','#ee7812','#ffc20f','#fff260','M8 19L17 18Q19 18 21 12L23 8')+
 starRim+stitch+bead(26,11,1.3,'white'),
 charm(leaf,'#075337','#009758','#22c86c','#98f957','M11 16Q12 8 20 12M29 10Q36 7 38 15')+
 '<path fill="#008858" d="M21 23L14 15L24 21L33 14L27 23L35 32L24 26L15 33Z"/>'+
 '<path d="M11 27Q8 37 19 36M29 36Q39 37 37 27" fill="none" stroke="#a1ff9b" stroke-width="2"/>'+
 pearl(24,23,4.3),
 charm(heart,'#961337','#df114c','#fa245e','#ff7b99','M9 18Q10 9 18 12M30 13Q34 10 38 14')+
 '<path d="M8 22Q11 29 24 38Q38 28 40 21" fill="none" stroke="#ffb4a0" stroke-width="1.8" stroke-dasharray="2 3" stroke-linecap="round"/>'+
 '<path d="M12 22Q21 12 35 19Q20 18 19 29Z" fill="#fff" opacity=".17"/>'+bead(9,21,1.35,'white'),
 charm(gem,'#273289','#4172f2','#25ccff','#79faff','M9 21L22 8')+
 '<path d="M24 5L43 23L24 42L5 23Z" fill="#159efa"/><path d="M5 23L16 21L24 42Z" fill="#90eaff"/><path d="M24 5L16 21L33 21Z" fill="#bcffff"/><path d="M33 21L24 42L43 23Z" fill="#0653c1"/><path d="M24 5L33 21L43 23Z" fill="#3acce9"/>'+
 '<path d="M5 23L16 21L24 5L33 21L43 23M16 21L24 41L33 21" stroke="#e2ffff" stroke-width="1.2" fill="none"/>'+
 '<path d="M15 13L17 19L23 21L17 22L15 28L14 22L8 21L14 19Z" fill="white"/>',
 Array.from({length:5},(_,i)=>`<g transform="rotate(${i*72} 24 24)">${bead(24,14,11,'#6329a0')+bead(24,13,9.6,'#9f50e9')+bead(24,11.5,8,'#d299ff')+gloss('M20 9Q22 6 25 7',2.5)}<path d="M22 18L24 10L26 19Z" fill="#a248cb"/></g>`).join('')+pearl(24,23,7)
];
export function pieceArt(color){return '<svg class="piece-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+shapes[color]+'</svg>';}
const icons={home:'<path d="M3 10l9-7 9 7v10H7V10m3 10v-7h5v7"/>',game:'<path d="M8 6h8c3 0 5 9 5 12s-3 3-6-1H9c-3 4-6 4-6 1s2-12 5-12zM7 10v5m-2-2h5m6-2h.01m2 3h.01"/>',leaf:'<path d="M5 20C2 7 12 3 21 3c0 11-5 18-16 17zm0 0L16 9"/>',wallet:'<path d="M4 5h15v15H4zM4 5l13-3v3m-3 6h7v5h-7z"/>',bookmark:'<path d="M6 3h12v19l-6-4-6 4z"/>',book:'<path d="M12 5v16M3 3c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 3-3-3-5-4-9-3z"/>',bowl:'<path d="M3 11h18c0 7-4 10-9 10s-9-3-9-10zm5-8v4m4-5v5m4-4v4"/>'};
export function uiIcon(name){return '<svg class="soft-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.bookmark)+'</svg>';}
