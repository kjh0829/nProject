import {msg} from './locale.mjs';
import {readCart} from './cart-core.mjs';
import {readSolo} from './meal-solo-core.mjs';
const $=id=>document.getElementById(id);
function render(){
 if(document.body.dataset.view!=='meal-archive')return;
 const solo=readSolo(),cart=readCart(),remaining=cart.state.active?Object.values(cart.state.active.remaining).reduce((n,v)=>n+v,0):0;
 document.querySelector('.home-progress').hidden=!(solo.writable&&solo.state.logs.length);if(solo.writable&&solo.state.logs.length)$('solo-home-summary').textContent=msg('내 식사 일지 ')+solo.state.logs.length+msg('건');
 $('hub-food-summary').textContent=cart.writable&&cart.state.active?(remaining?msg('진행 중인 장보기 계획 · 남은 ')+remaining+msg('끼'):msg('이전 재고로 다음 장보기 계산하기')):msg('포장 단위 구매비로 여러 끼 조합 계산');
}
window.addEventListener('hashchange',render);window.addEventListener('storage',render);window.addEventListener('teum-meals-updated',render);render();
