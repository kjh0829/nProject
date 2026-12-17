// Saves encode boards as flat arrays. Keep a unique area for each supported grid.
const grids=new Map();
for(const [cols,rows] of [[5,5],[6,6],[7,7],[6,8],[7,8],[8,8]]){
 const size=cols*rows;
 if(grids.has(size))throw Error('Ambiguous board dimensions');
 grids.set(size,Object.freeze({cols,rows,size,mid:Math.floor(rows/2)}));
}
export function grid(size=36){
 const shape=grids.get(size);
 if(!shape)throw Error('Unsupported grid');
 return shape;
}
export function neighbors(i,size){
 const {cols}=grid(size);
 return [i-cols,i+cols,...(i%cols?[i-1]:[]),...(i%cols<cols-1?[i+1]:[])].filter(j=>j>=0&&j<size);
}
