import {msg} from './locale.mjs';
export const views=['meal-archive','avatar','journey','lab','home','cart','meal-lab','saved-meals','meal-compose','meal','challenge','story','read','play','community'];
export const viewNames={'meal-archive':msg('이전 식사 도구'),avatar:msg('꾸미기'),journey:msg('스테이지'),lab:msg('특수 기믹 도전'),home:msg('알찬끼 홈'),cart:msg('장보기 조합 계산'),'meal-lab':msg('내 재료로 한끼 고르기'), 'saved-meals':msg('내 식탁'), 'meal-compose':msg('한끼 기록'),meal:msg('한끼 상세'),challenge:msg('별빛 퍼즐'),story:msg('1분 선택극'),read:msg('내 기록과 설정'),play:msg('쉬는 틈'),community:msg('나누는 틈')};
export function routeFor(hash=''){const raw=String(hash).replace(/^#/,'').slice(0,2000),name=raw.split('?')[0];return views.includes(name)?{view:name,key:'#'+raw}:{view:'home',key:'#home'};}
export function navView(view,hash=''){
 if(view==='challenge')return new URLSearchParams(hash.split('?')[1]).has('journey')?'journey':'home';
 if(['story','play','lab'].includes(view))return 'home';
 return ['home','avatar','journey'].includes(view)?view:'read';
}
export function rememberPosition(map,key,y){if(!key||!Number.isFinite(y))return;map.delete(key);map.set(key,Math.max(0,y));while(map.size>64)map.delete(map.keys().next().value);}
