import {msg} from './locale.mjs';
// The quality master is a fixed reference outfit, never an inventory/equipment rendering.
const $=id=>document.getElementById(id);
export const qualityMaster={id:'lilac-traveler-v1',src:'./assets/avatar-art/lilac-traveler-v1.png',width:1024,height:1536,label:msg('라일락 여행자 · 기본 코디 정지 원화')};
function display(){const params=new URLSearchParams(location.hash.split('?')[1]||''),reference=params.get('view')==='reference',active=location.hash.slice(1).split('?')[0]==='avatar';$('avatar').classList.toggle('avatar-quality-mode',reference);$('avatar-quality').hidden=!reference;$('avatar-legacy').hidden=reference;$('avatar-title').textContent=reference?msg('디자인 원화'):msg('내 코디 · 옷장');$('avatar-title-copy').textContent=reference?msg('캐릭터의 첫 디자인을 담은 참고 원화'):msg('게임으로 모은 옷, 나만의 한 벌로.');for(const a of document.querySelectorAll('[data-avatar-view]')){const selected=(a.dataset.avatarView==='reference')===reference;if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}for(const id of ['avatar-quality-dialog','avatar-zoom-dialog'])if($(id).open)$(id).close();if(!active)return;}

for(const img of document.querySelectorAll('[data-quality-master]')){img.src=qualityMaster.src;img.width=qualityMaster.width;img.height=qualityMaster.height;img.alt=qualityMaster.label;img.addEventListener('error',()=>{$('avatar-quality-status').textContent=msg('원화를 불러오지 못했어요. 새로고침해 주세요. 기존 구매 기록은 유지됩니다.');});}
$('avatar-quality-zoom').onclick=()=>$('avatar-quality-dialog').showModal();$('avatar-quality-close').onclick=()=>$('avatar-quality-dialog').close();
window.addEventListener('hashchange',display);display();
