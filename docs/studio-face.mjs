// All landmarks use the original 680 × 1060 studio camera. Keep the photographed
// jaw, ear, nose and neck. Rebuild just the brow, eye and mouth panels of the
// calm plate from the surrounding skin, before laying down any expression ink.
import {rgb} from './atelier-color.mjs';

const clamp=v=>Math.max(0,Math.min(1,v));
const mix=(x,y,t)=>x+(y-x)*t;
export function clearFeatures(p,x,y,w,d,male){
 const col=u=>Math.floor((u-x)*d),row=v=>Math.floor((v-y)*d);
 const index=(i,j)=>4*(j*w+i);
 const panels=[
  [male?307:302,351,146,male?182:184],
  [male?352:356,380,147,male?182:186]
 ];
 for(const [left,right,top,base] of panels){
  for(let j=row(top);j<row(base);j++){
   const v=y+(j+.5)/d;
   // The far temple tapers below the eye. Keep the original edge ink.
   let edge=right;
   if(right===380){
    let i=Math.min(w-1,col(389));
    while(i>col(360)&&p[index(i,j)+3]<230)i--;
    edge=x+(i+.5)/d-.99;
   }
   for(let i=col(left);i<col(edge);i++){
    const u=x+(i+.5)/d;
    const t=clamp(Math.min((u-left)/3,(edge-u)/(right===380 ? .6:3),(v-top)/3,(base-v)/3));
    if(!t)continue;
    const a=index(right===380?Math.min(i,col(374)):i,row(top-1));
    const b=index(right===380?Math.max(col(362),Math.min(i,col(371))):i,row(base+1));
    const k=index(i,j);
    for(let c=0;c<3;c++){
     const low=(p[b+c]+p[b+c-d*4]+p[b+c+d*4]+p[b+c+d*8]+p[b+c-d*8])*.2;
     p[k+c]=mix(p[k+c],mix(p[a+c],low,(v-top)/(base-top)),t);
    }
   }
  }
 }
 const top=male?198:201,base=male?213:219;
 for(let j=row(top);j<row(base);j++){
  const v=y+(j+.5)/d;
  for(let i=col(330);i<col(364);i++){
   const u=x+(i+.5)/d;
   const t=clamp(Math.min(u-330,Math.min(364,364-(v-209)*.85)-u,v-top,base-v)/3.5);
   const a=index(col(330),j),b=index(col(363),Math.min(j,row(209))),k=index(i,j);
   for(let c=0;c<3;c++)p[k+c]=mix(p[k+c],mix(p[a+c],p[b+c],(u-330)/34),t);
  }
 }
}
export function drawFace(c,male,skin,face,shape,eyes,lids){
 const t=brushes(c);
 c.save();c.lineJoin=c.lineCap='round';
 const smile=face==='sparkle'||face==='wink';
 const blush=smile ? .25:face==='surprise' ? .18:face==='chic' ? .06:.125;
 const glow=skin==='cocoa'?'#e2635a':'#ee5c53';
 t.glow(320,185,17,8.2,glow,blush);
 t.glow(369,188,8.1,7.5,glow,blush);
 for(const far of [false,true]){
  eye(t,male,face,shape,eyes,far,lids);
  brow(t,male,face,shape,far);
 }
 mouth(t,male,face,skin);
 c.restore();
}

const night='#221423',sugar='#fff8e8';
const pigment=(a,b,v)=>'rgb('+a.map((x,i)=>Math.round(mix(x,b[i],v))).join()+')';
function brushes(c){
 function paint(d,color,opacity=1,width){
  const p=typeof d==='string'?new Path2D(d):d;
  c.globalAlpha=opacity;
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke(p);}
  else{c.fillStyle=color;c.fill(p);}
  c.globalAlpha=1;
 }
 const line=(d,h,w=.5,a=1)=>paint(d,h,a,w);
 function oval(x,y,rx,ry,col,opacity=1,angle=0){
  const p=new Path2D();p.ellipse(x,y,rx,ry,angle,0,2*Math.PI);paint(p,col,opacity);
 }
 function grade(x,y,u,v,...tones){
  const g=c.createLinearGradient(x,y,u,v);
  tones.forEach((tone,i)=>g.addColorStop(i/(tones.length-1),tone));
  return g;
 }
 function glow(x,y,w,h,col,a){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,col);g.addColorStop(1,col.startsWith('#')?col+'00':col.replace('rgb(','rgba(').replace(')',',0)'));
  oval(0,0,1,1,g,a);c.restore();
 }
 return {c,paint,line,oval,grade,glow};
}

