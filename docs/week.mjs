import {language} from './locale.mjs';
import {period,currentWeek,trialOutfit,dailyPoints,seventhBonus,goals,goalPoints} from './week-core.mjs';
import {readAvatar,claimWeek,AVATAR_KEY} from './avatar-store.mjs';
import {itemById} from './avatar-data.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v11';

const text=(ko,en)=>language==='en'?en:ko;
const titles={
 daily:text('출석 도장','Daily check-in'),
 goals:text('주간 목표','Weekly goals'),
 news:text('새 소식','Updates')
};
const labels=[
 text('3일 출석하기','Check in on 3 days'),
 text('시간별 퀘스트 3개 완료','Clear 3 hourly quests'),
 text('자유 플레이 2판 완주','Finish 2 Free play rounds')
];
const links=document.querySelector('.week-links');
const dialog=document.getElementById('week-dialog');
const body=document.getElementById('week-body');
const status=document.getElementById('week-status');
const title=document.getElementById('week-title');
const seenKey='teum-updates-last-v1';
let tab,news,newsRequest,midnight,day=period().day,busy=false;
const node=(tag,copy='',cls='')=>{
 const el=document.createElement(tag);
 el.textContent=copy;
 if(cls)el.className=cls;
 return el;
};
function seen(){
 try{return localStorage.getItem(seenKey);}catch{return null;}
}
function shortcut(key,label,info,dot=false){
 const button=links.querySelector('[data-week="'+key+'"]');
 const span=button.querySelector('span');
 span.textContent=label;
 if(info)span.append(node('small',info));
 button.toggleAttribute('data-dot',dot);
 button.setAttribute('aria-label',[label,info,dot?text('새 알림','New notification'):''].filter(Boolean).join(' '));
}
function refresh(){
 if(document.body.dataset.view!=='home')return;
 const {value,writable,exists}=readAvatar();
 const r=currentWeek(value),today=period();
 const ready=writable&&exists&&today.week===r.week&&today.day>=r.last;
 const available=r.last<today.day;
 const completed=goals.filter(({target},i)=>r.counts[i]===target).length;
 const unread=news?.length&&seen()!==news[0].id;
 const next=dailyPoints+((r.total+1)%7===0?seventhBonus:0);
 shortcut('daily',text('출석','Check in'),!ready?text('저장 확인','Check save'):available?'+'+next+' P':text('완료 ✓','Done ✓'));
 shortcut('goals',text('주간 목표','Weekly'),r.trial?text('체험 중','Trying on'):completed+'/3',
  ready&&goals.some(({target},i)=>r.counts[i]===target&&!(r.paid&(1<<i))));
 shortcut('news',titles.news,unread?text('신규','New'):'',!!unread);
 links.hidden=false;
 if(!dialog.open||tab==='news')return;
 if(busy)return;
 const focus=document.activeElement?.dataset.weekAction;
 releaseAvatar(body);
 if(tab==='daily')daily(r,today,ready);
 if(tab==='goals')weekly(r,today,ready,value);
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
  const origin=tab;
  button.disabled=true;
  const result=await claimWeek(request);
  busy=false;
  refresh();
  if(!dialog.open||origin!==tab)return;
  status.textContent=!result.ok?
   (result.reason==='stale'?text('진행 상황이 바뀌었어요. 다시 확인해 주세요.','Progress changed. Check again.'):text('저장하지 못했어요. 저장 공간을 확인해 주세요.','Could not save. Check browser storage.')):
   result.points?text('받았어요! +','Collected! +')+result.points+' P':
   request.enable?text('이번 주 의상을 적용했어요.','Weekly outfit applied.'):text('내 코디로 돌아왔어요.','Your saved look is back.');
  if(document.activeElement===document.body)document.getElementById('week-close').focus({preventScroll:true});
 };
 return button;
}
function daily(r,today,ready){
 const checked=r.last===today.day;
 const filled=checked&&r.total%7===0?7:r.total%7;
 const stamps=node('ol','','week-stamps');
 for(let i=1;i<=7;i++){
  const marked=i<=filled;
  const item=node('li',marked?'✓':i===7?'+'+seventhBonus:i);
  item.classList.toggle('done',marked);
  item.classList.toggle('today',i===filled+(checked?0:1));
  item.setAttribute('aria-label',text(i+'번째 도장','Stamp '+i)+(marked?text(' 완료',' collected'):''));
  stamps.append(item);
 }
 const reward=dailyPoints+(filled===6?seventhBonus:0);
 const button=action(checked?text('오늘 출석 완료 ✓','Checked in today ✓'):text('출석하고 +'+reward+' P 받기','Check in for +'+reward+' P'),{...today,key:'checkin'},checked||!ready);
 button.classList.add('day-reward');
 body.append(node('p',text('매일 10 P, 일곱 번째 도장마다 40 P 더! 하루를 건너뛰어도 도장은 남아요.','Get 10 P a day and an extra 40 P every seventh stamp. Missed days never erase stamps.')),
  stamps,button,node('p',text('누적 '+r.total+'일 · 매일 기기 시간 0시에 열려요.',r.total+' check-ins · Available at local midnight.')));
}
function weekly(r,today,ready,value){
 body.append(node('p',text('월요일 0시에 바뀌어요. 그전에 완료한 목표의 포인트를 받아 주세요.','Claim rewards before Monday at midnight, local time.')));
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
   const check=node('button',r.last===today.day?text('출석 완료','Checked in'):text('출석','Check in'));
   check.onclick=()=>show('daily');
   row.append(check);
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
 const outfit=trialOutfit(r.week);
 const trial=node('div','','week-preview'),art=node('div','','week-art'),details=node('div');
 details.append(node('strong',text('이번 주 무료 체험','Free this week')),
  node('p',[itemById(outfit.top).name,itemById(outfit.bottom).name].join(' · ')),
  node('p',text('홈과 스테이지에만 보여요. 저장된 코디는 그대로예요.','Visible on Home and Stages. Your saved outfit stays intact.')),
  action(r.trial?text('내 코디로 복귀','Restore my look'):text('무료로 입기','Wear for free'),{...today,key:'trial',enable:!r.trial},!ready));
 trial.append(art,details);
 body.append(trial);
 renderAvatar(art,value,{outfit:{...value.equipped,...outfit},mini:true,decorative:true});
}
function showNews(){
 body.replaceChildren();
 if(!news){
  body.append(node('p',text('소식을 불러오는 중…','Loading updates…')));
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
  body.append(article);
 }
 try{localStorage.setItem(seenKey,news[0].id);}catch{}
 refresh();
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
  news=list;
  if(dialog.open&&tab==='news')showNews();
  else refresh();
 }catch{
  if(dialog.open&&tab==='news'){
   const retry=node('button',text('다시 불러오기','Retry'));
   retry.onclick=showNews;
   body.replaceChildren(node('p',text('소식을 열지 못했어요.','Unable to load updates.')),retry);
  }
 }finally{newsRequest=null;}
}
function show(key){
 tab=key;
 title.textContent=titles[key];
 status.textContent='';
 releaseAvatar(body);
 if(!dialog.open)dialog.showModal();
 else document.getElementById('week-close').focus({preventScroll:true});
 dialog.scrollTop=0;
 if(key==='news')showNews();else refresh();
}
function sync(){
 clearTimeout(midnight);
 const now=Date.now(),date=new Date(now),next=period(now).day;
 if(day!==next){
  day=next;
  news=null;
  status.textContent='';
  window.dispatchEvent(new Event('teum-local-day'));
 }
 date.setHours(24,0,0,0);
 midnight=setTimeout(sync,Math.max(100,date-now));
 refresh();
 if(!news&&document.body.dataset.view==='home')loadNews();
}
links.onclick=e=>{
 const key=e.target.closest('[data-week]')?.dataset.week;
 if(key)show(key);
};
document.getElementById('week-close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>releaseAvatar(body));
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientY<dialog.getBoundingClientRect().top)dialog.close();});
window.addEventListener('teum-avatar-changed',refresh);
window.addEventListener('storage',e=>{if(!e.key||[AVATAR_KEY,seenKey].includes(e.key))refresh();});
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();sync();});
window.addEventListener('pageshow',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
sync();
