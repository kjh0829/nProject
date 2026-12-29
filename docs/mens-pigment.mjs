// Pigments, metal and thread in the studio's 680 × 1060 camera.
export const light='#fffdf4', ink='#262038', silver='#cdd9eb', brass='#e9ba66';
export function tint(hex,v){
  const n=parseInt(hex.slice(1),16),k=Math.abs(v),to=v>0?[255,254,255]:[18,14,39];
  const p=[n>>16,n>>8&255,n&255].map((f,i)=>Math.round(f+(to[i]-f)*k));
  return 'rgb('+p.join(',')+')';
}
export function studio(c){
  c.lineCap=c.lineJoin='round';
  function gradient(x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function silk(x,y,X,Y,hue,gloss=.26){
    return gradient(x,y,X,Y,...[-.53,-.15,gloss,.08,-.08,-.33,-.18].map(v=>tint(hue,v)));
  }
  function line(path,color=ink,w=1.3,a=1,dash){
    c.globalAlpha=a;c.lineWidth=w;c.strokeStyle=color;
    if(dash)c.setLineDash(dash);
    c.stroke(typeof path==='string'?new Path2D(path):path);
    if(dash)c.setLineDash([]);
    c.globalAlpha=1;
  }
  function fill(d,color,edge,w=1.45,a=1){
    const p=typeof d==='string'?new Path2D(d):d;
    c.globalAlpha=a;c.fillStyle=color;c.fill(p);c.globalAlpha=1;
    if(edge)line(p,edge,w,a);
  }
  function oval(x,y,rx,ry,color,edge,w=1){
    const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill(p,color,edge,w);
  }
  function stud(x,y,r=3.1,hue=silver){
    oval(x+.5,y+1,r+.7,r+.9,'#21172977');
    oval(x,y,r,r,gradient(x,y-r,x+.7,y+r,light,hue,tint(hue,-.52),hue),tint(hue,-.75),.86);
    oval(x-r*.22,y-r*.36,r*.49,r*.28,light);
  }
  function star(x,y,r,hue=light){
    c.save();c.translate(x,y);c.scale(r,r);
    fill('M0 -1Q.1 -.14 .78 0Q.1 .13 0 1Q-.1 .14 -.78 0Q-.1 -.12 0 -1Z',hue);
    c.restore();
  }
  return {gradient,silk,line,fill,oval,stud,star};
}
// Midtones sampled at the wrist in the same lighting as mens-hands.
// Additional complexions apply the same lift as studio-palette.mjs.
const complexions={
  '#f4c8a2':'#fac0a0','#c99262':'#de916b','#8e5e49':'#ab6449','#f4d6c4':'#fab6a8',
  '#ffe0bc':'#ffd8ba','#fff0df':'#ffe5d2','#ffe1d8':'#ffd9c8'
};
export const skinTone=key=>complexions[key]||key||'#fac0a0';
