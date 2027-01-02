import {atelier,ink,bronze,gold,cream,light} from './studio-accessories-paint.mjs';

const gum='#c48a58',corkThread='#f8d7ab',navy='#292036',leather='#773f2f';
const styles={
 'acc-blossom':[blossom,31,-29,-64,'#b14f5b','#f39797'],
 'acc-coast':[shell,34,-28,-63,'#242139','#5a4864'],
 'acc-starlit':[book,33,-29,-63,'#332638','#785151'],
 'acc-forest':[trail,32,-38,-65,'#673523','#b16f48'],
 'acc-cafe':[barrel,33,-28,-59,'#86482e','#c58b60']
};

// The hanging strap goes over the actual garment silhouette. Its return
// disappears into the shoulder; the lower end stays free of the shirt mask.
function strap(b,male,x,y,base,rim,sash){
 const {c,line,fill,linear,metal,wire,stitch,stud,at}=b;
 // Keep both the shoulder return and buckle outside a diagonal dress sash.
 const path=sash?'M252 224Q252 272 250 302C248 353 249 406 '+x+' '+y:
  male?'M388 216Q387 263 385 296C382 343 344 404 '+x+' '+y:
  'M381 215Q380 259 378 295C375 339 342 397 '+x+' '+y;
 function webbing(){
  line(path,ink,18.2);line(path,rim,15.3);line(path,base,12.9);
  line(path,linear(sash?240:359,257,sash?264:395,267,'#36141f',rim,cream,base,rim),9.1,.45);
  for(const side of [-1,1]){
   c.save();c.translate(side*5.7,side*1.74);
   stitch(path,'#ebbd87',.75);c.restore();
  }
  c.save();c.translate(-3,0);line(path,cream,2,.27);c.restore();
 }
 c.save();c.beginPath();c.rect(sash?190:320,199,110,81);c.clip();
 c.globalCompositeOperation='source-atop';webbing();c.restore();
 c.save();c.beginPath();c.rect(sash?190:265,279,163,230);c.clip();webbing();c.restore();
 at(sash?249:male?377:372,325,sash?.02:male?.301:.274,1,()=>{
  const buckle='M-10 -13Q-10 -15 -8 -15H8Q10 -15 10 -13V12Q10 15 7 15H-7Q-10 15 -10 11Z';
  wire(buckle,metal(-9,-16,9,12),2.8);
  fill('M-8 3L8 3L8 19L0 28L-8 19Z',linear(-8,0,8,0,rim,base,rim,base),ink,1.1);
  line('M-5 4L-5 17L0 22L5 18',rim,1);
  wire('M-9 0H9M0 -7V2',gold,2.1);stud(0,13,2.6);
 });
 // A swivelling snap closes over the right bail of the short handle.
 // Keep the snap tangent to the final Bézier segment even at rest.
 // A fixed angle here used to flip the clasp on the first moving frame.
 const swivel=Math.atan2((sash?249:male?344:342)-x,y-(sash?406:male?404:397));
 at(x,y,swivel,1,()=>{
  wire('M0 -6C-15 -6 -10 8 0 7Q13 7 9 -3L5 -12',metal(-8,-4,9,4),3.62);
  fill('M-7 -21H8V-6L0 -2L-7 -6Z',linear(-7,0,7,0,rim,base,rim,base),ink);
  stud(0,-14,2.2);
 });
}

function handle(b,u,y,peak,base,rim){
 const {c,at,circle,wire,line,fill,linear,metal,stud,stitch}=b;
 const rise=(peak-y)*1.333;
 const path='M'+(-u)+' '+y+'C'+(-u+6)+' '+(y+rise)+' '+(u-6)+' '+(y+rise)+' '+u+' '+y;
 line(path,ink,9);line(path,rim,7);
 line(path,linear(-u,y,u,y,rim,base,rim,base,'#341c28'),5.1);
 c.save();c.translate(0,-2.3);line(path,cream,.75,.71);c.restore();
 stitch(path,rim,.58);
 for(const k of [-1,1]){
  at(u*k,y,-k*.36,1,()=>{
   // Leather tabs fasten the ring to the body, even on the sloped book.
   fill('M-3 7Q0 4 3 7L6 23H-4Z',linear(-4,7,5,9,rim,base,rim),ink,1.13);
   wire(circle(0,3,5.1,6.1),metal(-4,-4,6,7),2.8);
   fill('M-4.8 -11H4.8V-2L1 0L-4.8 -1Z',metal(-5,-8,5,-7),bronze,1.21);
   stud(0,-5,1.82);
  });
 }
}

