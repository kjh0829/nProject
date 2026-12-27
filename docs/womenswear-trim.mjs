// Seam positions are measured in the 680 x 1060 wardrobe camera. All marks
// are painted on the garment before the hands, accessories and theme cuts.
export const ink='#271530',pearl='#fffae8',brass='#edb569';

export function snap({c},x,y,r,face=brass){
 c.save();c.translate(x,y);
 for(const [dy,size,color,opacity] of [[1.1,r+.8,ink,.63],[0,r,face,1],[0,r*.69,'#74442f',.62],[-.2,r*.43,face,1]]){
  c.globalAlpha=opacity;c.fillStyle=color;c.beginPath();c.arc(0,dy,size,0,Math.PI*2);c.fill();
 }
 c.globalAlpha=.97;c.fillStyle=pearl;c.beginPath();c.arc(-.29*r,-.42*r,.24*r,0,Math.PI*2);c.fill();
 c.restore();
}
