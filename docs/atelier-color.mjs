// Palette indices are part of the local save format. Append, never reorder.
export const palette=['#312a40','#815546','#e9b87d','#f6eee4','#ec8fae','#c34e62',
 '#a983d9','#5855a4','#529cda','#61c7bb','#83a774','#f4b557'];
export const roseGold='#e49370';
export const channels=['hair','tips','eyes','top','bottom','shoes'];
export function validDyes(dyes){
 return dyes===undefined || !!dyes&&typeof dyes==='object'&&!Array.isArray(dyes)&&
  Object.entries(dyes).every(([k,n])=>Number.isInteger(n)&&n>=0&&
   (k==='fade'?n<3&&dyes.tips!==undefined:(k==='top'&&n===12||channels.includes(k)&&n<palette.length)));
}
export const rgb=index=>palette[index]?.slice(1).match(/../g).map(hex=>parseInt(hex,16));