function sakura(b,x,y,r,angle){
 const {fill,line,at,linear,stud,glow}=b;
 at(x,y,angle,r/12,()=>{
  for(let i=0;i<5;i++)at(0,0,i*Math.PI*.4,1,()=>{
   fill('M0 0C-9 -5 -5 -16 -1 -12L0 -10Q4 -15 5 -10Q6 -5 0 0Z',
    linear(-5,-7,5,-10,'#fcbeaf','#fff2e2','#ffd6c7','#f19592'),'#9b534a',.72);
   glow('M-3 -5Q-5 -11 -2 -12L-1 -9Z',.83);
   line('M0 0L-1 -6M0 0L2 -5','#d18f64',.81);
   stud(-1,-6,.74);stud(2,-5,.68);
  });
  stud(0,0,2.1);
 });
}
function blossom(b){
 const {fill,line,wire,linear,radial,glow,shadow,at,stud,clip,metal}=b;
 const small='#b04a59',pink='#ffd4c4',berry='#793343',creamPink='#fff1df';
 const pouch='M-31 -20Q-52 -12 -61 17Q-68 34 -58 40Q-58 53 -38 58Q-27 69 -9 65Q13 75 25 64Q44 62 48 53Q67 46 58 31Q69 16 50 -7Q42 -18 29 -22Z';
 fill(pouch,radial(-12,-3,69,creamPink,pink,'#f9b5a9','#d58687','#934956'),berry,1.59);
 clip(pouch,()=>{
  // Alternating silk pleats converge at the drawstring casing.
  for(const [u,to,k] of [[-27,-56,-8],[-19,-36,-4],[-7,-12,5],[4,24,9],[14,45,8],[23,58,6]]){
   const path='M'+u+' -22Q'+(to+k)+' 11 '+to+' 62L'+(to-6)+' 69Q'+(to-3+k)+' 22 '+(u-4)+' -20Z';
   fill(path,linear(u-3,-10,to+13,51,'#8f3b49','#d97979','#c06976','#f4afa4'),null,0,.55);
   line('M'+(u+2)+' -17Q'+(to+k+2)+' 13 '+(to+4)+' 54',creamPink,2.5,.57);
  }
  shadow('M-48 -23Q-22 -5 27 -15Q44 31 44 66L64 47L72 -29Z',.14);
  for(let i=-6;i<13;i++){
   line('M-64 '+(i*6)+'l128 31',cream,1,.15,[.35,1.73]);
  }
 });
 glow('M-59 24Q-57 -1 -31 -13Q-55 6 -51 36Z M-14 14Q-6 -6 6 -9Q-4 5 -4 35Z',.65);
 // Doubled over edge. The underside is darker at each pinch.
 fill('M-33 -26Q-45 -38 -29 -43Q-18 -51 -8 -41Q-2 -45 6 -40Q16 -53 24 -44Q40 -48 39 -37Q37 -29 23 -21L8 -17L-23 -19Z',
  linear(0,-46,0,-18,'#f1a596','#bf6664','#914454'),berry,1.3);
 fill('M-33 -26Q-46 -37 -34 -41Q-29 -46 -17 -36Q-6 -27 5 -37Q15 -44 20 -38Q27 -34 37 -41Q43 -34 24 -20Q-9 -13 -33 -26Z',
  linear(-32,-32,35,-32,pink,light,'#d98f80',pink,light,'#d38379',pink,light,'#d38379'),berry,1.24);
 line('M-34 -41Q-29 -46 -17 -36Q-6 -27 5 -37Q15 -44 20 -38Q27 -34 37 -41',creamPink,1.85);
 shadow('M-22 -40Q-24 -29 -14 -22L-22 -26Z M8 -35Q-1 -28 1 -21L7 -25Z M22 -36L18 -21L12 -19Z');
 const sprig='M-55 32Q-51 12 -36 7M-47 39Q-33 55 -18 55Q1 52 8 34';
 wire(sprig,metal(-43,17,0,55),1.08);
 for(const [x,y,a] of [[-47,15,-.65],[-39,16,.67],[-33,47,-.52],[-3,48,-.81],[7,36,.31]]){
  at(x,y,a,1,()=>fill('M0 2Q-5 -2 0 -8Q6 -2 0 2Z',metal(-3,-5,3,1),bronze,.62));
 }
 sakura(b,-44,32,12,.32);sakura(b,-29,23,7,-.21);sakura(b,-21,54,13,.11);
 const tie='M-30 -23Q-27 -17 13 -21C-26 -21 -13 27 12 -20C38 -35 62 -4 39 -10L13 -20Q33 6 31 23M16 -17Q46 -4 48 15M12 -16Q39 17 45 48';
 line(tie,berry,6.3);line(tie,'#cf606a',4.73);
 line(tie,'#ffb8b0',3.6,.98,[1.15,2.64]);
 line(tie,creamPink,1.03,.8);
 for(const [x,y,a] of [[31,23,.2],[48,15,-.47],[45,48,-.14]]){
  at(x,y,a,1,()=>{
   fill('M-1 1C-12 8 -9 23 -2 19L1 15C9 21 14 11 1 1Z',linear(-6,7,10,11,'#da646f',pink,light,'#e37a70'),berry,1);
   line('M0 6L0 12',light,.84);
   stud(0,0,4.2);
   line('M-4 3L4 3',gold,1.7);
  });
 }
 sakura(b,13,-21,13,.32);
}
function shell(b){
 const {fill,linear,radial,glow,shadow,at,line,clip,wire,metal,stud,circle}=b;
 const shell='M-44 -13Q-23 -21 0 -31Q22 -21 46 -13Q81 1 55 37C41 74 -47 72 -59 37Q-73 7 -44 -13Z';
 fill(shell,linear(-55,43,57,35,navy,'#63506a','#1b152a','#4b4257',navy));
 line('M-46 -9Q-61 0 -59 19M45 -9Q56 -3 57 11',cream,1.5,.68);
 const nacre=['#a8cbc7','#dbe3da','#bfded9','#dde5dc'];
 // The lobes hinge on a single pearl. Work from the outermost pair to
 // the tall centre to preserve a continuous golden rim at every join.
 for(let i=3;i>=0;i--)for(const sign of i?[-1,1]:[1]){
  at(0,46,.363*i*sign,1,()=>{
   const h=86-[0,6,13,20][i],end=-h;
   const petal='M-3 1L-14 '+(end+16)+'C-18 '+(end-5)+' 18 '+(end-5)+' 14 '+(end+16)+'L4 1Z';
   fill(petal,linear(-15,-32,13,-35,'#4e7780',nacre[i],light,nacre[i],'#4f7c89'),bronze,3.62);
   clip(petal,()=>{
    fill(petal,radial(-3,end+11,h*.93,'#e5f8f0ab','#b1dace31','#f6a48332','#17435d96'),null);
    for(let j=-3;j<=3;j++)line('M0 -6L'+(j*3)+' '+(end+10),light,.62,.29);
    glow('M-6 '+(end+18)+'q2 -12 9 -10L0 -33Z',.52);
    shadow('M7 '+(end+18)+'l6 2L3 -8Z',.18);
   });
   line(petal,metal(0,end-10,14,0),2.12);
   line('M-11 '+(end+25)+'Q-15 '+(end+1)+' 0 '+(end+5),light,1.08,.91);
  });
 }
 for(const k of [-1,1])at(0,46,0,k,()=>{
  fill('M5 4Q21 4 38 -6Q29 14 8 11Z',metal(16,-4,21,13),bronze);
  line('M10 7L31 0',light,1.1);
 },1);
 const rim=circle(0,46,14.7);
 wire(rim,metal(-12,31,11,58),3.9);
 stud(0,46,12.8,true);
}
function book(b){
 const {c,fill,line,linear,glow,shadow,at,stud,star,stitch,metal,clip,wire}=b;
 const cover=linear(-43,-19,69,32,'#201930','#4e435c','#2b213f','#49384d','#1a1527');
 const pages='M-56 -20L-41 -23L-28 47L-60 38L-63 32Z';
 at(0,7,-.126,1,()=>{
  fill('M-66 28L-61 -18Q-60 -29 -46 -30L48 -29L65 43L-31 51L-64 42Z',cover,ink,2.1);
  fill(pages,linear(-64,5,-34,3,'#9e5935','#edc28c',cream,'#efbf82'),bronze,1.24);
  clip(pages,()=>{
   for(let j=0;j<11;j++)line('M'+(-55+j)+' -20L'+(-66+3.52*j)+' 47','#a7583c',.68,.76);
   shadow('M-64 -24L-32 -24L-34 17Q-40 -13 -65 -10Z');
  });
  line('M-48 -17L-33 42L-57 36L-57 32',light,1.14);
  const flag='M-29 35L-10 32L-8 67L-18 60L-28 67Z';
  fill(flag,cover,bronze,2.5);line(flag,gold,1.34);star(-19,50,6.8);
  const front='M-52 -28Q-46 -31 -38 -31L50 -28Q55 -29 56 -21L67 36Q67 42 59 42L-29 47Z';
  fill(front,cover,ink,2.14);
  shadow('M-54 -26L-35 46L-29 48L-42 -29Z');
  const trim='M-43 -25L51 -23L62 36L-28 41Z';
  wire(trim,metal(-30,-16,46,36),1.71);
  stitch('M-35 -22L47 -20L58 32L-26 38L-37 -16',gold,.61);
  // Corner filigree is mirrored around the tilted covers.
  for(const [x,y,k,s] of [[-42,-24,1,1],[50,-22,-1,1],[-27,40,1,-1],[60,35,-1,-1]]){
   at(x,y,-.12,k,()=>{
    fill('M0 0L16 2Q5 0 2 16Z',metal(0,0,7,10),bronze,1);
    wire('M12 3Q8 11 5 5Q11 7 12 12',gold,1.1);
    stud(2,2,1.42);
   },s);
  }
  const orbit='M-22 29C-35 0 39 -30 53 -2C67 28 -12 41 -27 29';
  wire(orbit,metal(-10,-12,35,39),1.36);
  fill('M39 -17C25 -14 27 2 41 1Q33 11 25 5C12 -5 24 -22 39 -17Z',metal(22,-17,35,3),bronze,.81);
  line('M24 -12Q18 -6 26 1',light,1.19);
  for(const [x,y,r] of [[-24,2,7],[-13,-12,4],[-18,19,3],[37,16,5],[49,8,3],[-33,-11,2]])star(x,y,r);
  const belt='M-10 -31L7 -30Q13 -25 15 5L19 36Q18 44 11 45H-2Q3 42 1 31L-3 -16Q-5 -28 -10 -31Z';
  c.save();c.translate(3,1);shadow(belt,.64);c.restore();
  fill(belt,linear(-7,5,18,2,'#261c2c','#594460','#2f273e','#59435b','#151327'),bronze,2.6);
  line(belt,metal(-2,-30,27,38),1.18);
  stitch('M-3 -27L5 22L7 41M7 -24L15 18',gold,.63);
  wire('M-5 -4L14 -4L19 15L10 21L-2 15Z',metal(-2,-2,18,18),2.7);
  star(7,9,11.6);stud(7,9,2.95);
  glow('M-45 -27L-13 -28L-26 -26ZM18 -26L42 -24L29 -24Z');
 });
}
function trail(b){
 const {c,fill,line,linear,glow,shadow,at,clip,wire,metal,stud,stitch,star,circle}=b;
 const twill=linear(-64,13,60,6,'#4e4230','#998054','#c2aa74','#8b734a','#806440','#685033');
 const body='M-56 -20Q-48 -27 -39 -26L49 -27Q63 -26 64 -11L63 40Q64 60 44 63L-45 64Q-67 64 -68 48Z';
 fill(body,twill,ink,1.9);
 fill('M-56 -19Q-70 -2 -69 11L-59 15L-70 48Q-66 58 -50 62L-39 -19Z',linear(-72,-8,-44,-7,'#614832','#b69764','#5f472d','#422f26'),ink,1.26);
 line('M-57 22L-61 49L-59 55',cream,1.14,.68);
 const cover='M-67 0L-55 -25Q-52 -30 -39 -29L49 -28Q62 -26 66 -14L72 -4L61 4L-55 10Z';
 fill(cover,linear(0,-30,1,12,'#beaa73','#776342','#402e24'));
 fill('M-54 -25L-44 -31H54Q61 -30 67 -5L59 3L-38 7Q-47 6 -49 -2Z',twill);
 line('M-52 -26Q-46 -30 -33 -28L38 -28',cream,1.33);
 stitch('M-51 -24L-45 -3Q-44 5 -36 4L60 1L64 -5L57 -22');
 for(const x of [-19,36]){
  at(x,4,-.027,1,()=>{
   const pocket='M-24 2Q-22 -5 -14 -5H14Q23 -6 24 4L25 38Q28 56 15 56L-16 56Q-26 55 -25 42Z';
   c.save();c.translate(-3,2);shadow(pocket,.61);c.restore();
   fill(pocket,linear(-26,0,24,-2,'#4b412c','#b99661','#ab8c5c','#877248','#c1ae7a','#796139'),ink,1.32);
   clip(pocket,()=>{
    for(let j=0;j<14;j++)line('M-29 '+(j*3.75)+'l58 7','#482d21',1.12,.25,[.4,1.42]);
   });
   stitch('M-21 14V47Q-21 52 -12 52H17Q22 51 21 44V15',corkThread);
   shadow('M-25 10L25 13V21L-24 24Z',.45);
   fill('M-24 0Q-23 -5 -16 -5H19Q25 -4 25 3L24 12Q21 18 14 18L-15 19Q-26 18 -24 0Z',
    linear(0,-4,0,19,'#c1ae7a','#9c8452','#987745','#bc9a60'),'#4d352a',1.41);
   stitch('M-21 -1L-21 10Q-21 16 -13 16L18 15L21 11L22 -1');
   const belt='M-7 -14L4 -15Q9 -15 8 -4L8 49L5 58H-8Q-5 51 -7 38Z';
   fill(belt,linear(-8,1,8,0,leather,'#be7351',leather,'#994a39','#4c2825'));
   line('M-4 -12L-4 48',corkThread,1,.73);
   stitch('M5 -12L5 50',corkThread,.65);
   for(const v of [-8,0,7])stud(1,v,1.2);
   wire('M-8 12Q-9 10 -5 10H6Q9 10 9 14V26Q8 28 5 28H-6Q-9 28 -9 25ZM0 10V17',metal(-8,9,9,29),2.4);
  });
 }
 // Topographical scroll and compass attached to the same leather loop.
 at(29,-30,.13,1,()=>{
  shadow('M-32 6L31 -4L33 13L-25 18Z',.61);
  fill('M-30 -8Q-25 -16 15 -8L27 -14Q37 -4 33 6Q27 14 -5 10L-28 12Z',linear(2,-12,5,11,gum,cream,'#efd3a4','#b68053'));
  fill(circle(-29,2,5,10),linear(-34,0,-24,0,gum,light,gum),bronze,1.13);
  fill(circle(-29,2,2.4,6.5),leather,bronze,1);
  line('M-24 -9L16 -5L21 -8M-22 9L26 7',light,.91);
  line('M-3 -10L1 -6L4 8',leather,6);line('M-3 -10L1 -6L4 8',gum,1.45);
  const rim=circle(7,9,11);fill(rim,'#78442c',bronze,2.45);wire(rim,metal(-6,-4,16,18),2);
  star(7,9,9.2,8);stud(7,9,2.6);
 });
 glow('M-39 -24L-21 -26L-12 -23Z M-34 4L-24 5L-36 7Z',.33);
}
function barrel(b){
 const {c,fill,line,linear,radial,clip,at,stud,stitch,circle,shadow,glow}=b;
 const knit=linear(-15,-26,-10,54,'#b97854','#fff7eb','#ffe6ca','#f2cea8','#edcaaa','#ab6f4f');
 // A rolled end cap and cables crossing the length of the muff.
 at(0,8,-.113,1,()=>{
  const cylinder='M-49 -27L42 -28Q70 -28 70 9Q70 49 46 49L-51 46Z';
  fill(cylinder,knit,leather,1.75);
  clip(cylinder,()=>{
   for(let q=-32;q<=63;q+=10){
    for(let j=-1;j<4;j++){
     const y=j*24-28+(q%20);
     const wave='M'+q+' '+y+'q9 6 0 12q-10 7 0 13';
     line(wave,'#89432a',8.6,.39);line(wave,knit,7);
     line(wave,light,1.81,.91,[6,3]);
    }
   }
   fill(cylinder,linear(-30,2,69,0,'#4c201d63','#ffdda13b','#fff9bf07','#73391b30','#451e2229'),null);
   shadow('M-24 -27Q-9 12 -25 44L-47 46L-45 -27Z',.26);
  });
  const cap=circle(-45,9,24,36);
  fill(cap,radial(-52,4,37,light,'#edc49d','#a67451'),leather,2.1);
  line(cap,'#83442e',7.6);line(cap,knit,6);stitch(cap,cream,2);
  const capRing=circle(-45,9,18.7,29.5);
  line(capRing,'#b16b48',2.4);line(capRing,cream,.83);
  at(-45,9,0,.66,()=>{
   for(let j=0;j<6;j++){
    const petal='M0 0L-1 -21M-9 -16L0 -9L7 -16';
    line(petal,'#c38a68',5.1);line(petal,cream,3.69);line(petal,light,1.1,.85);
    c.rotate(Math.PI/3);
   }
   stud(0,0,4.3,true);
  },1);
  line('M-39 -24Q-6 -16 -25 38','#8b4d36',10.5);
  line('M-39 -24Q-6 -16 -25 38',knit,9);
  for(let j=-20;j<=35;j+=5){
   const n=-19-.012*(j-5)*(j-5);
   line('M'+(n-4)+' '+j+'q3 -1 7 2','#985836',1.18,.55);
  }
  shadow('M-7 -29L50 -32Q62 0 69 32L43 37L37 10L17 44L3 32L20 -4L-6 1Z',.32);
 });
 const ribbon='M25 -11Q13 10 2 41L18 38L24 53Q35 25 33 2L44 33L49 18L67 24Q59 -1 36 -21Z M23 -16Q-10 -60 -10 -12Q-7 4 24 -12L58 0Q67 -38 48 -34L30 -24Z';
 fill(ribbon,linear(4,-24,55,15,'#f5b996','#a24b39','#7a3526','#f7c29b','#9b4230'),leather,1.84);
 clip(ribbon,()=>{
  for(let j=-7;j<=9;j++){
   const check='M'+(j*11)+' -53l35 113M-17 '+(j*11)+'l102 -27';
   line(check,'#ffdfb9',5.1,.56);line(check,'#fff2d6',1.2,.67);
   c.save();c.translate(5,6);line(check,leather,1,.63);c.restore();
  }
  shadow('M14 -12L46 -22L23 -8L7 -5L-7 -9Z M27 -4L34 -4L21 41Z M31 -18L66 24L49 17Z',.51);
 });
 fill('M-9 -12Q-5 -18 14 -16L24 -14Q4 3 -9 -12Z',linear(-1,-15,1,-4,ink,leather,gum),leather);
 line('M-8 -11Q-2 -17 16 -15',cream,1.15);
 fill('M21 -19Q22 -25 32 -22L36 -10Q32 -4 24 -7Z',linear(19,-16,34,-12,gum,'#a25741',leather),'#6a3028');
 // Fine alternating tufts retain the ball's irregular contour at full size.
 at(48,-20,0,1,()=>{
  const tuft=new Path2D();
  for(let j=0;j<78;j++){
   const a=j*2*Math.PI/78,r=(j%2?16:19)+Math.sin(j*7.69);
   tuft.lineTo(r*Math.sin(a),r*Math.cos(a));
  }
  tuft.closePath();
  fill(tuft,radial(-5,-9,27,'#ffe4ae','#f2b36b','#c37942','#7f3f28'),leather,.85);
  for(let j=0;j<26;j++)at(0,0,j*2.4,1,()=>{
   const d=(j%3+1)*4;
   line('M0 '+d+'q3 1 1 5',j%2?cream:leather,.91,.47);
  });
  glow('M-12 -5Q-11 -14 0 -13L-8 -10Z',.5);
 });
}
// Torso tilt already applies at the shoulder. Keep the bag upright at the
// hip, allowing soft bags to travel a little farther than the bound book
// and the stiff trail case. The near wrist passes the broadest cases first.
function carry(id,male,motion){
 const {pose='idle',tilt=0,wave=0,joy=1,step=1,trail=0}=motion||{};
 const travel=id==='acc-forest'||id==='acc-starlit'?.64:1;
 const wide=id==='acc-forest'||id==='acc-cafe';
 const satchel=id==='acc-bag';
 const clearance=satchel?0:(male?13:9)+(wide?6:0);
 // The case flap and barrel bow pass beside the wrist even at rest.
 // The cut-out satchel is narrower and already clears both sets of fingers.
 const rest=satchel?0:wide?(male?15:11):(male?7:3);
 let dx,roll,lift;
 if(pose==='wave'){
  dx=clearance+2+wave*travel*2;
  roll=.016*wave*travel;
  lift=0;
 }else if(pose==='victory'){
  dx=-7*travel*joy;
  roll=-.043*travel*joy;
  lift=4*joy;
 }else if(pose==='runway'){
  // A heavy bag follows the hip a little after the foot lands. Use
  // the same settling interval as the hem, with zero lag at both ends.
  const swing=Math.max(0,step+trail*(travel===1?4:6));
  dx=rest+(clearance+6*travel-rest)*swing;
  roll=-.043*travel*swing;
  lift=.38*rest*(1-step)+3*step;
 }else{
  if(satchel&&!tilt)return;
  // During a fitting, keep the buckle on the shoulder but let the bag
  // hang from the lower ring instead of rotating with the whole torso.
  dx=rest+tilt*115*travel;
  roll=tilt*.18;
  lift=.38*rest+tilt*24;
 }
 // Keep the fitted height at rest. Lateral motion towards the shoulder
 // lets out a little more vertical strap.
 return {dx,dy:dx*.38-lift,angle:roll-tilt};
}

