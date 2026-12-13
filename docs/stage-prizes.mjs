import {msg} from './locale.mjs';
import {chapters} from './journey-data.mjs';

export function milestones(region,progress){
 const chapter=chapters.find(c=>c.id===region);
 if(!chapter)return null;
 const stars=chapter.levelIds.reduce((sum,id)=>sum+(progress.records[id]?.stars||0),0);
 const complete=chapter.levelIds.every(id=>!!progress.records[id]);
 return {stars,complete,shoe:stars>=5,skirt:stars>=10,top:complete,gold:stars>=15};
}
export const prizeLabels={
 shoe:msg('★5 신발'),skirt:msg('★10 하의'),top:msg('완주 상의'),gold:msg('★15 금빛 상의')
};
export function prizeLinks(region,progress){
 const rewards=milestones(region,progress);
 const links=document.createElement('div');
 links.className='star-wardrobe';
 for(const [key,copy] of Object.entries(prizeLabels)){
  const link=document.createElement('a');
  link.classList.toggle('earned',rewards[key]);
  link.href='#avatar?item='+region+'-'+key;
  link.textContent=(rewards[key]?'✓ ':'')+copy;
  links.append(link);
 }
 return links;
}
