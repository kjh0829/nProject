import {themePieces} from './theme-pieces.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {language,msg} from './locale.mjs';
import {chapters} from './campaign.mjs';

export const starTargets={shoe:5,skirt:10,gold:15,spotlight:24};
export function milestones(region,progress){
 const chapter=chapters.find(c=>c.id===region);
 if(!chapter)return null;
 const stars=chapter.levelIds.reduce((sum,id)=>sum+(progress.records[id]?.stars||0),0);
 // A previously earned top and backdrop belong to the original boss clear.
 const complete=chapter.legacy.every(id=>!!progress.records[id]);
 const full=complete&&chapter.extra.every(id=>!!progress.records[id]);
 return {stars,complete,shoe:stars>=5,skirt:stars>=10,top:complete,gold:stars>=15,
  runway:chapter.extra.length>0&&full,spotlight:chapter.extra.length>=5&&stars>=starTargets.spotlight};
}
export function prizeLabels(chapter){
 const labels={shoe:msg('★5 신발'),skirt:msg('★10 하의'),top:msg('완주 상의'),gold:msg('★15 금빛 상의')};
 if(chapter.extra.length)labels.runway=msg('전 스테이지 하의');
 if(chapter.extra.length>=5)labels.spotlight=msg('★24 재킷');
 return labels;
}
export function prizeLinks(region,progress,wallet){
 const rewards=milestones(region,progress);
 const links=document.createElement('div');
 links.className='star-wardrobe';
 for(const [key,copy] of Object.entries(prizeLabels(chapters.find(c=>c.id===region)))){
  const link=document.createElement('a');
  link.classList.toggle('earned',rewards[key]);
  const id=region+'-'+key;
  const picked=wallet&&chosenPiece(wallet,{id});
  const choose=rewards[key]&&!picked;
  link.classList.add('stage-loot');
  link.dataset.sample=picked||((wallet?.body==='male'?'m-':'')+id);
  link.dataset.part=key==='shoe'?'shoes':['skirt','runway'].includes(key)?'bottom':'top';
  link.href='#avatar?item='+id+(choose?'&choose=1':'');
  const tag=picked?(picked===id?(language==='en'?'Women':'여성복'):(language==='en'?'Men':'남성복')):'';
  link.textContent=(picked?'✓ ':'')+copy+(choose?(language==='en'?' · Choose':' · 선택'):tag?' · '+tag:'');
  links.append(link);
 }
 if(themePieces.some(i=>i.box===region)){
  const box=document.createElement('button');
  box.type='button';box.dataset.themeBox=region;
  box.setAttribute('aria-haspopup','dialog');
  box.textContent=language==='en'?'Theme box ›':'테마 상자 ›';
  links.append(box);
 }
 return links;
}
