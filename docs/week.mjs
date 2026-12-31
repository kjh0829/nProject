import {adaptOutfit} from './outfit-choices.mjs';
import {language} from './locale.mjs';
import {period,currentWeek,trialOutfit,trialThemeAt,dailyPoints,seventhBonus,goals,goalPoints,memberNow} from './week-core.mjs';
import {readAvatar,claimWeek,AVATAR_KEY} from './avatar-store.mjs';
import {itemById} from './avatar-data.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const text=(ko,en)=>language==='en'?en:ko;
const labels=[
 text('3일 출석하기','Check in on 3 days'),
 text('시간별 퀘스트 3개 완료','Clear 3 hourly quests'),
 text('자유 플레이 2판 완주','Finish 2 Free play rounds')
];
const link=document.querySelector('[data-week=news]');
const newsDialog=document.getElementById('week-dialog'),dialog=document.getElementById('star-fair');
const newsBody=document.getElementById('week-body');
let body;
const status=document.getElementById('star-status');
const title=document.getElementById('week-title');
const seenKey='teum-updates-last-v1';
let news,newsRequest,midnight,day=period().day,busy=false;
const node=(tag,copy='',cls='')=>{
 const el=document.createElement(tag);
 el.textContent=copy;
 if(cls)el.className=cls;
 return el;
};
function seen(){
 try{return localStorage.getItem(seenKey);}catch{return null;}
}
export function mountGoals(container){
 body=container;
 refresh();
}
function refresh(){
 if(!body?.isConnected||!dialog.open||busy)return;
 const {value,writable,exists}=readAvatar(),r=currentWeek(value),today=period();
 const ready=writable&&exists&&today.week===r.week&&today.day>=r.last;
 const focus=document.activeElement?.dataset.weekAction;
 releaseAvatar(body);
 weekly(r,today,ready,value);
 if(!ready)body.append(node('p',text('브라우저 저장 공간과 기기의 날짜를 확인해 주세요.','Check your browser storage and device date.')));
 if(focus)body.querySelector('[data-week-action="'+focus+'"]:not(:disabled)')?.focus({preventScroll:true});
}

