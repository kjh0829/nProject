import {msg} from './locale.mjs';
export const views=['meal-archive','avatar','journey','lab','home','cart','meal-lab','saved-meals','meal-compose','meal','arcade','challenge','story','read','play','community'];
export const viewNames={'meal-archive':msg('이전 식사 도구'),avatar:msg('꾸미기'),journey:msg('별빛 배달 여행'),lab:msg('특수 기믹 도전'),home:msg('알찬끼 홈'),cart:msg('장보기 조합 계산'),'meal-lab':msg('내 재료로 한끼 고르기'), 'saved-meals':msg('내 식탁'), 'meal-compose':msg('한끼 기록'),meal:msg('한끼 상세'),arcade:msg('게임'),challenge:msg('별빛 퍼즐'),story:msg('1분 선택극'),read:msg('내 기록'),play:msg('쉬는 틈'),community:msg('나누는 틈')};
export function routeFor(hash=''){const raw=String(hash).replace(/^#/,'').slice(0,2000),name=raw.split('?')[0];return views.includes(name)?{view:name,key:'#'+raw}:{view:'home',key:'#home'};}
export function navView(view){return ['journey','lab','arcade','challenge','story','play'].includes(view)?'arcade':['cart','meal-lab','meal','meal-archive','saved-meals','meal-compose','community'].includes(view)?'read':view;}
export function rememberPosition(map,key,y){if(!key||!Number.isFinite(y))return;map.delete(key);map.set(key,Math.max(0,y));while(map.size>64)map.delete(map.keys().next().value);}
