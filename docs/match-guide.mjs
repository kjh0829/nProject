import {language} from './locale.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {specialBadge} from './tile-art.mjs';

const t=(ko,en)=>language==='en'?en:ko;
// The same shapes and power-ups are used by the board. Keep textual equivalents
// for screen readers and the full movement and reward rules below the diagram.
export function illustrateHelp(help){
 const [intro,rules]=help.querySelectorAll('p');
 const rows=document.createElement('div');
 rows.className='match-examples';
 intro.textContent=t('이웃한 두 조각을 밀거나 차례로 누르세요. 매치가 없으면 이동을 쓰지 않아요.',
  'Swipe or tap two neighbors. No match costs no move.');
 for(const [shape,kind,label,color,description] of [
  ['111','',t('매치','Match'),2,t('3개 이상','3 or more')],
  ['1111','row',t('번개','Lightning'),0,t('4개 직선','4 in a line')],
  ['111/010/010','bomb',t('폭탄','Bomb'),1,t('T자 또는 L자','T or L shape')],
  ['11111','rainbow',t('무지개','Rainbow'),3,t('5개 직선','5 in a line')]
 ]){
  const row=document.createElement('div');
  row.setAttribute('role','img');row.setAttribute('aria-label',description+' · '+label);
  const input=document.createElement('span');
  input.className='match-shape';
  for(const pattern of kind==='bomb'?[shape,'100/100/111']:[shape]){
   const example=document.createElement('span');
   for(const line of pattern.split('/')){
    const strip=document.createElement('span');
    for(const cell of line)strip.insertAdjacentHTML('beforeend',cell==='1'?pieceArt(color):'<i></i>');
    example.append(strip);
   }
   input.append(example);
  }
  const outcome=document.createElement('span');
  outcome.className='match-outcome';
  if(kind)specialBadge(outcome,kind);
  else outcome.textContent='✓';
  row.append(input,'→',outcome,label);
  rows.append(row);
 }
 rules.before(rows);
 rules.textContent=t('특수 조각은 옆 조각과 바꾸거나 두 개를 합쳐 보세요.',
  'Swap a special with a neighbor or combine two specials.');
}