function action(copy,request,disabled=false){
 const button=node('button',copy,'week-claim');
 button.type='button';
 button.dataset.weekAction=request.key;
 button.disabled=disabled||busy;
 button.onclick=async()=>{
  if(busy)return;
  busy=true;
  const origin=body;
  button.disabled=true;
  const result=await claimWeek(request);
  busy=false;
  refresh();
  if(!dialog.open||origin!==body||!body.isConnected)return;
  status.textContent=!result.ok?
   (result.reason==='stale'?text('진행 상황이 바뀌었어요. 다시 확인해 주세요.','Progress changed. Check again.'):text('저장하지 못했어요. 저장 공간을 확인해 주세요.','Could not save. Check browser storage.')):
   result.points?text('받았어요! +','Collected! +')+result.points+' P':
   request.enable?text('이번 주 의상을 적용했어요.','Weekly outfit applied.'):text('내 코디로 돌아왔어요.','Your saved look is back.');
  if(document.activeElement===document.body)document.getElementById('star-close').focus({preventScroll:true});
 };
 return button;
}
function weekly(r,today,ready,value){
 body.append(node('h3',text('주간 목표','Weekly goals')));
 body.append(node('p',text('자동 출석 +'+dailyPoints+' P · 7번마다 +'+seventhBonus+' P · 누적 '+r.total+'일','Automatic +'+dailyPoints+' P daily · +'+seventhBonus+' P every 7th visit · '+r.total+' days')));
 body.append(node('p',window.runway?text('월요일 0시 갱신 · 달성한 보상은 보상함에 남아요.','Resets Monday midnight KST · Earned rewards stay in Gifts.'):
  text('월요일 0시에 바뀌어요. 그전에 완료한 목표의 포인트를 받아 주세요.','Claim rewards before Monday at midnight, local time.')));
 goals.forEach(({key,target},i)=>{
  const row=node('div','','week-goal'),copy=node('div');
  const bar=node('progress');
  bar.max=target;bar.value=r.counts[i];
  bar.setAttribute('aria-label',labels[i]);
  copy.append(node('strong',labels[i]),node('small',r.counts[i]+' / '+target+'  ·  +'+goalPoints+' P'),bar);
  row.append(copy);
  const paid=!!(r.paid&(1<<i));
  if(r.counts[i]===target){
   row.append(action(paid?text('받음 ✓','Claimed ✓'):text('받기','Claim'),{...today,key},!ready||paid));
  }else if(i===0){
   row.append(node('small',r.last===today.day?text('출석 완료','Checked in'):window.runway?text('자동 출석 확인 중','Checking in'):text('홈에서 자동 출석','Auto on Home')));
  }else{
   const link=node('a',i===1?text('퀘스트','Quests'):text('플레이','Play'));
   if(i===1){
    const first=document.querySelector('#home a[data-quest]');
    if(!first){row.append(node('small',text('다음 정각','Next hour')));body.append(row);return;}
    link.href=first.getAttribute('href');
    link.onclick=e=>{e.preventDefault();dialog.close();first.focus({preventScroll:true});first.scrollIntoView({block:'center',behavior:'instant'});};
   }else{
    link.href=document.querySelector('#home [data-menu-score-action]').getAttribute('href');
    link.onclick=()=>dialog.close();
   }
   row.append(link);
  }
  body.append(row);
 });
 const outfit=adaptOutfit(trialOutfit(r.week,r.trial?r.trialTheme:trialThemeAt()),value.body);
 const trial=node('div','','week-preview'),art=node('div','','week-art'),details=node('div');
 details.append(node('strong',text('이번 주 무료 체험','Free this week')),
  node('p',[itemById(outfit.top).name,itemById(outfit.bottom).name].join(' · ')),
  node('p',text('홈과 스테이지에만 보여요. 저장된 코디는 그대로예요.','Visible on Home and Stages. Your saved outfit stays intact.')),
  action(r.trial?text('내 코디로 복귀','Restore my look'):text('무료로 입기','Wear for free'),{...today,key:'trial',enable:!r.trial},!ready));
 trial.append(art,details);
 body.append(trial);
 renderAvatar(art,value,{outfit:{...value.equipped,...outfit},mini:true,decorative:true});
}
function refreshNewsDot(){
 if(news)link.toggleAttribute('data-dot',seen()!==news[0].id);
}
function showNews(){
 newsBody.replaceChildren();
 if(!news){
  newsBody.append(node('p',text('소식을 불러오는 중…','Loading updates…')));
  loadNews();
  return;
 }
 const previous=seen();
 let fresh=true;
 for(const item of news){
  if(item.id===previous)fresh=false;
  const [heading,copy]=item[language];
  const article=node('article'),date=node('time',item.date);
  date.dateTime=item.date;
  article.append(date);
  if(fresh)article.append(node('small',text('새 소식','New')));
  article.append(node('h3',heading),node('p',copy));
  newsBody.append(article);
 }
 try{localStorage.setItem(seenKey,news[0].id);}catch{}
 refreshNewsDot();
}
async function loadNews(){
 if(newsRequest)return;
 try{
  newsRequest=fetch('./updates.json',{cache:'no-cache'});
  const response=await newsRequest;
  if(!response.ok)throw Error();
  const list=await response.json();
  if(!Array.isArray(list)||!list.length||!list.every(row=>row?.id&&row.date&&
   ['ko','en'].every(lang=>Array.isArray(row[lang])&&row[lang].length===2&&row[lang].every(v=>typeof v==='string'))))throw Error();
  const changed=news?.[0].id!==list[0].id;
  news=list;
  if(newsDialog.open&&!document.hidden&&(changed||seen()!==list[0].id))showNews();
  else refreshNewsDot();
 }catch{
  if(newsDialog.open&&!news){
   const retry=node('button',text('다시 불러오기','Retry'));
   retry.onclick=showNews;
   newsBody.replaceChildren(node('p',text('소식을 열지 못했어요.','Unable to load updates.')),retry);
  }
 }finally{newsRequest=null;}
}
link.onclick=()=>{
 title.textContent=text('새 소식','Updates');
 newsDialog.showModal();showNews();
};
let lastPuzzleDay=Math.floor(memberNow()/86400000);
function sync(resume=false){
 clearTimeout(midnight);
 const now=memberNow(),date=new Date(now),next=period(now).day;
 const puzzleDay=Math.floor(now/86400000);
 if(day!==next||window.runway&&lastPuzzleDay!==puzzleDay){
  day=next;lastPuzzleDay=puzzleDay;news=null;window.dispatchEvent(new Event('teum-local-day'));
 }
 date.setHours(24,0,0,0);
 const boundary=window.runway?Math.min((next+1)*86400000-32400000,(puzzleDay+1)*86400000):+date;
 midnight=setTimeout(sync,Math.max(100,boundary-now+30));
 // A release can arrive while the app is in the background. Revalidate
 // only on the news page and keep the last usable list while offline.
 if(location.hash.startsWith('#read')&&(!news||resume))loadNews();
 refreshNewsDot();
 refresh();
}
document.getElementById('week-close').onclick=()=>newsDialog.close();
dialog.addEventListener('close',()=>{if(body){releaseAvatar(body);body=null;}});
window.addEventListener('teum-avatar-changed',refresh);
window.addEventListener('storage',e=>{
 if(!e.key||e.key===seenKey)refreshNewsDot();
 if(!e.key||e.key===AVATAR_KEY)refresh();
});
window.addEventListener('hashchange',()=>{newsDialog.close();sync(true);});
window.addEventListener('pageshow',()=>sync(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true);});
sync();
