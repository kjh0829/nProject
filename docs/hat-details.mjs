// The stitch coordinates below are measured on the part cut in the
// 218 × 245 portrait at (225, 5). Follow the same width, shift and drop
// as wardrobe_hats and pack_sculpt when the fitter changes the crown.
const fitted={
 cocoa:[.94,1,2],lilac:[1.035,0,0],chocolate:[1.04,0,0],peach:[1.035,0,1],
 silver:[.985,-1,1],milktea:[1.03,0,0],ebony:[.995,0,1],twins:[.985,0,1],moon:[1.015,-1,1]
};
const part=[.99,1,1];
const mens={part,comma:part,ronin:part,merlot:part,dandy:[.97,1,2],pomade:[.98,1,0]};
const centres={beret:106,blossom:106,coast:107,starlit:107,wizard:107,sprout:107,forest:109,cafe:109};

function embellish(c,key){
 const light=(x,y,rx,ry,colour)=>{
  c.save();
  c.translate(x,y);c.scale(rx,ry);
  const pool=c.createRadialGradient(0,0,0,0,0,1);
  pool.addColorStop(0,colour);
  pool.addColorStop(1,colour.slice(0,7)+'00');
  c.fillStyle=pool;c.fillRect(-1,-1,2,2);c.restore();
 };
 const edge=(path,colour,width)=>{
  c.strokeStyle=colour;c.lineWidth=width;c.stroke(new Path2D(path));
 };
 const flash=(x,y,r,colour)=>{
  light(x,y,r*2.2,r*1.6,colour);
  c.save();
  c.translate(x,y);c.scale(r,r);c.rotate(.22);
  c.fillStyle='#fffdf1';
  c.fill(new Path2D('M0 -1 Q.06 -.09 .8 0 Q.06 .08 0 1 Q-.06 .08 -.8 0 Q-.06 -.09 0 -1'));
  c.restore();
 };
 // Roll the crown into the far temple. Keep soft cloth reflections wide
 // and reserve the hard catchlights for the metal, faceted stones and dew.
 c.lineCap='round';c.lineJoin='round';
 light(172,133,41,42,'#34152c65');
 light(51,137,45,33,'#3916334d');
 switch(key){
  case 'beret':
  case 'blossom':{
   const spring=key==='blossom';
   light(95,88,44,26,spring?'#ffddd97a':'#ffffe7ac');
   light(110,124,24,15,'#781b3533');
   light(129,130,24,9,'#fff7daac');
   light(67,158,14,25,'#fff5c657');
   if(spring){
    edge('M109 127 Q134 121 150 123 Q170 123 172 132','#6d27376e',1.4);
    edge('M114 136 Q148 130 156 133','#ffe4a7c9',1.25);
    light(86,126,17,13,'#ffbd955e');
    flash(84,124,3.7,'#ffea9aad');flash(88,171,3.2,'#ffabc2b0');
   }else{
    edge('M107 126 Q123 123 129 123 Q159 115 167 125','#4a142f57',1.5);
    edge('M115 136 Q126 135 137 134 Q150 130 156 131','#ffe29dd2',1.2);
    light(89,130,17,12,'#ffa5264a');
    flash(88,129,4,'#ffdc7abd');flash(82,165,3,'#fff6cba0');
   }
   break;
  }
  case 'coast':
   light(119,92,49,15,'#fff5d896');light(163,108,19,14,'#2d184865');
   light(128,118,22,12,'#739de76b');
   edge('M99 134 Q137 120 166 120 Q175 121 182 127','#130c3578',1.9);
   edge('M103 131 Q136 119 158 117','#ffe69aac',1.35);
   light(82,125,15,15,'#ffbb543e');
   flash(81,119,4,'#ffdc7aaa');flash(168,116,3,'#ffe59faa');
   break;
  case 'starlit':
   light(96,83,40,21,'#a699fa73');light(154,125,27,13,'#837bde76');
   light(133,99,19,17,'#ffb8524f');light(80,125,12,11,'#fc62e987');
   light(62,176,14,30,'#a580f659');
   edge('M108 121 Q132 117 150 117 Q162 118 167 123','#ffe098bf',.85);
   edge('M110 132 Q142 128 156 130 Q168 132 171 138','#12053183',1.8);
   flash(143,86,5,'#ffcf70c5');flash(79,123,4.5,'#ffa2fead');
   flash(74,188,3.4,'#e8b1ffc7');
   break;
  case 'wizard':
   light(108,61,38,26,'#fb96d756');light(131,73,19,30,'#220c3a97');
   light(98,121,39,16,'#a474d75c');light(149,103,20,16,'#fb777754');
   light(49,142,46,14,'#19082697');light(183,148,24,13,'#20124b94');
   edge('M26 135 Q46 126 73 132 L106 139','#ffe29db0',1.15);
   edge('M131 119 Q144 105 152 113','#271027bc',1.65);
   flash(143,100,5.2,'#e6a5ffb5');flash(179,76,3.6,'#fff1aaaa');
   flash(101,97,3.4,'#ffbe71b0');
   break;
  case 'sprout':
   light(86,107,36,20,'#b1bf6b65');light(119,97,22,11,'#d3ed5f78');
   light(114,123,25,11,'#fff39070');light(77,151,19,19,'#6a370b55');
   light(63,172,14,13,'#ffe58e67');light(169,170,17,19,'#39201b60');
   edge('M91 133 Q102 121 113 120 Q131 112 145 118','#fff1adba',1.1);
   edge('M119 92 Q126 84 137 82','#fff9bda1',1);
   flash(130,86,3,'#fffcdbb6');flash(64,170,3.6,'#ffca60be');
   break;
  case 'forest':
   light(90,78,45,20,'#fafaaf73');light(131,104,32,9,'#441c2994');
   light(109,121,24,16,'#ffca6462');light(153,146,42,25,'#35142c76');
   light(45,151,23,19,'#3b182959');
   edge('M130 109 Q151 109 163 119','#280e1ca3',1.4);
   edge('M89 138 Q124 127 151 129','#ffe8ae9f',1.15);
   flash(112,97,3.7,'#ffdc86c2');flash(64,149,3.6,'#ffcf7bc8');
   break;
  case 'cafe':
   light(127,51,28,22,'#ffd78a78');light(148,71,28,17,'#5c1d278d');
   light(108,90,33,29,'#fff9daa2');light(131,112,24,17,'#fff7bb5b');
   light(102,139,24,12,'#59182a6b');light(82,129,17,12,'#ffaf6555');
   edge('M114 133 Q147 127 165 144','#481b2664',2.1);
   edge('M119 104 Q141 104 157 112','#fff3d0c4',1.3);
   flash(82,123,3.7,'#ffcc76cd');flash(84,157,3.1,'#ffd388a5');
   break;
 }
}

export function finishHat(c,hat,hair,sprite,density,mask,male,pixels){
 const key=hat.slice(4),cx=centres[key];
 if(!cx||!mask)return;
 const [,x,y,,,w,h]=sprite;
 const [span,shift,drop]=(male?mens:fitted)[hair.split('hair-').pop()]||[1,0,1];
 const rows=Math.min(h,(215-y)*density);
 if(rows<=0)return;
 const base=(pixels||c.getImageData(0,0,w,rows)).data;
 c.save();
 c.globalCompositeOperation='source-atop';
 c.scale(density,density);
 c.translate(225+cx+shift-x,5+drop-1-y);
 c.scale(span/.99,1);
 c.translate(-cx-1,0);
 embellish(c,key);
 c.restore();
 // Ignore the 1–12 alpha fringe baked into opaque textile. Restore
 // the exposed locks and original coverage, including lace and lining.
 const film=c.getImageData(0,0,w,rows),data=film.data;
 for(let i=0;i<data.length;i+=4){
  data[i+3]=base[i+3];
  if(mask[i+3]>12||base[i+3]<224){
   data[i]=base[i];data[i+1]=base[i+1];data[i+2]=base[i+2];
  }
 }
 c.putImageData(film,0,0);
}
