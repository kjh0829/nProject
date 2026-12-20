// Widths in the shared orthographic costume camera. Fit the whole dressed
// exposure at once so a hem, hands, straps and fabric masks always agree.
const profile=[
 [209,1,0],[232,1.08,0],[269,1.17,0],[309,1.115,-2],[347,1.075,-4],
 [394,1.09,-3],[433,1.08,-2],[469,1.055,0],[556,1,0],[840,1,0]
];
export function fitRunwayBody(canvas,frame){
 const [x,y,w,h]=frame;
 if(y>=840||y+h<=209)return;
 const center=(330-x)*canvas.width/w;
 const target=canvas.getContext('2d');
 const buffer=document.createElement('canvas');
 buffer.width=canvas.width;buffer.height=canvas.height;
 try{
  const paper=buffer.getContext('2d');
  paper.drawImage(canvas,0,0);
  target.save();
  target.resetTransform();
  const start=Math.max(0,Math.floor((209-y)*canvas.height/h));
  const end=Math.min(canvas.height,Math.ceil((840-y)*canvas.height/h));
  target.clearRect(0,start,canvas.width,end-start);
  let j=1;
  for(let row=start;row<end;row++){
   const v=y+(row+.5)*h/canvas.height;
   while(j<profile.length-1&&v>profile[j][0])j++;
   const [a,k,dx]=profile[j-1],[b,l,ex]=profile[j],t=Math.max(0,Math.min(1,(v-a)/(b-a)));
   const ease=t*t*(3-2*t),ratio=k+(l-k)*ease;
   const shift=(dx+(ex-dx)*ease)*canvas.width/w;
   target.drawImage(buffer,0,row,canvas.width,1,center*(1-ratio)+shift,row,canvas.width*ratio,1);
  }
  target.restore();
 }finally{buffer.width=buffer.height=0;}
}
