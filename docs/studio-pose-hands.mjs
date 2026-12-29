// Hands drawn in the same 680 × 1060 camera as the sleeve photographs.
// Origin at the wrist crease. The spatulate fingers, thumb pad and nail
// planes have their own silhouettes instead of reusing the resting hand.
const complexions={
 peach:['#ffdfbc','#ffc29e','#e99173','#bd6151','#6c352d'],
 honey:['#edbe93','#dda171','#b97549','#94513b','#562e29'],
 cocoa:['#c89073','#a5684d','#854636','#683629','#452026'],
 rose:['#ffddcd','#ffc2b3','#da8b81','#a55c58','#64363a'],
 ivory:['#fff3dd','#ffdcbe','#f4ad90','#cc7862','#814338'],
 porcelain:['#fff9ef','#ffe6d9','#ffbda7','#da8672','#81403d'],
 rosy:['#ffebeb','#ffd8cd','#ffa9a2','#c8716d','#75363c']
};

function palette(c,skin){
 const [light,tone,flush,dark,ink]=complexions[skin];
 function line(d,t=ink,w=1,a=1){
  c.globalAlpha=a;c.strokeStyle=t;c.lineWidth=w;
  c.stroke(typeof d==='string'?new Path2D(d):d);c.globalAlpha=1;
 }
 function fill(d,t,a=1){
  c.globalAlpha=a;c.fillStyle=t;c.fill(typeof d==='string'?new Path2D(d):d);c.globalAlpha=1;
 }
 function blend(x,y,X,Y,...tones){
  const g=c.createLinearGradient(x,y,X,Y);
  tones.forEach((t,j)=>g.addColorStop(j/(tones.length-1),t));
  return g;
 }
 return {light,tone,flush,dark,ink,line,fill,blend};
}

function wave(c,p){
 const {light,tone,flush,dark,ink,line,fill,blend}=p;
 const palm=new Path2D(`M-12 12Q-10 2 -16 -8C-21 -14 -24 -21 -29 -27
  L-39 -36C-44 -41 -40 -46 -35 -44Q-30 -43 -24 -37L-18 -31Q-16 -30 -16 -35
  L-25 -66C-27 -75 -20 -76 -17 -69L-6 -42Q-4 -38 -4 -44L-7 -77
  C-7 -84 1 -85 2 -76L6 -45Q7 -41 8 -46L12 -72C14 -79 21 -78 21 -70
  L19 -42Q19 -37 21 -41L30 -60C34 -66 40 -63 38 -56L29 -32
  Q25 -17 17 -5Q13 1 13 12Z`);
 fill(palm,blend(-30,-28,24,-14,dark,flush,tone,light,tone,flush));
 c.save();c.clip(palm);
 // The heel of the palm and the webbing share a warm bounced shadow.
 fill('M-22 -19Q-20 -34 -10 -32Q-18 -47 -23 -76L-30 -70L-18 -31L-24 -37Q-31 -30 -35 -36Z',flush,.72);
 fill('M-15 -7Q-5 -2 3 -14Q17 -31 27 -30L18 -7Q8 3 14 9L-13 11Z',flush,.64);
 fill('M-5 -50Q-3 -43 -5 -36L1 -39L-1 -58L-4 -81L-10 -73Z M9 -52L7 -37L12 -42L15 -73Z M20 -36L23 -34L33 -59Z',dark,.32);
 fill('M-15 -27Q-8 -30 -2 -22Q4 -16 -2 -10Q-13 -11 -15 -27Z',light,.43);
 fill('M-12 1Q-1 -5 12 0L14 9L-10 8Z',tone,.7);
 line('M-22 -68L-15 -45M-4 -77L-1 -49M15 -72L12 -47M33 -59L26 -40',light,2.3,.83);
 line('M-39 -40Q-35 -41 -28 -35M-18 -25Q-11 -27 -5 -19',light,1.97,.78);
 line('M-16 -31Q-6 -29 -3 -19Q-1 -16 -2 -10M-9 -34Q4 -37 18 -28M2 -32Q12 -27 13 -20M-3 -4Q1 -6 6 -5',dark,1.06,.7);
 line('M-20 -58L-17 -59M-17 -50L-13 -51M-4 -65L0 -65M-3 -55L2 -55M12 -58L17 -57M11 -48L16 -47M25 -45L28 -43',dark,.9,.71);
 line('M-15 -26Q-13 -21 -8 -20M4 -11L8 -17',flush,1.27);
 c.restore();
 line(palm,ink,1.55);
}

