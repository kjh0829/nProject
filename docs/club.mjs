import {pager} from './pager.mjs';
import {journeyCatalog,stageNumber} from './campaign.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {itemById} from './avatar-data.mjs';
import {currentWeek,period} from './week-core.mjs';
import {claimWeek} from './avatar-store.mjs';
import {decodeStyle} from './style-code.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const $=s=>document.getElementById('hub').querySelector(s),root=$('article'),dialog=$('dialog'),form=$('form');
const time=at=>new Date(at).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'});
const num=n=>n.toLocaleString('ko-KR');
const labels={register:'가입',claimAvatarGame:'퍼즐 보상',claimVisit:'출석',claimWeek:'주간 목표',openThemeBox:'테마 상자',boutique:'상점',purchaseAvatar:'구매',purchaseAndWearAvatar:'코디 적용',mission:'미션',points:'포인트 조정',give:'의상 지급',take:'의상 회수',bar:'이용 제한',allow:'제한 해제',mail:'우편',offer:'특가 설정',endoffer:'특가 해제',event:'이벤트 등록',end:'이벤트 마감',resolve:'신고 처리',tester:'시험 계정 생성',allitems:'시험 의상',attendance:'출석 시험',unlock:'시험 스테이지',reset:'시험 초기화',saveFirstLook:'첫 코디',claimWardrobeRewards:'의상 보상',saveFair:'이벤트',initial:'기존 보유'};
function node(parent,tag,txt='',cls=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el;
}
const box=(p,c='')=>node(p,'div','',c);
const link=(p,label,href)=>{const a=node(p,'a',label,'button');a.href=href;return a;};
function section(title,fold=false,parent=root){
 const s=node(parent,fold?'details':'section');node(s,fold?'summary':'h2',title);return s;
}
function row(parent,title,sub=''){
 const r=box(parent,'row'),info=box(r);node(info,'b',title);if(sub)node(info,'small',sub);return r;
}
function button(parent,label,fn,solid=false){
 const b=node(parent,'button',label,solid?'solid':'');b.type='button';
 if(!fn)b.disabled=true;
 else b.onclick=async()=>{
  b.disabled=true;
  try{await fn();}catch(e){notice(e.message);}finally{b.disabled=false;}
 };
 return b;
}
function input(parent,placeholder,type='text'){
 const el=node(parent,'input');el.type=type;el.placeholder=placeholder;el.setAttribute('aria-label',placeholder);return el;
}
function select(parent,options,label='선택'){
 const el=node(parent,'select');el.setAttribute('aria-label',label);
 for(const [key,title] of options)el.add(new Option(title,key));
 return el;
}
function bar(parent,n,max){
 const el=node(parent,'progress');el.max=max||1;el.value=max?Math.min(n,max):1;el.setAttribute('aria-label','진행도');
}
const previews=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!target.isConnected)continue;
  if(isIntersecting)target.drawPreview();
  else releaseAvatar(target);
 }
},{rootMargin:'240px'});
function clearArt(container){
 for(const art of container.querySelectorAll('.art'))previews.unobserve(art);
 releaseAvatar(container);
}
function art(parent,value,options={}){
 const target=box(parent,'art');
 if(value){
  target.drawPreview=()=>renderAvatar(target,value,{decorative:true,mini:true,...options});
  previews.observe(target);
 }
 return target;
}
const member=window.runway;
let data,timer,sequence=0;
const params=()=>new URLSearchParams(location.hash.split('?')[1]);
const page=()=>location.hash.startsWith('#hub?')?params().get('tab'):null;
const view=()=>params().get('view');
const playerName=id=>id===member.owner?'나':id?.slice(0,6);
export function notice(msg){
 const toast=document.getElementById('rp-notice');
 clearTimeout(timer);toast.textContent=msg;toast.hidden=false;
 timer=setTimeout(()=>toast.hidden=true,3500);
}
async function api(path,body){
 const opts={cache:'no-store'};
 if(body)Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/json','X-Player':member.owner},body:JSON.stringify({owner:member.owner,...body})});
 const res=await fetch('/api/'+path,opts);
 if(res.status===401)location.replace('/');
 if(!res.ok)throw Error(({400:'입력 내용을 확인하세요.',403:'비밀번호나 권한을 확인하세요.',409:'이미 처리됐거나 조건이 맞지 않아요. 잔액과 최신 기록을 확인하세요.',429:'잠시 후 다시 시도해 주세요.'})[res.status]||'연결을 확인하고 다시 시도하세요.');
 return res.json();
}
async function act(action,fields={},msg='저장했어요',path='club'){
 const out=await api(path,{...fields,action});
 await load(true);notice(msg);return out;
}
function open(title,fields,submit,caption='확인'){
 const region=$('#fields');region.replaceChildren();$('dialog h2').textContent=title;$('dialog [role=alert]').textContent='';
 const controls={};
 for(const [name,label,type,initial] of fields){
  if(!name){node(region,type||'p',label);continue;}
  const wrap=node(region,'label',label);
  const el=Array.isArray(type)?select(wrap,type,label):input(wrap,label,type);
  if(initial!==undefined)el.value=initial;
  if(type==='password'){el.minLength=8;el.maxLength=128;el.autocomplete=name==='password'?'current-password':'new-password';}
  el.required=true;controls[name]=el;
 }
 const ok=$('footer .solid');ok.textContent=caption;ok.hidden=!submit;
 $('#cancel').textContent=submit?'취소':'닫기';
 form.onsubmit=async e=>{
  e.preventDefault();if(ok.disabled||!submit)return;
  ok.disabled=true;$('#cancel').disabled=true;
  try{
   const result=await submit(Object.fromEntries(Object.entries(controls).map(([k,el])=>[k,el.type==='number'?el.valueAsNumber:el.value])));
   dialog.close();
   if(result?.code||result?.password)open('지금 따로 보관하세요',[[null,'이 화면을 닫으면 다시 표시되지 않습니다.'],[null,result.code||result.name+' / '+result.password,'code']]);
  }catch(error){$('dialog [role=alert]').textContent=error.message;}
  finally{ok.disabled=false;$('#cancel').disabled=false;}
 };
 region.scrollTop=0;
 if(!dialog.open)dialog.showModal();
}
$('#cancel').onclick=()=>dialog.close();
dialog.oncancel=e=>{if($('#cancel').disabled)e.preventDefault();};
const confirmAction=(title,note,fn)=>open(title,[[null,note]],fn);
const eligible=q=>q.n>=q.goal&&!q.claimed;
function tabs(options){
 const nav=node(root,'nav');
 for(const [key,name] of options){
  const a=node(nav,'a',name);
  a.href='#hub?tab='+page()+'&view='+key;
  if((view()||options[0][0])===key)a.setAttribute('aria-current','page');
 }
}
function group(q){
 if(q.mail)return 'mail';
 if(q.ref.startsWith('set:'))return 'set';
 if(q.ref.startsWith('week:')||q.routine)return 'week';
 if(q.ref.startsWith('pass:')||q.ref.startsWith('event:'))return 'season';
 return q.ref.startsWith('day:')?'day':'growth';
}
async function collect(batch){
 try{
  const {points,stars}=await api('club',{action:'collect',refs:batch.map(q=>q.ref)});
  await load(true);
  notice([points&&'+'+points+' P',stars&&'+'+stars+' ★'].filter(Boolean).join(' · ')+' 받았어요');
 }catch(e){await load(true);throw e;}
}
function rewards(){
 const ready=data.missions.filter(eligible);
 const header=box(root,'reward-top');
 node(header,'h1','보상함');
 button(header,ready.length?'모두 받기 · '+ready.length:'받을 보상 없음',ready.length?()=>collect(ready):null,true);
 const names={day:'일일',week:'주간',season:'시즌',set:'수집',growth:'성장',mail:'선물'};
 const filter=view();
 if(!Object.hasOwn(names,filter)){
  const cards=node(root,'nav','','reward-grid');
  for(const [key,name] of Object.entries(names)){
   const batch=data.missions.filter(q=>group(q)===key);
   const claim=batch.filter(eligible).length,done=batch.filter(q=>q.claimed).length;
   const a=node(cards,'a');
   a.href='#hub?tab=rewards&view='+key;
   a.setAttribute('aria-label',name);
   a.insertAdjacentHTML('afterbegin',member.rewardIcon(key));
   const line=box(a);
   node(line,'b',name);
   if(claim)node(line,'em',claim+'개 받기');
   node(a,'small',key==='mail'?(claim?'새 선물 도착':'새 선물 없음'):batch.length?
    (done===batch.length?'모두 받았어요':(done+claim)+' / '+batch.length+' 달성'):'진행 중인 미션 없음');
   if(key!=='mail'&&batch.length)bar(a,done+claim,batch.length);
   a.setAttribute('aria-description',a.innerText.replace(name,''));
  }
  const links=box(root,'actions');
  link(links,'자동 지급 · 내역','#hub?tab=history');
  link(links,'의상 직접 선택','#avatar?gifts=1');
  return;
 }
 const sectionName={day:'일일 미션',week:'주간 목표',season:'기간 미션과 시즌 보상',set:'테마별 수집 보상',growth:'성장 미션',mail:'선물함'};
 const s=section(sectionName[filter]);
 link(s,'‹ 보상함 전체','#hub?tab=rewards');
 const routine=currentWeek(member.value);
 if(filter==='day'){
  node(s,'small','출석 '+routine.total+'일 · 매일 자동 지급 · 7회마다 추가 보너스');
  node(s,'small','일일 미션은 한국 자정에 갱신돼요. 오늘의 퍼즐 완주도 포함됩니다.');
 }
 if(filter==='week')node(s,'p','월요일 한국 시각 0시에 출석·퀘스트·자유 플레이 목표가, 오전 9시에 주간 퍼즐 미션이 갱신돼요.');
 if(filter==='season')node(s,'p','이벤트 성공 +3, 실패 +1 · 시즌 경험치로 순서대로 받으세요.');
 if(filter==='set'){
  link(s,'의상 도감과 상자 열기','#avatar?book=1');
  link(s,'지역 의상 직접 선택','#avatar?gifts=1');
 }
 const list=data.missions.filter(q=>group(q)===filter);
 const next=data.missions.find(q=>q.step!==undefined&&!q.claimed);
 if(!list.length)node(s,'p',filter==='mail'?'받을 선물이 없어요.':'진행 중인 미션이 없어요.');
 const received=list.filter(q=>q.claimed);
 const pending=box(s);
 const done=received.length?section('받은 보상 · '+received.length,true,s):null;
 const rank=q=>eligible(q)?0:q.claimed?2:1;
 for(const q of list.sort((a,b)=>rank(a)-rank(b))){
  const r=row(q.claimed?done:pending,q.name,q.mail?'운영자 선물':Math.min(q.n,q.goal)+' / '+q.goal+'  ·  '+q.amount+' P');
  if(!q.mail)bar(r.firstChild,q.n,q.goal);
  if(q.claimed)node(r,'small','✓ 받음');
  else if(eligible(q)){
   const locked=q.step!==undefined&&q!==next;
   button(r,locked?'이전 단계부터':q.amount+(q.mail?' ★':' P')+' 받기',locked?null:()=>collect([q]),true);
  }else{
   const target={days:'#home',score:'#challenge?mode=score',quest:'#play?quests=1'}[q.routine]||
    (group(q)==='set'?'#avatar?view=shop&theme='+q.ref.slice(4):q.ref==='stars:3'?'#journey':'#play');
   link(r,'이동 ›',target);
  }
 }
 if(filter==='week'){
  button(s,routine.trial?'무료 체험 종료':'이번 주 무료 의상 체험',async()=>{
   const result=await claimWeek({...period(),key:'trial',enable:!routine.trial});
   if(!result.ok)throw Error('다시 시도해 주세요.');
   await load(true);notice('홈과 스테이지에 적용했어요');
  });
 }
 if(filter==='mail')link(s,'선물 수령 내역','#hub?tab=history&view=stars');
}
// Ignore late searches and detached panels, including after a logout or a new tab.
function records(parent,kind,draw,{search=false,period=false,initial}={}){
 const filters=box(parent,'record-filters');
 const term=search?input(filters,'검색 · 아이디 또는 닉네임','search'):null;
 const days=period?select(filters,[[0,'전체 기간'],[1,'하루'],[7,'7일'],[30,'30일'],[90,'90일']],'조회 기간'):null;
 if(term)term.maxLength=60;
 if(!term&&!days)filters.remove();
 const controls=box(parent),list=box(parent,'record-list');
 let request=0,timer;
 function show(result){
  list.replaceChildren();
  if(!result.rows.length)node(list,'p','기록이 없어요.');
  draw(list,result.rows);
  pager(controls,list,result,index=>fetchPage(index,true));
 }
 async function fetchPage(index=0,scroll=false){
  const ticket=++request;
  const query=new URLSearchParams({kind,page:index,q:term?.value||'',days:days?.value||0});
  try{
   const result=await api('records?'+query);
   if(ticket!==request||!parent.isConnected)return;
   show(result);
   if(scroll)controls.scrollIntoView({block:'nearest'});
  }catch(e){
   if(ticket!==request)return;
   list.textContent=e.message;
   button(list,'다시 시도',()=>fetchPage(index));
  }
 }
 if(term)term.oninput=()=>{request++;clearTimeout(timer);timer=setTimeout(()=>fetchPage(),200);};
 if(days)days.onchange=()=>fetchPage();
 if(initial)show(initial);
 else if(parent.tagName==='DETAILS')parent.addEventListener('toggle',()=>fetchPage(),{once:true});
 else return fetchPage();
}
function historyPage(){
 const modes=[['points','포인트'],['stars','별'],['closet','의상']];
 const kind=modes.find(([key])=>view()===key)?.[0]||'points';
 node(root,'h1','거래 내역');
 tabs(modes);
 const s=section({points:'포인트 · '+num(avatarBalance(member.value))+' P',stars:'별 · '+num(data.stars)+' ★',closet:'보유 의상 획득 기록'}[kind]);
 return records(s,kind,(list,rows)=>{
  for(const r of rows){
   if(kind==='points')transaction(list,r);
   else if(kind==='stars')row(list,r.ref.startsWith('mail:')?'선물':r.ref.startsWith('daily:')?'오늘의 퍼즐':r.ref.startsWith('season:')?'시즌 보상':'교환',time(r.at)+' · '+r.delta+' ★');
   else row(list,itemById(r.sku)?.name||r.sku,(labels[r.source]||r.source)+' · '+time(r.acquired));
  }
 });
}
function transaction(parent,h,who=''){
 const r=row(parent,who+(labels[h.action]||h.action),time(h.at)+' · '+(itemById(h.detail)?.name||h.detail));
 node(r,'b',(h.delta>0?'+':'')+h.delta+' P → '+h.balance+' P');
}
const socialState=new Map();
const largeGallery=matchMedia('(min-height:860px)');
largeGallery.addEventListener('change',()=>{if(page()==='social')load(true);});
async function social(token){
 const options=[['week','주간 대회'],['season','시즌 대회'],['looks','코디'],['friends','친구'],['ranks','순위']];
 const mode=options.find(([key])=>view()===key)?.[0]||'week';
 tabs(options);
 if(member.testing){
  node(section('시험 계정'),'p','시험 계정은 친구, 투표, 대회 및 순위에 참가할 수 없어요.');
  return;
 }
 const state=socialState.get(mode)||{group:mode==='friends'?'friends':'all',period:'day',page:0};
 socialState.set(mode,state);
 const size=largeGallery.matches?6:4;
 const d=await api('community?'+new URLSearchParams({...state,section:mode,size}));
 if(page()!=='social'||token!==sequence)return;
 state.page=d.index;delete state.locate;
 function change(fields){
  Object.assign(state,{page:0},fields);
  load();
 }
 function respond(id,send){
  state.locate=id;
  return send().finally(()=>{delete state.locate;});
 }
 function publish(){
  const line=box(root,'my-style');
  art(line,member.value);
  const info=box(line);
  node(info,'b',data.display);node(info,'small',data.style?'대표 코디 공개 중':'나만 보기');
  button(line,data.style?'갱신':'코디 공개',()=>confirmAction('코디 공개','다른 회원에게 닉네임과 착용 의상이 표시됩니다.',()=>act('publish',{style:data.currentStyle},'공개했어요','publish')),true);
  if(data.style)button(line,'비공개',()=>confirmAction('공개 중지','출품한 코디와 득표가 삭제됩니다.',()=>act('publish',{style:null},'공개를 중지했어요','publish')));
 }
 if(mode==='ranks'){
  const ranks=section('퍼즐 순위');
  const periods=box(ranks,'actions'),board=box(ranks);
  for(const [value,label] of [['day','오늘'],['week','이번 주'],['season','시즌']]){
   button(periods,label,()=>change({period:value,full:false}),state.period===value);
  }
  const draw=(r,name)=>row(board,(r.placement||r.rank)+'위 · '+(name||r.nick),num(r.points)+'점');
  if(!d.count)node(board,'small','아직 점수가 없어요.');
  const entries=state.full?d.rows:d.rows.slice(0,3);
  for(const r of entries)draw(r,r.owner===member.owner?r.nick+' · 나':'');
  if(d.mine&&!entries.some(r=>r.owner===member.owner))draw(d.mine,'나');
  if(!d.mine)node(board,'small','내 순위 · 기록 없음');
  if(state.full)pager(box(ranks),board,d,page=>change({page}));
  if(d.count>3)button(ranks,state.full?'상위 3명만 보기':'전체 순위 · '+d.count+'명',()=>change({full:!state.full}));
  const rankKey='star-rank',joined=localStorage.getItem(rankKey)===member.owner;
  node(ranks,'small','참여 시 오늘의 퍼즐 점수와 닉네임이 공개돼요. 주간 순위는 일일 최고점 합계입니다.');
  button(ranks,joined?'이 기기의 점수 제출 중지':'이 기기에서 순위 참가',()=>{
   if(joined)localStorage.removeItem(rankKey);else localStorage.setItem(rankKey,member.owner);
   return load(true);
  });
  if(data.frame)node(ranks,'p','달빛 테두리 장착 중');
  else if(data.stars>=5)button(ranks,'달빛 테두리 교환 · 5★',()=>confirmAction('테두리 교환','별 5개를 사용합니다.',()=>act('exchange',{},'교환했어요','exchange')));
  return;
 }
 if(mode!=='friends')publish();
 const weekly=mode==='week',seasonal=mode==='season';
 const main=section(weekly?'주간 런웨이 · '+d.theme:seasonal?'시즌 코디 대회':mode==='friends'?'친구 관리':'코디 구경');
 main.className='showcase';
 const head=box(main,'show-head');head.append(main.firstElementChild);
 const participate=(action,other)=>act(action,{season:d.season,other},'반영했어요','season');
 if(weekly){
  if(d.entered)button(head,'출품 취소',()=>confirmAction('출품 취소','이번 주 득표도 삭제됩니다.',()=>act('withdraw',{week:d.week})));
  else if(data.style===data.currentStyle&&data.style)button(head,'대표 코디 출품',()=>act('entry',{week:d.week},'주간 대회에 출품했어요'),true);
  node(main,'small',time(d.ends)+' 마감 · '+(data.style===data.currentStyle?'투표는 바꿀 수 있어요.':'현재 코디를 공개한 뒤 출품하세요.'));
 }else if(seasonal){
  if(!d.joined)button(head,'시즌 참가',()=>participate('join'));
  else{
   if(!d.entered&&data.style)button(head,'고정 코디 출품',()=>participate('enter'));
   button(head,'참가 취소',()=>confirmAction('시즌 취소','현재 출품과 득표도 삭제돼요.',()=>participate('withdraw')));
  }
  node(main,'small',time(d.ends)+' 마감 · 각 부문 상위 3명에게 5·3·1 ★');
 }else{
  const filter=select(head,[['all','전체 공개 코디'],['friends','내 친구'],['received','받은 신청'],['sent','보낸 신청']],'회원 구분');
  filter.value=state.group;
  filter.onchange=()=>change({group:filter.value});
 }
 const cards=box(main,'gallery');
 for(const [i,r] of d.rows.entries()){
  const c=box(cards,'tile');
  art(c,decodeStyle(r.style));
  if(weekly||seasonal){
   node(c,'b',(r.rank||d.index*size+i+1)+'위 · '+r.nick);
   const votes='♥ '+(r.votes??r.points);
   if(r.owner===member.owner)node(c,'small',votes+' · 내 코디');
   else button(c,votes+(r.voted?' 취소':' 투표'),()=>respond(r.owner,()=>weekly?
    act(r.voted?'unvote':'vote',{target:r.owner,week:d.week}):
    participate(r.voted?'undo':'vote',r.owner)),!!r.voted);
  }else{
   node(c,'b',r.nick);
   const connect=(kind,on)=>act('connect',{kind,other:r.id,on},'반영했어요','connect');
   const actions=box(c,'actions');
   button(actions,(r.voted?'♥ ':'♡ ')+r.votes,()=>respond(r.id,()=>connect('vote',!r.voted)),!!r.voted);
   const more=button(actions,'⋯',()=>{
    open(r.nick,[],null);
    const options=box($('#fields'),'member-options');
    button(options,r.sent?(r.received?'친구 해제':'신청 취소'):r.received?'친구 수락':'친구 신청',async()=>{
     await connect('friend',!r.sent);dialog.close();
    },!r.sent);
    button(options,'신고',()=>open('신고 사유',[['category','사유',[['style','코디'],['conduct','행동'],['other','기타']]]],v=>act('report',{...v,other:r.id},'접수했어요','report')));
    button(options,'차단',()=>confirmAction('회원 차단','서로의 코디와 투표가 숨겨집니다.',()=>connect('block',true)));
   });
   more.setAttribute('aria-label',r.nick+' 더보기');
  }
 }
 if(!d.rows.length)node(main,'p',weekly||seasonal?'아직 출품된 코디가 없어요.':'표시할 코디가 없어요.');
 pager(box(main),cards,d,page=>change({page}));
 if(d.blocked?.length){
  const blocked=section('차단 관리 · '+d.blocked.length,true);
  for(const {other} of d.blocked)button(blocked,'차단 해제 · '+playerName(other),()=>act('connect',{kind:'block',other,on:false},'해제했어요','connect'));
 }
}
function account(){
 const profile=section('내 계정');
 node(profile,'h1',data.display);
 node(profile,'small','가입일 '+time(data.joined)+' · '+(member.admin?'운영자':data.testing?'시험 계정':'일반 회원'));
 const password=['password','현재 비밀번호','password'];
 button(profile,'닉네임 변경',()=>open('닉네임 변경',[['nick','공개 닉네임 · 최대 12자','text',data.nick||'']],v=>act('nick',v)));
 button(profile,'비밀번호 변경',()=>open('비밀번호 변경',[password,['next','새 비밀번호 · 8자 이상','password'],['repeat','새 비밀번호 확인','password'],[null,'다른 기기에서 로그아웃되고 이전 복구 코드가 무효화됩니다.']],v=>{
  if(v.next!==v.repeat)throw Error('새 비밀번호가 일치하지 않아요.');
  return act('password',v,'비밀번호를 바꿨어요');
 }));
 button(profile,data.recovery?'복구 코드 다시 발급':'복구 코드 발급',()=>open('일회용 복구 코드',[password,[null,'아이디와 함께 안전한 곳에 보관하세요. 재발급하면 이전 코드는 사용할 수 없습니다.']],v=>api('club',{action:'recovery',...v})));
 const log=section('최근 로그인');
 records(log,'logins',(list,items)=>{
 for(const l of items){
  const r=row(list,l.device+(l.current?' · 현재 기기':''),time(l.at)+(l.expires?' · 활성':' · 종료'));
  if(l.expires&&!l.current)button(r,'종료',()=>act('revoke',{target:l.id}));
 }
 });
 button(log,'다른 기기 모두 로그아웃',()=>act('others'));
 const signout=async action=>{
  await api('club',typeof action==='object'?action:{action});
  member.signOut();
 };
 button(log,'전체 로그아웃',()=>confirmAction('전체 로그아웃','현재 기기도 로그아웃됩니다.',()=>signout('logoutall')));
 if(!member.admin)button(log,'회원 탈퇴 예약',()=>open('회원 탈퇴',[password,[null,'공개 코디와 출품은 즉시 삭제됩니다. 7일 안에 다시 로그인하면 탈퇴가 취소됩니다. 기기 백업과 기존 DB 백업에는 기록이 남을 수 있습니다.']],v=>signout({...v,action:'leave'})));
}
async function manage(token){
 if(!member.admin)return;
 const d=await api('manage');
 if(page()!=='manage'||token!==sequence)return;
 const people=new Map(d.members.map(m=>[m.owner,m]));
 const who=id=>people.get(id)?.name||id;
 const dash=section('운영 대시보드');
 const stats=box(dash,'grid');
 for(const [label,value] of [['가입 회원',d.totals.members],['활성 세션',d.totals.sessions],['미처리 신고',d.totals.reports],['잔액 불일치',d.failures.length]]){
  const t=box(stats,'tile');node(t,'small',label);node(t,'h2',String(value));
 }
 link(dash,'DB 백업과 거래 내역','/admin');
 const team=section('회원 관리');

 const items=d.items.map(i=>[i.id,i.name+' · '+i.id]);
 const reason=['reason','작업 사유 · 필수','text'];
 function command(parent,label,action,fields=[],target,extra={}){
  button(parent,label,()=>open(label,[[null,target?'대상 · '+who(target):'운영자 작업 기록에 저장됩니다.'],...fields,reason],async values=>{
   if(action==='offer')values.enabled=values.enabled==='yes';
   const result=await api('club',{action,target,rev:people.get(target)?.rev,request:crypto.randomUUID(),...extra,...values});
   await load(true);notice('처리했어요');return result;
  },'실행'));
 }
 function draw(list,members){
  people.clear();
  for(const m of members){
   people.set(m.owner,m);
   const card=section(m.name+(m.test?' · 시험':'')+(m.blocked?' · 제한':'')+' / '+m.points+' P',true,list);
   node(card,'p',(m.nick||'닉네임 미설정')+' · 의상 '+m.owned.length+'개 · 최근 로그인 '+(m.last?time(m.last):'이전 기록 없음'));
   if(m.leaveAt)node(card,'p','탈퇴 예정 '+time(m.leaveAt));
   const inventory=section('보유 의상',true,card);
   node(inventory,'p',m.owned.map(s=>itemById(s)?.name||s).join(' · '));
   const buttons=box(card,'actions');
   command(buttons,'포인트 조정','points',[['amount','지급은 양수, 회수는 음수 · 최대 10,000 P','number']],m.owner);
   command(buttons,'의상 지급','give',[['sku','의상',items]],m.owner);
   if(m.gifts.length)command(buttons,'의상 회수','take',[['sku','운영자가 지급한 미착용 의상',items.filter(([id])=>m.gifts.includes(id))]],m.owner);
   command(buttons,'선물 발송','mail',mailFields,m.owner);
   if(!m.admin)command(buttons,m.blocked?'이용 제한 해제':'이용 제한',m.blocked?'allow':'bar',[],m.owner);
   if(m.test){
    command(buttons,'일반 상점 의상 전체 지급','allitems',[],m.owner);
    command(buttons,'7일 출석 시험','attendance',[[null,'출석 0~1일인 시험 계정에 오늘까지 7일의 출석과 보너스를 반영합니다.']],m.owner);
    command(buttons,'스테이지 이동','unlock',[['amount','스테이지 번호 · 1~'+d.max,'number']],m.owner);
    command(buttons,'시험 진행 초기화','reset',[[null,'이 시험 계정의 기록·보상·친구와 저장 코디를 초기화하고 세션을 종료합니다.']],m.owner);
   }
  }
 }
 const mailFields=[['message','선물 메시지','text'],['amount','별 1~10개','number',1]];
 records(team,'members',draw,{search:true,initial:{rows:d.members,index:0,total:Math.max(1,Math.ceil(d.totals.members/5))}});
 command(team,'시험 계정 생성','tester',[[null,'임시 비밀번호를 한 번 표시합니다. 대회와 순위에는 참가할 수 없습니다.']]);
 const offers=section('상점 · 이벤트',true);
 command(offers,'가격·판매 설정','offer',[['sku','상품',items],['amount','특가 P · 정가 이하','number'],['days','기간 · 1~90일','number',7],['enabled','판매',[['yes','판매'],['no','중지']]]]);
 for(const o of d.offers)command(row(offers,itemById(o.sku)?.name,o.enabled?o.price+' P':'판매 중지'),'설정 해제','endoffer',[],null,{sku:o.sku});
 command(offers,'기간 한정 미션','event',[['message','미션명 · 등록 이후 퍼즐 1판 완주','text'],['amount','보상 · 1~1000 P','number',30],['days','기간 · 1~90일','number',7]]);
 for(const f of d.events.filter(e=>e.ends>Date.now()))command(row(offers,f.label,f.points+' P · '+time(f.ends)),'마감','end',[],f.id);
 command(offers,'전체 회원 선물','mail',mailFields,'all');
 const reports=section('신고 처리 · '+d.totals.reports,true);
 records(reports,'reports',(list,items)=>{
  for(const r of items)command(row(list,r.name,r.category+' · '+time(r.at)),'처리 완료','resolve',[],String(r.id));
 });
 const stages=section('스테이지별 기록',true);
 node(stages,'p','일반 회원의 첫 클리어와 확인된 실패를 집계합니다. 반복 보상 요청은 제외합니다.');
 const chapters=journeyCatalog.chapters;
 const region=select(stages,chapters.map((c,i)=>[i,c.name]),'지역');
 const counts=box(stages);
 region.onchange=()=>{
  counts.replaceChildren();
  const levels=new Set(chapters[region.value].levelIds.map(stageNumber));
  for(const r of d.stages.filter(r=>levels.has(r.level)).sort((a,b)=>a.level-b.level))
   row(counts,'스테이지 '+r.level,r.attempts+'판 · 성공 '+Math.round(100*r.wins/r.attempts)+'% · 평균 '+r.score+'점');
  if(!counts.childElementCount)node(counts,'p','기록이 없어요.');
 };
 region.onchange();
 const logs=section('회원별 거래 검색',true);
 records(logs,'transactions',(list,rows)=>{
  for(const h of rows)transaction(list,h,h.name+' · ');
 },{search:true,period:true});
 const audit=section('운영자 작업 기록',true);
 records(audit,'audit',(list,rows)=>{
 for(const a of rows){
  let note=a.reason;
  try{
   const {reason,sku,amount,days,message}=JSON.parse(note);
   if(reason)note=[reason,sku,amount,days&&days+'일',message].filter(x=>x!=null).join(' · ');
  }catch{}
  row(list,(a.actorName||a.actor)+' · '+(labels[a.action]||a.action)+' · '+(a.targetName||a.target||'전체'),time(a.at)+' · '+note);
 }
 },{search:true,period:true});
}
export async function refresh(){
 const info=await api('club');
 if(info.owner!==member.owner){location.replace('/');return;}
 if(info.rev>member.rev){
  const {member:fresh}=await api('profile');
  if(fresh?.owner!==member.owner){location.replace('/');return;}
  if(fresh.rev>member.rev){
   Object.assign(member,fresh);
   try{localStorage.setItem('teum-avatar-v1',JSON.stringify(member.value));}catch{}
   window.dispatchEvent(new Event('teum-avatar-changed'));
  }
 }
 if(data&&data.rev>info.rev)return;
 data=info;
 member.pricing=info.pricing;member.summary=info.summary;
 member.nick=info.nick;member.title=info.title;
 document.body.classList.toggle('moon-frame',info.frame);
 document.getElementById('rp-stars').textContent='★ '+num(info.stars);
 document.getElementById('rp-level').title=info.display+' · '+num(info.summary.xp)+' XP';
 const count=info.missions.filter(eligible).length;
 for(const badge of document.querySelectorAll('[data-ready]')){
  badge.hidden=!count;badge.textContent=count||'';
 }
 document.getElementById('rp-gift').setAttribute('aria-label','보상함 · '+count+'개');
 window.dispatchEvent(new Event('runway-profile'));
}
export async function load(keep=false){
 const token=++sequence,tab=page();
 if(!keep)dialog.close();
 const old=scrollY;
 clearArt(root);
 if(!tab){
  if(['home','avatar','read','play'].includes(document.body.dataset.view))await refresh();
  return;
 }
 node(root,'p','회원 기록을 불러오는 중…');
 try{
  await refresh();
  if(token!==sequence||!data)return;
  root.replaceChildren();
  const pages={rewards,social,account,history:historyPage};
  if(member.admin)pages.manage=manage;
  await (Object.hasOwn(pages,tab)?pages[tab]:rewards)(token);
  if(token===sequence)scrollTo(0,keep?old:0);
 }catch(e){
  if(token!==sequence)return;
  root.textContent=e.message;button(root,'다시 시도',()=>load());
 }
}
