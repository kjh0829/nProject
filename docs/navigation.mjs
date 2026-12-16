import {msg,language} from './locale.mjs';
import {views,viewNames,routeFor,navView,rememberPosition} from './navigation-core.mjs';
const positions=new Map();let current=null,transitioning=true,generation=0;
try{history.scrollRestoration='manual';}catch{}
function remember(){if(current&&!transitioning)rememberPosition(positions,current.key,window.scrollY);}
// Old bookmarks remain usable without reading their records on the main routes.
const styles=new Map();
function style(name){
 if(!styles.has(name))styles.set(name,new Promise((resolve,reject)=>{
  const link=document.querySelector('link[data-optional="'+name+'"]');
  link.onload=resolve;
  link.onerror=reject;
  link.href='./'+name+'.css';
 }));
 return styles.get(name);
}
const meals=()=>Promise.all([style('meals'),import('./meals.mjs')]);
const solo=()=>Promise.all([style('meals'),style('meal-solo'),import('./meal-solo.mjs')]);
const optional=new Map([
 ['meal-archive',()=>Promise.all([meals(),import('./hub.mjs')])],
 ['saved-meals',()=>Promise.all([meals(),solo()])],['meal-compose',meals],
 ['meal',()=>Promise.all([meals(),solo()])],['meal-lab',solo],
 ['cart',()=>Promise.all([style('meals'),style('cart'),import('./cart.mjs')])],
 ['play',()=>import('./quick-match.mjs')],['community',()=>import('./community.mjs')],
 ['story',()=>import('./story.mjs')],['lab',()=>import('./lab.mjs?canvas=studio-wrap-v11')]
]);
async function loadOptional(view,token){
 const message=document.getElementById('route-loading');
 if(!message)return;
 message.hidden=true;
 const load=optional.get(view);
 if(!load)return;
 const panel=document.getElementById(view);
 panel.style.visibility='hidden';
 message.hidden=false;
 message.textContent=language==='en'?'Loading…':'불러오는 중…';
 try{
  await load();
  optional.delete(view);
  panel.style.removeProperty('visibility');
  if(token===generation)message.hidden=true;
 }catch{
  if(token===generation)message.textContent=language==='en'?'Could not load this page. Please reload.':'화면을 열지 못했어요. 새로고침해 주세요.';
 }
}
function display(){
 const route=routeFor(location.hash);if(current?.key===route.key){transitioning=false;return;}
 const initial=current===null;remember();transitioning=true;const token=++generation;current=route;
 document.body.dataset.view=route.view;
 for(const id of views)document.getElementById(id).hidden=id!==route.view;
 for(const selector of ['.hero','.strip']){const el=document.querySelector(selector);if(el)el.hidden=true;}
 for(const a of document.querySelectorAll('header nav a,header .profile-link')){if(a.getAttribute('href').split('?')[0]==='#'+navView(route.view,location.hash))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 void loadOptional(route.view,token);
 const heading=route.key==='#read?profile=1'?msg('내 프로필'):viewNames[route.view];
 document.title=heading+msg(' · 런웨이팝');
 const announcement=document.getElementById('view-announcement');if(announcement)announcement.textContent=heading+msg(' 화면');
 const y=route.view==='journey'||route.view==='challenge'||route.key==='#read?profile=1'?0:positions.get(route.key)||0;
 const restore=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(token!==generation)return;window.scrollTo({top:y,behavior:'instant'});transitioning=false;remember();
 if(route.view==='avatar'&&location.hash.includes('item='))window.dispatchEvent(new Event('teum-linked-garment'));
 }));
 // The browser can perform its initial fragment scroll after deferred modules/load.
 // Reconcile it once, without overriding a person who already interacted.
 if(initial&&document.readyState!=='complete'){
  let interacted=false;const interrupt=()=>{interacted=true;},events=['pointerdown','wheel','touchstart','keydown'];
  for(const event of events)window.addEventListener(event,interrupt,{passive:true});
  window.addEventListener('load',()=>{for(const event of events)window.removeEventListener(event,interrupt);if(!interacted&&token===generation)restore();},{once:true});
 }
 restore();
}
const questRoute = hash => hash.startsWith('#challenge?') && new URLSearchParams(hash.slice('#challenge?'.length)).has('quest');
export function navigateTo(hash){
 const name=hash.slice(1).split('?')[0];
 if(!views.includes(name)||hash===location.hash||(!location.hash&&hash==='#home'))return false;
 remember();
 transitioning=true;
 // Keep WebKit's own history entries across a reload of an in-progress quest.
 // Native fragment navigation dispatches hashchange and supports Back/Forward.
 if(questRoute(hash)||questRoute(location.hash)){
  location.hash=hash;
  return true;
 }
 const oldURL=location.href;history.pushState(null,'',hash);window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));return true;}
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const a=event.target.closest?.('a[href^="#"]');if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
 const hash=a.getAttribute('href'),name=hash.slice(1).split('?')[0];if(!views.includes(name))return;
 event.preventDefault();if(hash===location.hash||(!location.hash&&hash==='#home'))return;
 navigateTo(hash);
});
window.addEventListener('scroll',remember,{passive:true});
window.addEventListener('popstate',()=>{remember();transitioning=true;});
window.addEventListener('hashchange',display);
display();