// A fixed iris behind the lid, including its dark rim, radial fibers, light
// entering from below and a single reflected star on the bright expression.
function iris(t,male,face,shape,eyes,far){
 const {c,paint,line,oval,grade,glow}=t;
 const dye=rgb(eyes);
 const base=dye||(male?[47,121,151]:[227,72,123]);
 const shade=v=>pigment(base,v<0?[18,10,33]:[255,247,219],Math.abs(v));
 const soft=shape==='soft',sharp=shape==='sharp';
 const r=(soft?1.074:sharp ? .984:1)*(face==='surprise' ? .94:1);
 const w=(male?4.95:6.38)*r,h=(male?5.2:7.11)*r;
 const spec=face==='sparkle',dir=far?-1:1;
 // The short, far iris remains aligned with its longer counterpart.
 c.save();
 c.scale(w/6,h/7);
 oval(0,0,6.55,7.72,night);
 oval(0,0,5.94,7.09,grade(0,-7,0,7,night,shade(-.89),shade(-.54),shade(.06),shade(.56)));
 const disc=new Path2D();disc.ellipse(0,0,5.95,7.1,0,0,Math.PI*2);
 c.clip(disc);
 glow(0,5,5.9,4.8,shade(.48),.74);
 for(let j=0;j<15;j++){
  const a=(j+.42)/15*Math.PI,u=Math.cos(a),v=Math.sin(a);
  const k=.7+.08*Math.cos(j*6.85);
  line('M'+(u*5.9*k)+' '+(v*7*k)+'L'+(u*5.4)+' '+(v*6.5),j%3?sugar:night,.32,.26);
 }
 oval(0,.2,3.27,3.8,shade(-.66),.31);
 oval(0,-.53,male?2.6:1.78,male?3.61:2.85,grade(0,-2,0,3,'#110f21','#211322',shade(-.75)));
 paint('M-4.8 3.2Q-.8 8.9 4.2 3.7Q.4 6.8-4.8 3.2',shade(.8),.58);
 oval(-2.5*dir,4.4,.55,.87,sugar,.5,.32*dir);
 oval(2.97*dir,3.84,.45,.54,sugar,.6);
 if(spec){
  c.save();c.translate(.12,-.41);c.rotate(.17*dir);
  glow(0,0,5.4,5.4,'#fff2ab',.6);
  const star='M0 -4Q.46 -.52 3.78 -.19Q.61 .44 .21 4Q-.6 .72 -3.67 .28Q-.55 -.4 0 -4Z';
  line(star,'#ffc673',1.07,.81);
  paint(star,grade(-2,-2,1,2,'#ffe0a2','#fffffc','#fff4b3'));
  c.restore();
  oval(3.13,-2.68,.94,1.18,'#ffffff');
 }else{
  const x=dir*(male?-2.71:1.92);
  glow(x,-2.42,2.89,2.66,'#ffefe9',.44);
  oval(x,-2.42,male?1.22:.98,male ? .97:1.06,'#ffffff',.98,.13);
  oval(x+dir*1.24,-1.43,.37,.46,'#ffffff',.88);
  oval(-3.15*dir,-.92,.58,.47,'#d4e7ff',.59);
  oval(-3.46*dir,-1.55,.27,.25,'#ffffff',.76);
  oval(3.34*dir,1.66,.42,.39,'#fffffb',.78);
  oval(.3,4.89,.83,.53,'#fffce9',.58);
 }
 c.restore();
}