function fist(c,p){
 const {light,tone,flush,dark,ink,line,fill,blend}=p;
 const hand=new Path2D(`M-13 12L-14 -2Q-22 -14 -23 -28L-24 -44Q-24 -54 -17 -54
  Q-11 -62 -3 -58Q5 -61 10 -56Q17 -56 19 -51L24 -40Q28 -32 22 -26
  Q21 -16 14 -11Q10 -7 12 12Z`);
 fill(hand,blend(-24,-38,21,-26,flush,tone,light,tone,flush,dark));
 c.save();c.clip(hand);
 fill('M-22 -19Q-10 -6 4 -14Q15 -20 15 -33L27 -28L15 -9L13 7L5 8Q8 -1 4 -4L-9 -1Z',flush,.75);
 fill('M-10 -41Q2 -52 15 -42L19 -24Q13 -17 5 -17L7 -27Q-3 -22 -9 -30Z',dark,.78);
 fill('M-18 -51Q-11 -57 -5 -54L0 -50Q-9 -46 -17 -45Z M-17 -38Q-20 -36 -16 -26L-11 -16L-11 -34Z',light,.6);
 for(const [x,y,h] of [[15,-47,14],[9,-50,19],[2,-51,21],[-5,-50,19]]){
  c.save();c.translate(x,y);
  const d='M-4 2Q0 -2 4 2L7 '+(h-6)+'Q7 '+(h+1)+' 2 '+h+'Q-1 '+h+' -1 '+(h-4)+'Z';
  fill(d,blend(-2,4,4,h,light,tone,flush,dark));line(d,ink,1.05);
  line('M-1 4L3 3',dark,.85);line('M2 6L3 10',light,1.5,.66);
  c.restore();
 }
 const thumb='M19 -16Q15 -16 10 -20Q9 -24 10 -31L6 -35L-7 -32Q-13 -33 -12 -39Q-12 -43 -5 -44L7 -48Q12 -49 15 -45L24 -33L24 -23Z';
 fill(thumb,blend(-2,-46,7,-21,light,tone,flush,dark));
 line('M19 -16Q13 -14 10 -20Q9 -24 10 -31L6 -35L-7 -32Q-13 -33 -12 -39Q-12 -43 -5 -44L7 -48Q12 -49 15 -45L24 -33',ink,1.29);
 fill('M-10 -40Q-8 -43 -3 -43L-1 -37L-8 -35Z',light,.77);
 line('M-3 -43L-2 -39L-4 -36M5 -43L8 -40M-11 -3Q1 -7 8 -5M-7 -12Q-1 -11 5 -15',dark,.98,.83);
 line('M-19 -50Q-18 -54 -14 -54M-11 -55L-6 -56M0 -56L5 -55M3 -45L9 -46',light,1.87,.95);
 c.restore();line(hand,ink,1.5);
}

export function raisedHand(c,{x,y,rotation,male,skin,greeting}){
 c.save();c.translate(x,y);c.rotate(rotation);
 const size=greeting?(male?.92:.872):(male?1:.93);
 c.scale(size,size);c.lineJoin=c.lineCap='round';
 const p=palette(c,skin);
 if(greeting)wave(c,p);else fist(c,p);
 c.restore();
}

// The visible hand and bare forearm share colour, highlights and a single
// continuous outline. The wrist closes inside a cuff only on long sleeves.
export function forearm(c,skin,length,male){
 const {light,tone,flush,dark,ink,line,fill,blend}=palette(c,skin);
 c.save();c.translate(0,-length);
 c.scale(male?1.07:.98,length/111);
 const contour='M-11 6Q-13 28 -16 55C-20 84 -19 103 -16 114Q-12 128 1 128Q15 128 16 114Q20 82 17 65Q12 24 12 5';
 fill(contour,blend(-19,21,18,22,dark,flush,tone,light,tone,flush));
 fill('M-15 108Q-9 125 14 109L14 115Q12 127 1 127Q-13 126 -15 108Z',dark,.48);
 fill('M10 13L15 58Q16 72 12 84Q11 45 9 28Z',flush,.41);
 line('M-5 19Q-8 49 -8 70',light,2.45,.66);
 line('M-13 96Q-11 92 -3 90M-14 107Q-9 103 -2 104',dark,.85,.51);
 line(contour,ink,1.23);c.restore();
}
