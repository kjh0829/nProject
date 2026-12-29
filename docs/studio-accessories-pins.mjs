import {bronze,gold,cream,light} from './studio-accessories-paint.mjs';

// Cast a raised bezel around a recess. A dark inner bevel separates the
// polished wire from the enamel even on pale shirts and in the small crop.
function bezel(b,path,colour,w=3.7){
 const {fill,line,metal}=b;
 fill(path,colour,bronze,w*1.98);
 line(path,metal(-31,-22,28,27),w*1.26);
 line(path,cream,w*.25,.53);
}
function leaf(b,x,y,a,s){
 const {at,linear,glow,line}=b;
 at(x,y,a,s,()=>{
  const d='M0 0Q-2 -27 24 -31Q51 -32 58 -39Q50 1 28 0Q7 -8 0 0Z';
  bezel(b,d,linear(3,-28,30,2,'#49722c','#b9dc50','#74972e','#3c6924','#264a30'),3.36);
  glow('M8 -14Q18 -30 33 -28L26 -23Z M30 -23L48 -30L42 -24Z');
  line('M1 -3Q17 -16 34 -19L51 -31',gold,2.24);
  line('M7 -7L18 -23M12 -8L24 -6M30 -16L39 -12','#456225',2,.64);
 });
}
function citrus(b){
 const {at,fill,line,linear,radial,glow,wire,stud,circle}=b;
 wire('M0 14V31',gold,4);
 wire(circle(0,25,4.6),gold,2.9);
 bezel(b,'M0 31C9 35 15 48 5 52Q-10 56 -10 45Q-10 38 0 31Z',
   radial(-3,35,16,light,cream,'#d39d69',cream),2.4);
 glow('M-7 44Q-7 38 0 34L-1 42Z');
 at(0,-11,0,1,()=>{
  for(let j=0;j<5;j++)at(0,0,j*Math.PI*.4,1,()=>{
   const petal='M-6 -4C-31 -23 -15 -43 1 -42Q20 -40 18 -21Q17 -10 5 -3Z';
   bezel(b,petal,radial(3,-23,23,'#ffb52e','#fc8d19','#f56a0f','#b7370c'),3.2);
   glow('M-14 -25Q-10 -37 0 -37Q-1 -33 -7 -31L-10 -25Z',.91);
   line('M-16 -26Q-9 -41 6 -39',light,1.6);
  });
  const pistils=linear(-9,-12,13,18,gold,cream,'#c07930',gold);
  for(let j=0;j<8;j++)at(0,0,j*Math.PI/4,1,()=>{
   wire('M0 0V-17',pistils,2.26);stud(0,-17,3.5);
  });
  fill(circle(0,0,8.3),gold,bronze,1.4);stud(0,0,6.5,true);
 });
}
function lemons(b){
 const {at,linear,wire,glow,stud,shadow}=b;
 wire('M-49 19Q-36 2 -17 7Q3 5 21 -7',linear(-47,21,17,-7,gold,cream,'#bc7027',gold),6.3);
 leaf(b,0,6,.19,.86);
 for(const [x,y,s,a] of [[-22,0,.93,.17],[11,11,.56,-.1]]){
  at(x,y,a,s,()=>{
   for(let j=0;j<5;j++)at(0,0,j*Math.PI*.4,1,()=>{
    bezel(b,'M-1 0Q-20 -12 -2 -26Q16 -12 2 0Z',
     linear(-10,-7,8,-12,'#ebcda3',light,'#f4ddbc','#c38c67'),2.75);
    glow('M-1 -4Q-8 -13 -2 -22L1 -13Z');
    shadow('M2 -4L5 -13L5 -6Z');
   });
   for(let j=0;j<5;j++)at(0,0,j*Math.PI*.4,1,()=>stud(0,-6.3,3.3));
   stud(0,0,4.1);
  });
 }
}
function apple(b){
 const {wire,metal,radial,glow,shadow,line}=b;
 leaf(b,-4,-14,.15,.72);
 wire('M-6 -13Q-5 -30 -12 -36L-8 -37',metal(-12,-39,-5,-15),6.3);
 const d='M-5 -12C-24 -32 -46 -12 -40 10C-36 29 -25 49 -9 39C-4 36 -3 36 1 39C22 52 39 3 30 -11Q22 -26 -5 -12Z';
 bezel(b,d,radial(-10,0,40,'#ff5560','#e0253c','#bf0f27','#790e27'),4.5);
 glow('M-34 -4Q-28 -19 -18 -15L-16 -12Q-24 -8 -29 0Z M-13 -10Q-9 -5 7 -10Q4 -1 -13 -10Z',.88);
 line('M-36 3Q-37 -8 -27 -16',cream,1.7,.85);
 shadow('M-34 7Q-17 38 -10 29Q-4 26 0 29Q12 33 27 -5Q28 19 12 34Q8 38 1 34Q-5 31 -11 34Q-26 42 -34 7Z',.36);
}
function melon(b){
 const {linear,radial,clip,at,line,glow}=b;
 const rind='M-50 -25L-24 -20Q0 -14 50 -25C63 52 -60 54 -50 -25Z';
 bezel(b,rind,linear(0,-26,0,30,'#748c38','#203f21','#4b8126','#172f12'));
 clip(rind,()=>{
  for(let j=-4;j<=4;j++)at(0,-20,j*.388,1,()=>{
   line('M-10 42L0 52L11 42L0 35Z',gold,2.1);
  });
 });
 bezel(b,'M-48 -25L-24 -20L0 -16L48 -25C37 32 -36 33 -48 -25Z',
  radial(0,-22,50,'#fff7ce','#ecf698','#b4d263'),2.5);
 for(let j=-4;j<=4;j++)at(0,-20,j*.289,1,()=>glow('M-1 25L-3 35L1 35L2 25Z',.32));
 bezel(b,'M-29 -22Q-19 -22 -14 -19Q-9 -16 -4 -18L2 -16L10 -18L16 -18L29 -22C25 9 -25 12 -29 -22Z',
  linear(0,-20,0,2,light,'#f5db98',cream),1.87);
 for(let j=-2;j<=2;j++)at(0,-21,j*.495,1,()=>{
  bezel(b,'M0 6C9 19 -8 19 0 6Z',linear(-3,10,4,10,'#ac601c',light,gold),.98);
 });
}
function gear(b){
 const {at,fill,line,circle,metal,star,stud,glow,linear}=b;
 at(-4,0,0,1,()=>{
  // The inner bore is deliberately transparent, including the card.
  const gear=new Path2D();
  for(let j=0;j<10;j++){
   for(const [delta,r] of [[-.3,34],[-.165,34],[-.15,43],[.15,43],[.165,34],[.3,34]]){
    const a=j*Math.PI*.2+delta;
    gear.lineTo(Math.sin(a)*r,-Math.cos(a)*r);
   }
  }
  gear.closePath();gear.moveTo(24,0);gear.arc(0,0,24,0,-2*Math.PI,true);gear.closePath();
  fill(gear,linear(-10,-38,16,42,'#ffed98','#e79f35','#f5bb55','#a4541b','#e79730'),bronze,5.4);
  line(gear,metal(-28,-34,26,37),2.9);
  line(gear,gold,1.8,.49);
  line(circle(0,0,27),cream,1.3,.81);
  for(let j=0;j<10;j++)at(0,0,j*Math.PI*.2,1,()=>glow('M-5 -41L4 -41L-3 -38L-4 -34Z',.79));
  star(31,11,18);stud(31,11,5.6);
 });
}
function rose(b){
 const {linear,radial,glow,shadow,wire,metal}=b;
 wire('M-39 42Q-13 27 -6 0',metal(-32,28,-24,41),5.2);
 bezel(b,'M-16 13Q-25 -16 3 -31L10 -36Q23 -47 31 -33Q49 -33 41 -17Q32 7 18 17Q2 26 -16 13Z',
  radial(13,-16,40,'#fba796','#ce3c59','#72132c'));
 bezel(b,'M1 -12L4 -32Q13 -31 30 -37Q38 -23 17 -13Z',linear(16,-35,28,-17,'#ffa598','#ba2741','#73152e'),2.5);
 glow('M12 -28L26 -34L19 -29Z');
 bezel(b,'M-17 17Q-32 -2 -12 -21Q4 -34 3 -42Q23 -24 10 -7Q4 8 -17 17Z',
  radial(-4,-16,26,'#ffc9b7','#ef7883','#b12b52'),2.85);
 glow('M-18 -6Q-15 -21 4 -33Q5 -26 -5 -20Z');
 bezel(b,'M-15 18Q-14 -12 15 -14Q38 -16 43 -26Q32 -12 29 2Q23 22 -1 22Z',
  linear(-3,-10,14,19,'#ffb1aa','#e56170','#9b2141'),3.1);
 glow('M-9 8Q-8 -4 14 -10L7 -3Z',.4);
 shadow('M10 12Q23 5 29 -7L22 7L13 13Z');
 leaf(b,-20,21,-1.59,.48);
 leaf(b,-22,24,.08,.63);
}
function north(b){
 const {at,fill,line,glow,stud,wire,metal,linear,star,circle}=b;
 wire('M0 27V49',gold,3.5);
 wire(circle(0,40,4.6),gold,2.5);
 stud(0,53,8.7,true);
 at(0,-10,0,1,()=>{
  // Asymmetric compass needles frame a cut amethyst.
  const d='M0 -44L11 -11L40 0L10 11L0 45L-11 11L-40 0L-11 -11Z';
  bezel(b,d,metal(-24,-34,24,33),3.7);
  fill('M0 -43L0 1L-10 -10Z M-39 0L0 0L-11 10Z M0 1L39 0L12 -9Z M0 44L0 0L10 11Z','#fff6c4',null);
  fill('M0 -43L10 -11L0 -1Z M0 42L-10 10L0 0Z M39 0L7 12L0 0Z','#9f591e',null);
  bezel(b,'M0 -20L16 0L0 21L-16 0Z',linear(-14,-8,10,14,'#22153b','#a088f1','#432372','#281246'),3.6);
  glow('M0 -17L0 0L-11 0Z M0 16V0L11 0Z',.47);
  line('M0 -15V12M-10 0H11','#2e1642',1);
  star(-5,-5,3);
 });
}
function orbit(b){
 const {at,linear,fill,line,glow}=b;
 const silver=linear(-26,-38,20,44,'#f3e1ce','#fffcf2','#aca298','#fbeada','#846d68');
 const band=d=>{
  line(d,'#55321c',8.7);line(d,silver,5.7);line(d,light,1.8);
 };
 band('M-48 15C-49 0 45 -26 48 -12');
 at(0,1,0,1,()=>{
  const pt=[],shape=new Path2D();
  for(let j=0;j<10;j++){
   const a=Math.PI*j/5,r=j%2?19:40;
   const v=[Math.sin(a)*r,-Math.cos(a)*r];
   shape.lineTo(...v);pt.push(v);
  }
  shape.closePath();fill(shape,silver,'#593522',5.3);line(shape,silver,2.7);
  for(const [j,v] of pt.entries()){
   const face=new Path2D();face.moveTo(0,0);face.lineTo(v[0]*.89,v[1]*.89);
   const [x,y]=pt[(j+1)%10];face.lineTo(.89*x,.89*y);face.closePath();
   const blue=j%2?linear(...v,0,0,'#38315d','#728bd0','#b6d2ff'):linear(...v,0,0,'#fffaff','#ccdffa','#7d93d9');
   fill(face,blue,'#5a5281',.61);
  }
  glow('M-1 -32L-1 -3L-8 -14Z M3 1L28 -8L15 4Z');
 });
 band('M-48 15C-42 30 53 -1 48 -12');
}
const pins={
 'citrus-lane-jewel':[citrus,.426],
 'lemon-fair-jewel':[lemons,.443],
 'apple-pier-jewel':[apple,.439],
 'melon-market-jewel':[melon,.436],
 'brass-tower-jewel':[gear,.423],
 'rose-gate-jewel':[rose,.447],
 'starlight-station-jewel':[north,.426],
 'aurora-jewel':[orbit,.455]
};
export function brooch(pen,id){
 const [paint,scale]=pins[id];
 pen.at(365,308,0,scale,()=>paint(pen));
}