// Outer corner, two control points and inner corner, then the two lower
// control points. The pupil anchors each curve in both open and half-closed frames.
function outline(male,face,shape){
 const soft=shape==='soft',sharp=shape==='sharp';
 const a=male
  ? [-12.1,-3.14,-3.1,-4.5,7.2,-2.15,14.3,2.3,5.8,6.3,-6.2,6.4]
  : [-13.65,-4.56,-7.08,-8.64,8.81,-11.23,14.73,2.58,10.12,9.46,-9,9.43];
 if(soft){
  a[0]+=1.04;a[1]+=male?1.78:2.81;a[3]-=male?2.72:1.43;a[5]-=male?1.76:.85;
  a[9]+=male?1.86:1.73;a[11]+=male?2.17:1.93;
 }else if(sharp){
  a[0]-=1.82;a[1]-=1.47;a[3]+=male ? .04:.42;a[5]+=male ? .61:.96;
  a[9]-=male ? .32:1.1;a[11]-=male ? .74:1.62;
 }
 if(face==='sparkle'){
  a[1]-=.34;a[3]-=male ? .99:.49;a[5]-=male?1.28:.57;a[7]-=.46;
  a[9]-=male?-.48:1.23;a[11]-=male?-.58:1.01;
 }
 if(face==='surprise'){
  a[1]+=.71;a[3]-=male?5.3:2.05;a[5]-=male?5.48:2.34;
  a[7]-=.85;a[9]+=male?2.32:1.46;a[11]+=male?1.73:.84;
 }
 if(face==='chic'){
  a[1]-=.36;a[3]+=male?(sharp ? .83:.97):4.58;a[5]+=male?(sharp?1:1.18):5.23;
  a[9]-=male?(sharp ? .75:1.1):2.15;a[11]-=male?(sharp ? .81:1.25):2.52;
 }
 return a;
}
function arc(d,u=0,v=0){
 const [x,y,a,b,k,h,q,r]=d;
 return 'M'+x+' '+(y+u)+'C'+a+' '+(b+u+v)+' '+k+' '+(h+u+v)+' '+q+' '+(r+u);
}
function point(d,t){
 const u=1-t;
 return [0,1].map(i=>u**3*d[i]+3*u*u*t*d[i+2]+3*u*t*t*d[i+4]+t**3*d[i+6]);
}

function eye(t,male,face,shape,eyes,far,lids){
 const {c,paint,line,oval,grade,glow}=t;
 const wink=face==='wink'&&!far,smiling=face==='calm'||wink;
 const shut=smiling||lids==='closed',half=!shut&&lids==='half';
 const sharp=shape==='sharp',soft=shape==='soft';
 c.save();
 if(far){
  c.translate(male?364.85:365.44,male?174.05:176.15);
  c.transform(male?-.699:-.713,male?-.026:-.08,male?-.035:-.082,male ? .878:.866,0,0);
 }else c.translate(male?326.55:327,male?171.6:170.92);
 const d=outline(male,face,shape);
 if(far){
  // The outer canthus of the shorter eye sits lower than its mirrored mate.
  d[1]+=male ? .5:1.49;d[3]+=male ? .06:.91;
 }
 if(shut){
  const arch=smiling?(male?-1.7:-3.17):5.46;
  const lift=soft?1.48:sharp?-1.68:0;
  d.splice(1,7,(smiling ? .34:1.76)+lift,-6,arch+lift,7,arch+.4,13.6,smiling?2.71:3.4);
 }else if(half){
  // The lid covers the glint without compressing any part of the pupil.
  // A low editorial lid has less room to travel than a surprised one.
  const travel=face==='chic'?(male ? .39:.48):male ? .51:.58;
  d[1]=mix(d[1],1.84,travel);d[3]=mix(d[3],5.42,travel);
  d[5]=mix(d[5],5.12,travel);d[7]+=.25;
 }
 const [x,y,a,b,k,h,q,r,u,v,i,j]=d;
 const top=arc(d);
 const bottom='C'+u+' '+v+' '+i+' '+j+' '+x+' '+y;
 const aperture=top+bottom+'Z';
 const weight=male?(shut?1.1:1.69):3.07;
 const wing=(sharp?3.83:soft ? .92:1.98)*(far ? .72:1);
 const color=male?'#211b2d':'#230f1e';
 glow(0,-3,19.1,13.2,'#7d2822',.26);
 if(!shut){
  paint(aperture,grade(0,male?-5:-9,0,male?4:7,'#906477','#d5c9d2','#fffbf0','#fffdf6'));
  c.save();c.clip(new Path2D(aperture));
  iris(t,male,face,shape,eyes,far);
  // A narrow cast shadow just inside the lashes.
  line(top,'#281426',male?2.23:3.15,.33);
  c.restore();
  const lower=[q,r,u,v,i,j,x,y];
  const lowerPath=arc(lower);
  line(lowerPath,'#77332d',male ? .47:.73,male ? .56:.68);
  if(!male)for(const n of [.46,.604,.701,.811]){
   const [lx,ly]=point(lower,n);
   paint('M'+lx+' '+ly+'q-.73 1.52 -2.27 2.12q1.28 -1.34 1.32 -2.32Z',color,.74);
  }
  if(!male)line('M'+q+' '+r+bottom,color,.36,.32);
 }
 const crest=arc(d,-(male?2.75:4.19),-1.12);
 line(crest,'#893630',male ? .63:.7,.72);
 line(arc(d,-(male?3.07:4.66),-1.74),sugar,.46,.27);
 const lining=top+'C'+(k+.12)+' '+(h-weight*.94)+' '+(a-.35)+' '+(b-weight*1.36)+' '+(x-wing)+' '+(y-weight*1.13)+'Q'+(x-.42)+' '+(y+.29)+' '+(x+2)+' '+(y+(shut ? .62:3.52))+'Z';
 paint(lining,grade(0,-9,0,1,color,night,color));
 line(top,color,male ? .57:.9);
 if(!male){
  for(const [at,run,rise] of [[.015,5.63,4.41],[.1,5.53,5.12],[.254,4.69,5.94],[.407,2.04,5.86],[.552,1.29,4.62],[.747,.51,3.13],[.822,.24,2.47]]){
   const [lx,ly]=point(d,at),l=rise+(sharp ? .48:0);
   paint('M'+lx+' '+ly+'q-'+run+' -1.74 -'+(run+.2)+' -'+l+'q1.23 '+(l*.6)+' '+(run+2.55)+' '+(l-.63)+'Z',color,.98);
  }
  line(arc(d,-.91,-.37),'#9d778a',.43,.31);
 }else if(shut&&smiling){
  line(top,night,.69,.77);
  line(arc(d,2.31,.32),'#9e4f49',.28,.29);
 }
 if(!shut&&!half)oval(x+.4,y-1.06,.67,.27,sugar,.46);
 c.restore();
}