export function handbag(pen,id,male,card,motion,sash){
 const [paint,u,y,peak,base,rim]=styles[id];
 const move=!card&&carry(id,male,motion);
 const {dx,dy,angle}=move||{dx:0,dy:0,angle:0};
 const x=269+dx,Y=501+dy;
 if(!card){
  // The strap ends at the rotating handle ring, not the bag centre.
  const a=Math.cos(angle),b=Math.sin(angle),ring=sash?-u:u;
  strap(pen,male,x+ring*a-y*b,Y+ring*b+y*a,base,rim,sash);
 }
 pen.at(x,Y,angle,1,()=>{
  handle(pen,u,y,peak,base,rim);
  paint(pen);
 });
}

// The original post satchel is a single photographed layer. Its shoulder
// return has already been clipped to the shirt. Articulate only the loose
// webbing between the buckle (y=352) and the brass snap (x=331,y=426).
export function drawSatchel(ctx,cut,x,y,w,h,male,motion,sash){
 const move=carry('acc-bag',male,motion);
 if(!move&&!sash)return ctx.drawImage(cut,x,y,w,h);
 const {dx,dy,angle}=move||{dx:0,dy:0,angle:0};
 const buckle=352,snap=426,length=snap-buckle;
 const slice=(from,to)=>ctx.drawImage(cut,0,(from-y)*cut.height/h,cut.width,
  (to-from)*cut.height/h,x,from,w,to-from);
 if(sash){
  // Preserve the photographed bag and chain below the bail. Only its
  // stitched-in diagonal strap is replaced. The bail follows the hip.
  ctx.save();
  ctx.translate(331+dx,snap+dy);
  ctx.rotate(angle);
  ctx.translate(-331,-snap);
  ctx.clip(new Path2D('M211 447H290V476H330V580H211Z'));
  slice(447,y+h);
  ctx.restore();
  const a=Math.cos(angle),b=Math.sin(angle);
  ctx.save();
  strap(atelier(ctx),male,331+dx-30*a-51*b,snap+dy-30*b+51*a,'#713e32','#b4774d',true);
  ctx.restore();
  return;
 }
 // Overlap the opaque webbing by a few camera units at both joints for
 // low resolution avatars and for the sloping top edge of the snap.
 slice(y,buckle+2);
 ctx.save();
 ctx.translate(0,buckle);
 ctx.transform(1,0,dx/length,1+dy/length,0,0);
 ctx.translate(0,-buckle);
 slice(buckle-1,snap+2);
 ctx.restore();
 ctx.save();
 ctx.translate(331+dx,snap+dy);
 ctx.rotate(angle);
 ctx.translate(-331,-snap);
 slice(snap-2,y+h);
 ctx.restore();
}
