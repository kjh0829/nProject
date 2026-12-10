import {msg} from './locale.mjs';
import {readCart} from './cart-core.mjs';
import {readFire,validate} from './fire-core.mjs';
import {readSolo} from './meal-solo-core.mjs';
import {readLife} from './fire-life-core.mjs';
const $=id=>document.getElementById(id);
function render(){
 const view=document.body.dataset.view;if(!['home','read','meal-archive'].includes(view))return;
 let hasPlan=!!readFire().value;try{const raw=localStorage.getItem('teum-fire-quick-v1');if(raw!==null){validate(JSON.parse(raw));hasPlan=true;}}catch{}
 $('hub-fire-summary').textContent=hasPlan?msg('저장한 계획 이어보기 · 필요하면 가정 바꾸기'):msg('세 금액으로 목표까지 남은 시간 확인');
 const life=readLife();$('hub-life-summary').textContent=life.writable&&life.state.logs.length?msg("가상 한 달 {0}개 기록 · 다른 생활도 그려보기", life.state.logs.length):msg('생활비 기준표와 가상 한 달');$('hub-life-records').textContent=life.writable?msg("가상 한 달 {0}개 · 이 브라우저에 보관 중", life.state.logs.length):msg('기존 가상 생활 기록을 읽지 못했어요.');
 if(view!=='meal-archive')return;
 const solo=readSolo(),cart=readCart(),remaining=cart.state.active?Object.values(cart.state.active.remaining).reduce((n,v)=>n+v,0):0;
 document.querySelector('.home-progress').hidden=!(solo.writable&&solo.state.logs.length);if(solo.writable&&solo.state.logs.length)$('solo-home-summary').textContent=msg('내 식사 일지 ')+solo.state.logs.length+msg('건');
 $('hub-food-summary').textContent=cart.writable&&cart.state.active?(remaining?msg('진행 중인 장보기 계획 · 남은 ')+remaining+msg('끼'):msg('이전 재고로 다음 장보기 계산하기')):msg('포장 단위 구매비로 여러 끼 조합 계산');
}
window.addEventListener('hashchange',render);window.addEventListener('storage',render);window.addEventListener('teum-meals-updated',render);render();
function afterNavigation(fn){requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(fn)));}
document.addEventListener('click',event=>{const a=event.target.closest?.('a[data-journal-target]');if(!a||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const expected=a.getAttribute('href');afterNavigation(()=>{if(location.hash===expected)document.getElementById(a.dataset.journalTarget)?.scrollIntoView({block:'start',behavior:'instant'});});});
$('life-start').onclick=()=>{$('life-stage').scrollIntoView({block:'start',behavior:'instant'});$('life-stage').focus({preventScroll:true});};

// Reveal expanded tools below the sticky header instead of underneath mobile navigation.
const lifeTools=document.getElementById('life-tools');
lifeTools.addEventListener('toggle',()=>{
 if(!lifeTools.open||document.body.dataset.view!=='read')return;
 requestAnimationFrame(()=>{
  if(lifeTools.open&&document.body.dataset.view==='read')lifeTools.querySelector('summary').scrollIntoView({block:'start',behavior:'instant'});
 });
});
