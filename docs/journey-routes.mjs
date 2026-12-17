import {grid} from './puzzle-grid.mjs';
import {msg} from './locale.mjs';
// Percent coordinates, in play order. Keep space under a stop for the star ribbon.
export const trails=[
 ['orchard',[[34,81],[68,70],[50,49],[24,31],[57,15]]],
 ['grove',[[76,80],[36,73],[21,48],[55,38],[76,15]]],
 ['stars',[[21,80],[76,67],[39,51],[22,20],[67,16]]],
 ['castle',[[49,80],[20,64],[74,49],[30,33],[50,14]]],
 ['coast',[[24,81],[61,74],[80,49],[41,39],[20,15]]],
 ['pier',[[74,79],[28,68],[47,48],[74,32],[38,15]]],
 ['snow',[[21,81],[52,69],[79,50],[42,37],[62,15]]],
 ['orchard',[[77,80],[48,67],[20,51],[44,30],[76,15]]],
 ['clock',[[20,81],[74,78],[77,26],[23,17],[40,46]]],
 ['stars',[[70,81],[23,69],[50,51],[78,33],[35,15]]],
 ['pier',[[49,80],[79,63],[22,46],[71,28],[29,14]]],
 ['grove',[[22,80],[74,74],[48,52],[21,31],[66,15]]],
 ['coast',[[80,79],[38,72],[20,48],[60,42],[75,15]]],
 ['orchard',[[50,81],[22,60],[62,53],[80,27],[38,15]]],
 ['snow',[[76,80],[45,68],[22,47],[68,34],[44,14]]],
 ['pier',[[22,80],[66,72],[32,51],[76,33],[44,14]]],
 ['castle',[[29,81],[74,67],[38,52],[20,26],[62,15]]],
 ['stars',[[49,81],[77,62],[21,56],[42,30],[76,15]]],
 ['fair',[[80,80],[25,74],[22,22],[74,16],[57,46]]],
 ['grove',[[77,80],[24,71],[67,49],[21,35],[56,14]]]
];
export function trailFor(chapter,n){
 const trail=trails[chapter];
 if(n===5&&trail)return trail;
 if(trail&&n>5){
  const [scene,stops]=trail;
  const left=stops[0][0]<50?1:-1;
  return [scene,Array.from({length:n},(_,i)=>{
   const x=50+left*(i%2?1:-1)*(16+Math.abs(stops[i%5][0]-50)*.44);
   return [Math.round(x),90-i*80/(n-1)];
  })];
 }
 return ['orchard',Array.from({length:n},(_,i)=>[[46,72,40,65,42][i%5],n===1?50:82-i*(68/(n-1))])];
}
// The route shares the same viewBox as these node-centered landmarks.
export function terrainScene(style,points){
 const arch=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-14 4V-9h3v3h3v-3h3v3H5v-3h3v3h3v-3h3V4Z" fill="#e8aba2" stroke="#90587c" stroke-width=".7"/><path d="M-6 4v-13L0-18 6-9V4" fill="#934e86"/><path d="M-3 4v-6q3-4 6 0v6" fill="#ffedb5"/></g>`;
 let backdrop='',stops='';
 if(style==='coast'){
  backdrop='<path fill="#5ac7cd" d="M0 26Q50 32 100 26V100H0Z"/>'+Array.from({length:20},(_,i)=>`<path d="M${i*37%96} ${31+i*13%67}q2 1 4 0t4 0" fill="none" stroke="#b2f2ec" stroke-width=".7"/>`).join('');
  stops=points.map(([x,y])=>`<g transform="translate(${x} ${y+3})"><ellipse cy="3" rx="15" ry="7" fill="#3698b0"/><ellipse rx="15" ry="7" fill="#ffdc88" stroke="#fff4d2" stroke-width="1.3"/><ellipse cy="-1" rx="12" ry="5" fill="#86bf78"/></g>`).join('');
 }else if(style==='snow'){
  backdrop='<path fill="#8c9fce" d="M0 100V49L24 19 31 26 51 3 100 60V100Z"/><path fill="#fff" d="M7 41L24 19 31 26 51 3 79 36 55 24 50 30 36 22 24 35 20 32Z"/><path fill="#d4e7fa" d="M0 76Q30 65 61 57T100 46V100H0Z"/>';
 }else if(style==='stars'){
  backdrop='<rect width="100" height="100" fill="#202255" opacity=".74"/>'+Array.from({length:53},(_,i)=>`<path d="M${i*43%100} ${i*71%100}v2m-1-1h2" stroke="#fff9bc" stroke-width="${i%4?.35:.8}"/>`).join('');
 }else if(style==='fair'){
  backdrop='<path d="M29 100L50 47L71 100" stroke="#7d5661" stroke-width="4" fill="none"/><circle cx="50" cy="47" r="40" fill="#ffefbb" fill-opacity=".35" stroke="#fffcdd" stroke-width="2"/>'+
   Array.from({length:10},(_,i)=>`<g transform="rotate(${36*i} 50 47)"><path d="M50 47V7" stroke="#fff2c5" stroke-width="1.2"/><circle cx="50" cy="7" r="4" fill="${i%2?'#fb7880':'#ffd138'}" stroke="#854565" stroke-width=".65"/></g>`).join('');
 }else if(style==='clock'){
  backdrop='<circle cx="50" cy="50" r="44" fill="#563b54" fill-opacity=".72" stroke="#ffc979" stroke-width="2"/><circle cx="50" cy="50" r="40" stroke="#ffdf91" stroke-dasharray="1 3.19" stroke-width="3" fill="none"/><path d="M50 20V50L72 61" stroke="#ffde85" stroke-width="2.4" fill="none"/>';
 }else if(style==='castle'){
  backdrop=arch(...points.at(-1))+'<path d="M0 53H100M0 54H100" stroke="#e1a69a" stroke-width="7"/><path d="M0 49H100" stroke="#e1a69a" stroke-width="6" stroke-dasharray="5 4"/>'+arch(...points[2]);
 }else if(style==='grove'){
  backdrop=Array.from({length:26},(_,i)=>`<g transform="translate(${i%2?99-i%11:i%11} ${(i*17)%102})"><path d="M0 5v7" stroke="#85546a" stroke-width="2"/><path d="M0-11L-8 6H8Z" fill="${i%3?'#28695e':'#589952'}" stroke="#93c981" stroke-width=".8"/></g>`).join('');
 }else if(style==='pier'){
  backdrop='<path d="M0 69Q52 58 100 43V100H0Z" fill="#68b7c7"/><path d="M0 77H100M0 92H100" stroke="#bdefe9" stroke-width=".8" stroke-dasharray="13 6"/>';
 }
 return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${backdrop}${stops}</svg>`;
}

export function boardPreview(level,state){
 const {cols,rows,size}=grid(level.size);
 const layout=level.layout||{};
 let drawing='';
 for(let i=0;i<size;i++){
  const terrain=state?state.board[i].terrain:['gap','gift','box','lock','vine','boss'].find(k=>!(level.delivery&&k==='gift')&&layout[k]?.includes(i));
  if(terrain==='gap')continue;
  const ice=state?state.ice[i]:level.ice.includes(i);
  const color=({gift:'#ff779c',box:'#efa453',lock:'#ffdf66',vine:'#60c27b',boss:'#fd8276'})[terrain]||
   (ice?'#7ce4ff':layout.belt?.[0]===Math.floor(i/cols)?'#ffde80':'#ebe4fc');
  drawing+=`<rect x="${i%cols*10}" y="${Math.floor(i/cols)*10}" width="8.5" height="8.5" rx="2" fill="${color}"/>`;
 }
 const el=document.createElement('div');el.className='board-preview';
 el.setAttribute('role','img');el.setAttribute('aria-label',msg('판 모양')+' '+cols+' × '+rows);
 el.innerHTML=`<svg viewBox="0 0 ${cols*10} ${rows*10}" aria-hidden="true">${drawing}</svg><small>${cols} × ${rows}</small>`;
 return el;
}

// Evaluate against the narrow mobile map. As the view grows, stops move apart.
// Earlier stops have stars below them. The last stop has a crown above it.
export function pinPlacement(points,index){
 const [x,y]=points[index];
 const fits=(dx,dy)=>{
  const cx=x*2.8+dx,cy=y*3.16+dy;
  if(cx<26||cx>254||cy<31||cy>285)return false;
  return points.every(([u,v],n)=>{
   if(n===index)return true;
   const distance=cy-v*3.16;
   return Math.abs(cx-u*2.8)>55||distance<-(n===4?75:58)||distance>(n<index?82:62);
  });
 };
 if(fits(-61,0))return 'left';
 if(fits(61,0))return 'right';
 if(fits(0,65))return 'below';
 if(index!==4&&fits(0,-65))return 'above';
 return 'compact';
}
