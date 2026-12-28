import {msg} from './locale.mjs';
export const views=['home','avatar','journey','challenge','read'];
export const viewNames={avatar:msg('꾸미기'),journey:msg('스테이지'),home:msg('홈'),challenge:msg('별빛 퍼즐'),read:msg('내 기록과 설정')};
if(globalThis.runway){
 views.push('play','hub');
 Object.assign(viewNames,{play:'플레이',hub:'런웨이팝'});
}
export function routeFor(hash=''){const raw=String(hash).replace(/^#/,'').slice(0,2000),name=raw.split('?')[0];return views.includes(name)?{view:name,key:'#'+raw}:{view:'home',key:'#home'};}
export function navView(view,hash=''){
 if(view==='challenge')return new URLSearchParams(hash.split('?')[1]).has('journey')?'journey':'home';
 return ['home','avatar','journey'].includes(view)?view:'read';
}
export function rememberPosition(map,key,y){if(!key||!Number.isFinite(y))return;map.delete(key);map.set(key,Math.max(0,y));while(map.size>64)map.delete(map.keys().next().value);}
