import {guardDialog} from './dialog-back.mjs';
import {text as t,number,sections,awardXP,maxLevel} from './profile-core.mjs';
import {updateProfile,validNickname} from './profile-store.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {period,trialOutfit} from './week-core.mjs';

function node(tag,copy,cls){
 const el=document.createElement(tag);
 if(copy!=null)el.textContent=copy;
 if(cls)el.className=cls;
 return el;
}
function button(copy,action,cls){
 const b=node('button',copy,cls);
 b.type='button';b.onclick=action;
 return b;
}
function meter(percent){
 const track=node('div',null,'pass-meter'),fill=node('i');
 fill.style.width=percent+'%';track.append(fill);
 return track;
}

export function mount(root){
 // Static template only. Player input always goes through textContent or value.
 root.innerHTML=`
 <div class="pass">
  <div class="pass-hero">
   <a id="pass-picture" href="#avatar" aria-label="${t('코디 바꾸기','Change outfit')}"><span id="pass-avatar"></span></a>
   <div class="pass-id">
    <button id="pass-name" type="button"><strong></strong><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 16 16 4Q18 2 20 4T20 8L8 20 3 21Z M14 6 18 10"/></svg></button>
    <button type="button" id="pass-title"></button>
    <div class="pass-level"><b></b><span></span></div>
    <div id="pass-xp"></div>
   </div>
  </div>
  <form id="pass-edit" hidden>
   <label for="pass-input">${t('닉네임 · 최대 12자','Nickname · up to 12 characters')}</label>
   <div><input id="pass-input" autocomplete="off" required maxlength="24"><button type="submit">${t('저장','Save')}</button><button type="button">${t('취소','Cancel')}</button></div>
  </form>
  <p id="pass-message" role="status" hidden></p>
  <div id="pass-counts">
   <div><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffd579" stroke="#b97730" d="m12 2 3 6 7 1-5 5 1.4 7-6.4-3-6.4 3L7 14 2 9l7-1Z"/></svg>${globalThis.runway?t('지역 별','Stage stars'):t('별','Stars')}<b></b></div>
   <div><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#b0dae0" stroke="#52748e" d="M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z"/></svg>${t('의상','Items')}<b></b></div>
   <div><svg viewBox="0 0 24 24" aria-hidden="true" stroke="#75478e"><path fill="#cea9e4" d="M7 12 4 22l5-2 3 2 3-2 5 2-3-10Z"/><circle cx="12" cy="9" r="7" fill="#ffdb89"/><path d="m9 9 2 2 4-4" fill="none"/></svg>${t('업적','Earned')}<b></b></div>
  </div>
 </div>
 <p id="pass-warning" role="status" hidden></p>
 <div class="pass-tabs" role="group" aria-label="${t('프로필 메뉴','Profile sections')}"></div>
 <div id="pass-panel"></div>
 <details class="pass-rules"><summary>${t('경험치는 어떻게 모으나요?','How do I earn XP?')}</summary>
 <p>${t('새 스테이지 클리어 30 XP, 모은 별마다 10 XP, 퀘스트 완료 25 XP, 자유 플레이 완료 20 XP, 출석 10 XP를 받아요. 업적마다 50 XP가 한 번씩 자동으로 더해져요.','Earn 30 XP per new stage cleared, 10 per star, 25 per quest, 20 per free play finish and 10 per check-in. Each achievement adds 50 XP once, automatically.')}</p>
 <p>${t('이 브라우저에 남아 있는 기록부터 반영해요. 최고 레벨은 50이에요.','Saved records in this browser count too. The level cap is 50.')}</p></details>`;
 const $=selector=>root.querySelector(selector);
 const portrait=$('#pass-avatar'),panel=$('#pass-panel'),tabs=$('.pass-tabs');
 const edit=$('#pass-edit'),input=$('#pass-input'),name=$('#pass-name'),title=$('#pass-title');
 const message=$('#pass-message'),warning=$('#pass-warning');
 let model,tab=0,group=0,titlesKey;
 function say(copy){message.hidden=!copy;message.textContent=copy;}
 function close(){edit.hidden=true;say('');name.focus({preventScroll:true});}
 name.onclick=()=>{
  edit.hidden=false;input.value=model.profile.nickname;input.focus();input.select();say('');
 };
 edit.querySelector('[type=button]').onclick=close;
 edit.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing)close();};
 const failure=t('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.','Could not save. Check browser storage.');
 edit.onsubmit=async e=>{
  e.preventDefault();
  const value=input.value.trim(),start=input.selectionStart,end=input.selectionEnd;
  if(!validNickname(value))say(t('닉네임은 1~12자로 입력해 주세요.','Use 1–12 characters.'));
  else if(await updateProfile({type:'nickname',value})){close();return;}
  else say(failure);
  if(!edit.hidden){input.focus({preventScroll:true});input.setSelectionRange(start,end);}
 };

 const extras=document.getElementById('profile-stats-extra');
 panel.after(extras);
 const labels=[t('업적','Achievements'),t('칭호','Titles'),t('통계','Stats')];
 let dialog;
 if(globalThis.runway){
  dialog=node('dialog',null,'profile-sheet');
  dialog.setAttribute('aria-label',t('내 기록','My records'));
  const main=node('div',null,'profile-body');
  const close=button(t('닫기','Close'),()=>dialog.close());
  const head=node('div',null,'profile-head');
  head.append(tabs,close);
  main.append(panel,extras,$('.pass-rules'));
  dialog.append(head,main);
  root.append(dialog);
 }
 function openTab(i,focus=false){
  select(i);
  if(dialog){
   if(!dialog.open){
    const opener=focus?title:document.activeElement;
    dialog.showModal();
    guardDialog(dialog,opener);
   }
   dialog.lastElementChild.scrollTop=0;
  }
  if(focus)tabs.children[i].focus();
 }
 title.onclick=()=>openTab(1,true);
 labels.forEach((label,i)=>tabs.append(button(label,()=>openTab(i))));
 function select(i,focus=false){
  tab=i;extras.hidden=i!==2;
  titlesKey=null;
  [...tabs.children].forEach((item,k)=>item.setAttribute('aria-pressed',k===i));
  panel.replaceChildren();
  if(i===0)showAwards();
  if(i===1)showTitles();
  if(i===2)showStats();
  if(focus)tabs.children[i].focus();
 }
 function heading(label,count){
  const h=node('h2',label);
  h.append(node('span',count));panel.append(h);
 }
 function showAwards(){
  heading(t('달성한 업적','Achievements earned'),model.earned.length+' / '+model.awards.length);
  const filters=node('div',null,'pass-filters');
  sections.forEach((label,i)=>{
   const b=button(label,()=>{group=i;select(0);$('.pass-filters').children[i].focus({preventScroll:true});});
   const count=model.earned.filter(a=>a.group===i).length;
   b.append(node('small',count+' / '+model.awards.filter(a=>a.group===i).length));
   b.setAttribute('aria-pressed',i===group);filters.append(b);
  });
  panel.append(filters);
  for(const a of model.awards.filter(a=>a.group===group)){
   const row=node('div',null,'pass-goal');
   row.dataset.earned=String(a.earned);
   const badge=node('span',a.earned?'✓':'✦','pass-seal');
   badge.setAttribute('aria-hidden',true);
   const desc=node('div'),reward=node('b','+'+awardXP+' XP');
   desc.append(node('strong',a.name),node('small',a.condition+(a.title?' · '+t('칭호 ','Title · ')+a.title:'')));
   reward.append(node('small',a.earned?t('달성','Earned'):number(a.value)+' / '+number(a.target)));
   row.append(badge,desc,reward);
   if(!a.earned)row.append(meter(100*a.value/a.target));
   panel.append(row);
  }
 }
 // A nickname update in another tab can land between pointerdown and
 // click. Keep the actual buttons mounted while their data is unchanged.
 function titleState(){
  return JSON.stringify([model.profile.title,model.earned.filter(a=>a.title).map(a=>a.id)]);
 }
 function showTitles(){
  titlesKey=titleState();
  const all=model.awards.filter(a=>a.title);
  heading(t('획득한 칭호','Unlocked titles'),all.filter(a=>a.earned).length+' / '+all.length);
  panel.append(node('p',t('획득한 칭호를 눌러 착용하고, 한 번 더 눌러 해제하세요.','Tap an unlocked title to wear it. Tap again to remove it.')));
  const list=node('div',null,'pass-titles');
  const locked=node('details',null,'pass-locked');
  locked.append(node('summary',t('미획득 칭호','Locked titles')+' · '+all.filter(a=>!a.earned).length));
  const more=node('div',null,'pass-titles');locked.append(more);
  for(const a of [...all.filter(a=>a.earned),...all.filter(a=>!a.earned)]){
   const on=model.profile.title===a.id&&a.earned;
   const b=button(a.title,async()=>{
    if(!await updateProfile({type:'title',value:on?null:a.id})){say(failure);return;}
    say('');listFocus(a.id);
   });
   b.dataset.title=a.id;b.disabled=!a.earned;b.setAttribute('aria-pressed',on);
   b.append(node('small',on?t('✓ 착용 중','✓ Equipped'):a.earned?t('착용하기','Equip'):a.condition));
   (dialog&&!a.earned?more:list).append(b);
  }
  panel.append(list);
  if(more.childElementCount)panel.append(locked);
 }
 function listFocus(id){panel.querySelector('[data-title="'+id+'"]')?.focus({preventScroll:true});}
 function showStats(){
  const s=model.stats;
  function stat(label,value){
   const row=node('div',label,'pass-stat');row.append(node('strong',value));panel.append(row);
  }
  heading(t('플레이 기록','Play records'),number(model.xp)+' XP');
  if(dialog)panel.append(node('small',t('아래에 의상 수집률과 부위별 상세가 있어요 ↓','Scroll for wardrobe details ↓'),'stats-more'));
  stat(t('스테이지 클리어','Stages cleared'),s.clears);
  stat(t('별 3개 클리어','Three-star clears'),s.triples);
  stat(t('스테이지 최고 점수','Best stage clear'),number(s.stageBest));
  stat(t('자유 플레이 최고 점수','Free play high score'),number(s.best));
  stat(t('자유 플레이 보상 횟수','Free play rewards'),number(s.games));
  stat(t('퀘스트 보상 횟수','Quest rewards'),number(s.quests));
  stat(t('누적 출석','Days checked in'),number(s.days));
  panel.append(node('h3',t('프로필 도입 이후 기록','Tracked since profiles launched')));
  stat(t('최대 연쇄','Longest chain'),s.chain?'×'+s.chain:'—');
  stat(t('한 수 최고 점수','Best single move'),s.chain?number(s.turnBest):'—');
  heading(t('의상 수집률','Wardrobe collection'),s.owned+' / '+model.collection.reduce((sum,r)=>sum+r.total,0));
  const collection=dialog?node('details'):panel;
  if(dialog){
   collection.append(node('summary',t('부위별 상세','By category')));
   panel.append(collection);
  }
  for(const r of model.collection){
   const row=node('div',r.name,'pass-stat');
   row.append(meter(r.percent),node('span',r.count+' / '+r.total),node('strong',r.percent+'%'));
   collection.append(row);
  }
 }
 function paint(){
  if(!model||root.hidden)return;
  const w=model.wallet,r=w.routine;
  const outfit=r?.trial&&r.week===period().week?{...w.equipped,...trialOutfit(r.week,r.trialTheme)}:w.equipped;
  renderAvatar(portrait,w,{decorative:true,framing:'portrait',outfit});
 }
 window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target)paint();});
 window.addEventListener('teum-local-day',paint);
 function render(data,writeFailed,latest){
  if(latest!=null)group=latest;
  model=data;
  const nickname=data.profile.nickname||t('별빛여행자','Stargazer');
  name.querySelector('strong').textContent=nickname;
  name.setAttribute('aria-label',t('닉네임 변경 · ','Edit nickname · ')+nickname);
  title.textContent=(data.title?'✦ '+data.title:t('칭호 선택','Choose title'))+' ›';
  $('.pass-level b').textContent='Lv. '+data.level;
  const xp=globalThis.runway?t('레벨 XP','Level XP'):'XP';
  $('.pass-level span').textContent=data.level===maxLevel?'MAX':data.current+' / '+data.needed+' '+xp;
  $('#pass-xp').replaceChildren(meter(data.percent));
  const values=[data.stats.stars,data.stats.owned,data.earned.length];
  root.querySelectorAll('#pass-counts b').forEach((el,i)=>{el.textContent=number(values[i]);});
  warning.hidden=data.writable&&data.complete&&!writeFailed;
  warning.textContent=writeFailed?failure:t('일부 기록을 읽지 못했어요. 확인된 기록만 표시하며 원본은 유지해요.','Some saves could not be read. Only verified records are shown. Original data is preserved.');
  paint();
  if(tab!==1||titlesKey!==titleState())select(tab);
 }
 function leave(){dialog?.close();releaseAvatar(portrait);edit.hidden=true;say('');tab=group=0;}
 return {render,leave};
}
