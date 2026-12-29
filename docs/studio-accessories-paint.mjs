// Shared materials for the satchels and cast jewellery. All dimensions
// below are in the local drawing units of the object, never device pixels.
export const ink='#42252f',bronze='#713a1c',gold='#edb356',cream='#fff4db',light='#fffdf1';
export function atelier(c){
 c.lineCap=c.lineJoin='round';
 function linear(x,y,X,Y,...tones){
  const g=c.createLinearGradient(x,y,X,Y);
  tones.forEach((v,i)=>g.addColorStop(i/(tones.length-1),v));
  return g;
 }
 function radial(x,y,r,...tones){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  tones.forEach((v,i)=>g.addColorStop(i/(tones.length-1),v));
  return g;
 }
 const path=d=>typeof d==='string'?new Path2D(d):d;
 function line(d,paint=ink,w=1,a=1,dash){
  c.globalAlpha=a;c.strokeStyle=paint;c.lineWidth=w;
  if(dash)c.setLineDash(dash);
  c.stroke(path(d));
  if(dash)c.setLineDash([]);
  c.globalAlpha=1;
 }
 function fill(d,paint,edge=ink,w=1.32,a=1){
  const p=path(d);
  c.globalAlpha=a;c.fillStyle=paint;c.fill(p);
  if(edge)line(p,edge,w,a);
  c.globalAlpha=1;
 }
 function clip(d,fn){
  c.save();c.clip(path(d));fn();c.restore();
 }
 function at(x,y,angle,scale,fn,sy=scale){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,sy);fn();c.restore();
 }
 function circle(x,y,r,s=r){
  const p=new Path2D();p.ellipse(x,y,r,s,0,0,2*Math.PI);return p;
 }
 function glow(d,a=.71){fill(d,light,null,0,a)}
 function shadow(d,a=.32){fill(d,'#3a1928',null,0,a)}
 function stitch(d,hue=cream,w=.87){line(d,hue,w,.94,[2.2,1.6])}
 function metal(x,y,X,Y){
  return linear(x,y,X,Y,'#a65b29','#ffe6a0','#fffae3',gold,'#a45325','#fcd176','#b56026');
 }
 function wire(d,paint,w=2.4){
  line(d,bronze,w*1.68);
  line(d,paint,w);
  line(d,cream,w*.23,.81);
 }
 function stud(x,y,r,pearl=false){
  const p=circle(x,y,r);
  const surface=pearl?radial(x-r*.28,y-r*.51,r*1.62,light,'#fae9d5','#cbacaa','#fff8da','#c28059'):
   radial(x-r*.28,y-r*.5,r*1.58,light,'#ffe48d','#da842b','#ffcf69','#824326');
  fill(p,surface,bronze,r*.19);
  fill(circle(x-r*.28,y-r*.42,r*.31,r*.22),light,null);
  line('M'+(x-r*.64)+' '+(y+r*.44)+'q'+(r*.71)+' '+(r*.76)+' '+(r*1.31)+' 0',cream,.11*r,.75);
 }
 function star(x,y,r,n=4){
  at(x,y,0,r/10,()=>{
   const p=new Path2D(),vertices=[];
   for(let j=0;j<n*2;j++){
    const a=Math.PI*j/n,k=j%2?3.22:10;
    const pt=[Math.sin(a)*k,-Math.cos(a)*k];
    vertices.push(pt);p.lineTo(...pt);
   }
   p.closePath();
   fill(p,metal(-8,-7,6,9),bronze,1.5);
   for(const [i,v] of vertices.entries()){
    const slice=new Path2D();slice.moveTo(0,0);slice.lineTo(...v);slice.lineTo(...vertices[(i+1)%vertices.length]);slice.closePath();
    fill(slice,i%2?'#a55a21':light,null,0,i%2?.61:.79);
   }
  });
 }
 return {c,linear,radial,line,fill,clip,at,circle,glow,shadow,stitch,metal,wire,stud,star};
}
