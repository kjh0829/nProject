import {studio,tint,light,ink,silver,brass} from './mens-pigment.mjs';

export const cream='#fff1d9',tan='#c38c54',coal='#403042',porcelain='#faf4ed';

// Small hardware is drawn with a dark undercut and one specular edge so the
// direction of the lacing and straps survives the wardrobe's 64 px crop.
export function cobbler(c,h){
  const tools=studio(c);
  const {fill,line,stud,silk,gradient,oval}=tools;
  const seam=tint(h,-.78),lit=tint(h,.67),shade=tint(h,-.55);
  function local(x,y,a,fn,sx=1,sy=1){
    c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);fn();c.restore();
  }
  function cord(path,color=cream,width=4){
    line(path,ink,width+2,.83);
    line(path,color,width);
    line(path,light,width*.29,.8);
  }
  function band(x,y,w,height,a,hue=h){
    local(x,y,a,()=>{
      const path='M-24 -5Q-2 -12 23 -6Q28 -4 24 8Q22 10 18 8Q0 3 -23 9Q-28 9 -24 -5Z';
      fill(path,silk(-25,2,23,0,hue,.4),tint(hue,-.73),1.7);
      line('M-22 -3Q2 -10 22 -4M-23 6Q3 0 22 6',light,1.12,.83,[2.4,1.6]);
    },w/50,height/16);
  }
  function buckle(x,y,a=0,r=1,metal=brass){
    local(x,y,a,()=>{
      const p='M-8 -8H7Q9 -8 9 -6V7Q9 9 6 9H-7Q-9 9 -9 6V-6Q-9 -8 -8 -8Z M-2 0H10';
      line(p,ink,5.7);line(p,gradient(0,-9,1,8,light,metal,tint(metal,-.44),metal),3.8);
      line('M-8 0V-7H5',light,1.2);
    },r,r);
  }
  function lace(x,y,count,gap,w,lean,hue=cream,size=3.1){
    for(let j=0;j<count;j++){
      const u=x+lean*j,v=y+j*gap,d=w-j*.4;
      for(const k of [-1,1])stud(u+k*d,v,size*.98,brass);
      if(j){
        cord('M'+(u-lean-d-.4)+' '+(v-gap)+'q'+(d+1)+' 6 '+(2*d+lean+.4)+' '+gap,hue,size);
        cord('M'+(u-lean+d+.4)+' '+(v-gap)+'q'+(-d+1)+' 6 '+(-2*d+lean-.4)+' '+gap,hue,size);
      }
    }
  }
  function bow(x,y,a=0,r=1,hue=h){
    local(x,y,a,()=>{
      for(const k of [-1,1])local(0,0,0,()=>{
        fill('M0 0L10 18L16 14L13 10L21 10L6 -2Z',silk(1,9,18,0,hue),seam);
        fill('M0 -2C19 -22 30 -11 24 5Q22 16 0 3Z',silk(0,-4,26,-2,hue,.53),seam,1.9);
        line('M2 1L16 -5M3 2L17 5',shade,2);
        line('M2 2L13 -1',light,1.3);
      },k,1);
      stud(0,0,5,brass);
    },r,r);
  }
  function flower(x,y,r=1,hue=h){
    local(x,y,0,()=>{
      for(let j=0;j<5;j++)local(0,0,Math.PI*.4*j,()=>{
        fill('M0 1C-12 -8 -5 -17 0 -12C5 -17 12 -7 0 1Z',gradient(0,-13,0,0,light,hue,tint(hue,-.35)),seam,1);
      });
      stud(0,0,4,brass);
    },r,r);
  }
  function leaf(x,y,a=0,hue=h){
    local(x,y,a,()=>{
      fill('M0 0Q-16 -17 3 -31Q15 -9 0 0Z',silk(-8,0,10,0,hue,.54),seam,1.4);
      line('M0 2L2 -22',light,1.5);
    });
  }
  function medallion(x,y,r=10,metal=silver){
    oval(x+1,y+2,r+1,r+1,'#2218327a');
    const p=new Path2D();
    for(let j=0;j<10;j++){
      const a=Math.PI*.2*j,d=j%2?r*.48:r*1.2;
      p.lineTo(Math.sin(a)*d,-Math.cos(a)*d);
    }
    p.closePath();
    local(x,y,0,()=>{
      fill(p,gradient(-r,-r,r,r,metal,light,tint(metal,-.5),metal),ink,1.75);
      line('M0 '+(-r)+'L0 0L'+(-r*.6)+' '+(r*.8),light,1.7);
    });
  }
  return {...tools,seam,lit,shade,local,cord,band,buckle,lace,bow,flower,leaf,medallion};
}