// An elevated inner brow relaxes the expression. Keep the root rounded.
function brow(t,male,face,shape,far){
 const {c,paint,line,grade}=t;
 c.save();
 if(far){
  c.translate(male?357:358.63,male?161.4:160.58);
  c.transform(male?-.628:-.573,.021,0,1,0,0);
 }else c.translate(male?345.68:347.34,male?161.51:158.41);
 const soft=shape==='soft',sharp=shape==='sharp';
 const lift=face==='surprise'?4.87:face==='sparkle'?1.81:face==='chic'?-.65:face==='wink'&&far?1.38:0;
 const relaxed=face==='calm'||(face==='wink'&&!far);
 const inside=(male?-.43:-1.84)+(soft?-1.65:sharp?1.49:0)-(relaxed?1.07:0)-lift;
 const peak=(male?-4.71:-4.95)-lift*.93+(soft?-.2:sharp?-.21:0)-(face==='surprise'?1.81:0);
 const tail=peak+(face==='surprise'?5.46:soft?5.1:3.65)+(face==='wink'&&!far?1.28:0);
 const w=(male?3.93:2.75)*(soft ? .88:1);
 const u=inside-w,v=peak-w/2;
 const d='M-35 '+tail+'C-29.6 '+(v+.39)+' -25.31 '+(v-.31)+' -20.53 '+v+
   'C-11.3 '+(v+.62)+' -3.08 '+(u-.75)+' -.42 '+(u+.82)+
   'Q.86 '+(inside+.12)+' -2.68 '+(inside-.14)+
   'C-7 '+inside+' -15.91 '+(v+w+.21)+' -22 '+(v+w-.56)+
   'Q-28.5 '+(v+w-.62)+' -35 '+tail+'Z';
 const hue=male?grade(-35,0,1,1,'#44232c','#341f2b','#44252c','#693733'):grade(-35,0,1,1,'#844539','#473039','#57363a','#995945');
 paint(d,hue);
 line('M-28 '+(v+1.81)+'Q-24 '+(v+.09)+' -17 '+(v+1.12),sugar,.41,.18);
 c.restore();
}
function mouth(t,male,face,skin){
 const {c,paint,line,glow,oval,grade}=t;
 const deep=skin==='cocoa',warm=skin==='honey';
 const color=deep?'#4a1b26':warm?'#652534':'#83343c';
 const rose=deep?'#c5645e':warm?'#e36e65':'#fc8b8c';
 const cream=deep?'#ffd7bc':'#fff3de';
 const calm=face==='calm',cool=face==='chic';
 c.save();
 c.translate(male?347.35:347.53,male?203.42:208.11);
 c.rotate(.057);
 const lipstick=grade(0,-1,0,5,color,rose,rose,cream);
 if(face==='sparkle'||face==='wink'){
  const wink=face==='wink';
  c.translate(0,male?-1.12:-4.25);
  c.scale(male?1.09:.93,wink ? .65:1);
  glow(.54,12.1,7.7,3.28,color,.24);
  const aperture='M-12.37 -2.24Q-4 -1.48 1 -1.48Q7 -1.36 11.34 -1.92C9.42 4.27 6.73 12.06 1.34 12.31C-4.96 13.56 -10.92 4.57 -12.37 -2.24Z';
  paint(aperture,grade(0,-1,0,13,'#31111d','#67232b','#b44a41',rose));
  c.save();c.clip(new Path2D(aperture));
  paint('M-9 7.99Q-3 2.3 5 7.81Q9.8 10.88 6 15H-9Z',grade(-2,5,0,12,'#b34a48',rose,'#ffaea3'));
  paint('M-12 -3L12 -2L9.4 1.7Q-1 2.21 -10.89 .39Z',grade(0,-1,0,2.63,'#d1c5cc','#fffdf8','#fff6ed'));
  line('M-9 .75Q2 2.52 9.43 1.68','#642432',.82,.79);
  c.restore();
  line(aperture,'#5d1e2b',male ? .96:1.02);
  line('M-2.48 12.38Q1.72 14.19 4.57 11.13',rose,male ? .9:1.38,.82);
  line('M-.7 13.12Q.27 13.61 1.66 13.35',cream,1.03,.95);
  glow(-11.38,-1.71,2.26,1.32,color,.29);
 }else if(face==='surprise'){
  c.translate(1.32,.53);c.rotate(.23);
  glow(.57,4.81,5.63,3.49,color,.27);
  oval(.02,.1,male?4.02:4.66,6.04,grade(0,-5,0,6,'#49202b','#611b24','#b03e42',rose));
  oval(-.49,3.04,2.87,2.29,rose,.72);
  line('M-3.5 -2.91C-.76 -8.69 4.44 -6.81 4.12 -.6C4.04 8.78 -5.64 7.36 -3.5 -2.91Z',color,1.18);
  line('M-2.5 6.21Q-.77 7.04 .94 6.37',rose,1.14);
  oval(-1.47,6.56,1.01,.49,cream,.9);
  line('M-.37 -6.13Q1.1 -6.86 2.15 -5.9',cream,.74,.84);
 }else{
  if(calm)c.scale(1.08,1.05);
  if(cool)c.scale(.74,.71);
  const lineY=cool?-.46:calm?-3.4:-1.91,far=cool ? .41:calm?-2.6:-1.06;
  glow(1.3,5.06,6.33,2.13,color,.19);
  glow(.16,-.32,10.99,3.42,rose,male ? .14:.35);
  const d='M-11 '+lineY+'Q-6.1 .39 .49 .14Q7.29 .24 10.72 '+far;
  if(!male){
   paint('M-9.8 '+lineY+'Q-4.98 -.57 -1.9 -1.74L1.06 -1.1L3.61 -1.8Q5.71 -.42 9.98 '+far+'Q.5 1.39 -9.8 '+lineY,rose,.6);
   paint(d+'C5.41 5.91 .09 6.67 -5.03 3.08L-11 '+lineY+'Z',lipstick,.54);
   line('M-1.6 2.18Q.06 2.94 1.43 2.39',cream,.78,.78);
   oval(3.29,2.21,.66,.4,cream,.72);
  }else{
   line('M-5.4 1.42Q.41 3.27 5.04 1.52',color,.72,.49);
   line('M-1.59 3.13Q.33 3.71 2.19 3.27',cream,.72,.68);
  }
  const corners='C6.96 1.43 -3.78 1.77 -11 '+lineY+'Z';
  paint(d+corners,'#562029',male ? .94:.9);
  line(d,'#53202a',male ? .55:.51,.92);
  glow(-10.52,lineY,1.64,1.19,color,.34);glow(10.31,far,1.66,1.33,color,.31);
  if(!cool)line('M-11.32 '+(lineY+.23)+'q.51 -.63 1.04 -.51',color,.44,.74);
 }
 c.restore();
}
