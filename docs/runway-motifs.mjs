// All path data lives here. No outfit IDs or save data are inserted into SVG.
const motifs={
 'citrus-lane':['peel','M4 13a8 8 0 1 0 16 0A8 8 0 0 0 4 13M12 6Q12 0 20 2Q18 7 12 6M7 13q2 5 8 4'],
 'glass-garden':['leaf','M12 22V11Q4 14 3 5Q12 4 12 11Q13 2 22 2Q22 13 12 11'],
 'starlight-station':['stars','M12 1L15 9L22 12L15 14L12 23L9 14L2 12L9 9Z'],
 'prism-workshop':['fan','M2 8L7 3H17L22 8L12 21ZM2 8H22M8 8L12 21L16 8L12 3L8 8'],
 'shell-bay':['sea','M9 21Q-1 12 3 7Q5 4 8 6Q12 -1 16 6Q20 4 22 9Q23 13 15 21ZM8 6L11 18M16 6L13 18'],
 'apple-pier':['leaf','M12 8C1 1 1 23 10 21L12 20L15 21C23 22 23 2 12 8M12 7Q13 2 19 2Q18 7 12 7'],
 'snow-lake':['snow','M12 1L16 8L22 12L16 16L12 23L8 16L2 12L8 8ZM12 6V18M6 12H18'],
 'ribbon-post':['bow','M12 11C-2 -7 -2 22 12 11C26 -7 26 22 12 11L17 21L11 17L7 21Z'],
 'brass-tower':['stars','M9 15L3 21L6 18L4 16L13 8A5 5 0 1 1 16 11ZM16 6L18 8'],
 'moon-bridge':['stars','M19 17A9 9 0 0 1 8 3A10 10 0 1 0 19 17M17 3L18 6L21 7L18 8L17 11L16 8L13 7L16 6Z'],
 'melon-market':['leaf','M2 11Q12 29 22 11ZM6 11Q12 22 18 11M12 10Q6 10 6 4Q12 3 12 10'],
 'ivy-maze':['leaf','M12 21L11 17Q4 17 2 7L8 8L12 2L16 8L22 7Q20 17 13 17ZM12 8V17'],
 'coral-reef':['sea','M10 22L11 14Q3 14 3 6L6 7Q6 12 11 11V2H14V15Q19 15 19 10H22Q22 18 14 18L15 22Z'],
 'cocoa-hill':['bow','M3 10H17V15Q17 21 10 21Q3 21 3 15ZM17 11Q25 11 19 17H16M8 8C3 5 11 5 8 2M13 8C8 5 16 5 13 2'],
 'aurora':['snow','M1 16Q6 3 11 10Q16 16 22 3Q19 22 12 15Q5 8 1 21Z'],
 'kite-field':['fan','M4 7L13 2L20 7L12 19ZM4 7H20M13 2L12 19Q14 24 18 20'],
 'rose-gate':['rose','M12 5Q18 0 20 7Q25 13 18 16Q15 24 10 20Q1 19 4 13Q0 6 7 7Q8 2 12 5ZM9 14C2 6 19 5 16 14Q11 19 10 11L13 12'],
 'meteor':['stars','M2 21L9 13L5 11L11 9L13 3L16 8L22 8L18 13L20 18L14 16L9 21L10 17Z'],
 'lemon-fair':['peel','M3 18Q4 6 16 5L20 3L21 7Q19 19 7 19L4 21ZM7 15Q8 9 14 8'],
 evergreen:['leaf','M12 2L19 11H16L22 18H14V22H10V18H2L8 11H5Z'],
 blossom:['rose','M12 6C14 -2 23 4 17 10C26 8 24 19 16 16C20 24 9 25 10 17C3 23 -2 13 6 11C-1 7 8 -1 12 6Z'],
 coast:['sea','M2 17Q4 4 14 5Q21 5 22 12Q13 6 12 13Q11 19 21 16Q13 24 2 17Z'],
 starlit:['stars','M12 1L15 8L23 9L17 14L19 22L12 18L5 22L7 14L1 9L9 8Z'],
 forest:['leaf','M3 21L7 16Q2 5 21 3Q20 21 7 16L16 8'],
 cafe:['bow','M7 21C-6 13 12 -2 18 4C29 15 12 25 7 21ZM5 18C14 19 10 7 19 6'],
 'rose-silk':['rose','M12 21C6 17 0 10 4 5Q10 2 12 8Q16 1 20 6Q25 12 12 21ZM8 8Q10 14 17 13'],
 'deep-sea':['sea','M12 1Q27 20 12 22Q-3 20 12 1ZM7 14Q7 18 11 18'],
 'ice-crystal':['snow','M12 1V23M2 6L22 18M2 18L22 6M8 3L12 6L16 3M8 21L12 18L16 21M2 11L6 8L6 4M18 20L18 16L22 13M2 13L6 16L6 20M18 4L18 8L22 11'],
 'prism-light':['fan','M2 18L11 3L22 18ZM6 18L11 3L17 18Z'],
 'night-sky':['stars','M2 17L8 7L15 14L21 4M8 3L9 6L12 7L9 8L8 11L7 8L4 7L7 6Z'],
 nocturne:['stars','M9 5L21 2V16C21 21 12 22 14 17Q15 14 19 15V7L11 9V19C11 24 2 24 3 19Q4 16 9 17Z']
};
const trails={
 peel:'M-42 5C-25 -18 15 22 38 -2C58 -23 -45 -9 -26 7Q-8 18 17 6',
 leaf:'M-45 6Q-12 4 0 -6Q15 2 45 6M-22 2Q-32 -11 -41 -8Q-35 3 -22 2M22 2Q32 -11 41 -8Q35 3 22 2',
 stars:'M-45 4L-24 -8L-11 3L0 -5L20 6L31 -6L45 -2',
 sea:'M-44 -4Q-32 -12 -20 -4T4 -4T28 -4T52 -4M-48 4Q-36 -4 -24 4T0 4T24 4T48 4',
 snow:'M-46 3L-34 -4L-27 -14L-24 -3L-9 5L0 -13L9 5L24 -3L27 -14L34 -4L46 3',
 bow:'M-44 6C-14 8 -12 -19 -27 -11C-42 -3 -17 2 0 1C17 2 42 -3 27 -11C12 -19 14 8 44 6',
 rose:'M-44 1C-27 14 -5 -8 -26 -9Q-35 -4 -25 -2M-35 3Q-13 5 0 -6Q13 5 35 3M44 1C27 14 5 -8 26 -9Q35 -4 25 -2',
 fan:'M-41 -3L0 9L-22 -13L0 9V-15M41 -3L0 9L22 -13'
};
export function runwayMark(id){
 const [family,path]=motifs[id]||motifs.starlit;
 return {family,path,trail:trails[family]};
}
function glyph(path){
 return '<path d="'+path+'" fill="currentColor" stroke="#fff4cd" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
}
export function ornament(id){
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+glyph(runwayMark(id).path)+'</svg>';
}
// One shared drawing for the mirror, the rim of the board and the final podium.
export function runwayTrim(id,color){
 const {family,path,trail}=runwayMark(id);
 const el=document.createElement('span');
 el.className='runway-trim';
 el.dataset.weave=family;
 el.setAttribute('aria-hidden','true');
 if(color)el.style.color=color;
 el.innerHTML='<svg viewBox="-55 -18 110 36" overflow="visible"><ellipse rx="49" ry="9" cy="3" fill="currentColor" opacity=".22"/>'+
  '<path d="'+trail+'" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'+
  '<path d="'+trail+'" fill="none" stroke="#fff3ad" stroke-width="1" stroke-linecap="round" pathLength="1"/>'+
  [-1,1].map(side=>'<g transform="translate('+side*38+' -3) rotate('+side*15+') scale(.59) translate(-12 -12)">'+glyph(path)+'</g>').join('')+
  '<path fill="#fff6d2" d="M-23 -16l1.7 4 4 1.7 -4 1.7 -1.7 4 -1.7 -4 -4 -1.7 4 -1.7ZM19 2l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1Z"/></svg>';
 return el;
}
