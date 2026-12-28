import {avatarBalance} from './avatar-core.mjs';
import {itemById} from './avatar-data.mjs';
import {decodeStyle,grade} from './style-code.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const $=s=>document.querySelector(s),root=$('article'),dialog=$('dialog'),form=$('form');
const time=at=>new Date(at).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'});
const num=n=>n.toLocaleString('ko-KR');
const labels={register:'가입',claimAvatarGame:'퍼즐 보상',claimVisit:'출석',claimWeek:'주간 목표',openThemeBox:'테마 상자',boutique:'클럽 상점',purchaseAvatar:'구매',purchaseAndWearAvatar:'코디 적용',mission:'미션',points:'포인트 조정',give:'의상 지급',take:'의상 회수',bar:'이용 제한',allow:'제한 해제',mail:'우편',offer:'특가 설정',endoffer:'특가 해제',event:'이벤트 등록',end:'이벤트 마감',resolve:'신고 처리',tester:'시험 계정 생성',allitems:'시험 의상',attendance:'출석 시험',unlock:'시험 스테이지',reset:'시험 초기화',saveFirstLook:'첫 코디',claimWardrobeRewards:'의상 보상',saveFair:'이벤트',initial:'기존 보유'};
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
let member,data,timer,sequence=0;
const shopState={category:'hot',query:'',limit:8};
const page=()=>location.hash.slice(1)||'growth';
const playerName=id=>id===member.owner?'나':id?.slice(0,6);
function notice(msg){
 clearTimeout(timer);$('#notice').textContent=msg;$('#notice').hidden=false;
 timer=setTimeout(()=>$('#notice').hidden=true,3500);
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
 if(!dialog.open)dialog.showModal();
}
$('#cancel').onclick=()=>dialog.close();
dialog.oncancel=e=>{if($('#cancel').disabled)e.preventDefault();};
const confirmAction=(title,note,fn)=>open(title,[[null,note]],fn);
function growth(){
 const s=data.summary,hero=box(root,'hero');art(hero,member.value);
 const info=box(hero,'info');
 node(info,'small',s.title||'런웨이 클럽');node(info,'h1',data.display);
 node(info,'b','Lv. '+s.level+'  ·  '+num(s.xp)+' XP');bar(info,s.current,s.needed);
 node(info,'small',s.needed?'다음 레벨까지 '+(s.needed-s.current)+' XP':'최고 레벨');
 const missions=section('미션과 보상');
 node(missions,'p','첫 클리어와 새 판 기록을 집계해요. 일일 미션은 한국 자정, 주간 미션은 월요일 오전 9시에 갱신됩니다.');
 for(const q of data.missions.filter(q=>!q.ref.startsWith('set:')))mission(missions,q);
 const earned=section('업적  '+s.earned.length+' / '+s.awards.length,true);
 node(earned,'p','업적마다 50 XP가 쌓여요. 달성한 칭호를 골라 보세요.');
 for(const a of s.awards){
  const r=row(earned,(a.earned?'✓ ':'')+a.name,a.condition+' · 현재 '+num(a.value));
  if(a.earned&&a.title)button(r,data.title===a.id?'칭호 해제':a.title,()=>act('title',{title:data.title===a.id?null:a.id}));
 }
 const mail=section('선물함',true);
 api('mail').then(({letters})=>{
  if(!letters.length)node(mail,'p','새 편지가 없어요.');
  for(const l of letters)button(row(mail,l.ko,time(l.sent)),l.claimed?'받음':'★ '+l.stars+' 받기',l.claimed?null:()=>act('claim',{id:l.id},'별을 받았어요','mail'),true);
 }).catch(e=>node(mail,'p',e.message));
 const history=section('내 포인트와 의상 기록',true);
 for(const h of data.history)transaction(history,h);
}
function transaction(parent,h,who=''){
 const r=row(parent,who+(labels[h.action]||h.action),time(h.at)+' · '+(itemById(h.detail)?.name||h.detail));
 node(r,'b',(h.delta>0?'+':'')+h.delta+' P → '+h.balance+' P');
}
function mission(parent,q){
 const r=row(parent,q.name,Math.min(q.n,q.goal)+' / '+q.goal);
 bar(r.firstChild,q.n,q.goal);
 button(r,q.claimed?'받음':'+'+q.amount+' P',q.claimed||q.n<q.goal?null:()=>act('claim',{ref:q.ref},q.amount+' P 지급 완료'),true);
}
function store(){
 const s=section('이번 주 · '+data.theme);
 node(s,'p','테마 상품은 클럽에서 20% 할인해요. 별도 특가가 있으면 표시된 가격이 적용됩니다.');
 const filters=box(s,'actions');
 const query=input(filters,'의상 검색');
 const category=select(filters,[['hot','이번 주 특가'],['all','전체'],['new','미보유'],['owned','보유'],['hair','헤어'],['hat','모자'],['top','상의'],['bottom','하의'],['shoes','신발'],['accessory','장식']],'분류');
 const grid=box(s,'grid'),more=button(s,'더 보기',()=>{limit+=8;draw();});
 let limit=shopState.limit;
 category.value=shopState.category;query.value=shopState.query;
 function draw(){
  Object.assign(shopState,{category:category.value,query:query.value,limit});
  clearArt(grid);
  const list=data.shop.filter(i=>i.name.includes(query.value.trim())&&(category.value==='hot'?i.featured||i.until:category.value==='all'||(category.value==='new'?!i.owned:category.value==='owned'?i.owned:i.slot===category.value)));
  for(const i of list.slice(0,limit)){
   const card=box(grid,'tile');
   art(card,member.value,{mini:false,thumbnail:true,framing:'slot',focusSlot:i.slot,outfit:{...member.value.equipped,[i.slot]:i.id}});
   node(card,'b',i.name);
   node(card,'small',['기본','레어','스페셜'][grade(itemById(i.id))]+(i.until?' · '+new Date(i.until).toLocaleDateString('ko-KR')+' 종료':''));
   if(i.price<i.original)node(card,'s',i.original+' P');
   if(i.owned)link(card,'입어보기','/#avatar?item='+encodeURIComponent(i.id));
   else button(card,i.price+' P 구매',()=>confirmAction(i.name,avatarBalance(member.value)+' P 중 '+i.price+' P를 사용합니다.',()=>act('buy',{sku:i.id,price:i.price},'옷장에 추가했어요')),true);
  }
  if(!list.length)node(grid,'p','해당하는 의상이 없어요.');
  more.hidden=list.length<=limit;
 }
 query.oninput=()=>{category.value='all';limit=8;draw();};
 category.onchange=()=>{limit=8;draw();};draw();
 const sets=section('테마별 수집 보상');for(const q of data.missions.filter(q=>q.ref.startsWith('set:')))mission(sets,q);
 const closet=section('내 옷장 · '+data.wardrobe.length+'개',true);
 for(const c of data.summary.collection){const r=row(closet,c.name,c.count+' / '+c.total);bar(r.firstChild,c.count,c.total);}
 for(const i of data.wardrobe)row(closet,itemById(i.sku)?.name||i.sku,(labels[i.source]||i.source)+' · '+time(i.acquired));
}
async function social(){
 if(member.testing){
  node(section('시험 계정'),'p','시험 계정은 친구, 투표, 대회 및 순위에 참가할 수 없어요.');
  return;
 }
 const [friends,show,season]=await Promise.all([api('community'),api('show'),api('season')]);
 if(page()!=='social')return;
 const panel=section('내 대표 코디');
 const line=box(panel,'line');
 art(line,member.value);const info=box(line);
 node(info,'h3',data.display);node(info,'small',data.style?'공개 중':'나만 보기');
 button(info,data.style?'현재 코디로 갱신':'코디 공개',()=>confirmAction('코디 공개','클럽 회원에게 닉네임과 착용 의상이 표시됩니다.',()=>act('publish',{style:data.currentStyle},'공개했어요','publish')),true);
 if(data.style)button(info,'비공개',()=>confirmAction('공개 중지','출품한 코디와 득표가 삭제됩니다.',()=>act('publish',{style:null},'공개를 중지했어요','publish')));
 const comp=section('주간 런웨이 · '+show.theme);
 node(comp,'p',time(show.ends)+' 마감 · 주제에 맞는 코디에 한 표를 주세요. 투표는 변경할 수 있어요.');
 const entered=show.rows.some(r=>r.owner===member.owner);
 if(entered)button(comp,'출품 취소',()=>confirmAction('출품 취소','이번 주 득표도 삭제됩니다.',()=>act('withdraw',{week:show.week})));
 else if(data.style&&data.style===data.currentStyle)button(comp,'대표 코디 출품',()=>act('entry',{week:show.week},'주간 대회에 출품했어요'),true);
 else node(comp,'small','현재 코디를 공개한 다음 출품해 주세요.');
 if(!show.rows.length)node(comp,'p','아직 출품된 코디가 없어요.');
 const gallery=box(comp,'grid');
 for(const [i,r] of show.rows.entries()){
  const c=box(gallery,'tile');art(c,decodeStyle(r.style));node(c,'b',(i+1)+'위 · '+r.nick);
  node(c,'small','♥ '+r.votes);
  if(r.owner!==member.owner)button(c,r.voted?'투표 취소':'투표',()=>act(r.voted?'unvote':'vote',{target:r.owner,week:show.week}));
 }
 const f=section('친구와 코디');
 if(!friends.list.length)node(f,'p','다른 회원이 코디를 공개하면 여기에 표시됩니다.');
 const filter=select(f,[['all','전체 공개 코디'],['friends','내 친구'],['received','받은 신청'],['sent','보낸 신청']]);
 const cards=box(f,'grid');
 function draw(){
  clearArt(cards);
  for(const r of friends.list.filter(x=>filter.value==='all'||(filter.value==='friends'?x.sent&&x.received:filter.value==='sent'?x.sent&&!x.received:x.received&&!x.sent))){
   const c=box(cards,'tile');art(c,decodeStyle(r.style));node(c,'b',r.nick);
   const connect=(kind,on)=>act('connect',{kind,other:r.id,on},'반영했어요','connect');
   button(c,(r.voted?'♥ ':'♡ ')+r.votes,()=>connect('vote',!r.voted));
   button(c,r.sent?(r.received?'친구 해제':'신청 취소'):r.received?'친구 수락':'친구 신청',()=>connect('friend',!r.sent),!r.sent);
   button(c,'차단',()=>confirmAction('회원 차단','서로의 코디와 투표가 숨겨집니다.',()=>connect('block',true)));
   button(c,'신고',()=>open('신고 사유',[['category','사유',[['style','코디'],['conduct','행동'],['other','기타']]]],v=>act('report',{...v,other:r.id},'접수했어요','report')));
  }
 }
 filter.onchange=draw;draw();
 for(const {other} of friends.blocked)button(f,'차단 해제 · '+playerName(other),()=>act('connect',{kind:'block',other,on:false},'해제했어요','connect'));
 const ranks=section('퍼즐 순위');
 const rankKey='rp:'+member.owner+':'+(member.testEpoch?'trial-'+member.testEpoch+':':'')+'star-rank',joined=localStorage.getItem(rankKey)===member.owner;
 node(ranks,'p','참여하면 이벤트의 오늘의 퍼즐 점수와 닉네임을 공개합니다. 주간 순위는 일일 최고점 합계입니다.');
 button(ranks,joined?'이 기기의 점수 제출 중지':'이 기기에서 순위 참가',()=>{
  if(joined)localStorage.removeItem(rankKey);else localStorage.setItem(rankKey,member.owner);
  return load(true);
 });
 for(const [label,rows] of [['오늘',friends.board],['이번 주',friends.week.rows],['시즌',season.score]]){
  node(ranks,'h3',label);
  if(!rows.length)node(ranks,'small','아직 점수가 없어요.');
  for(const r of rows)row(ranks,(r.placement||r.rank)+'위 · '+r.nick,num(r.points)+'점');
 }
 const seasonCard=section('시즌 코디 대회',true);
 node(seasonCard,'p',time(season.ends)+' 마감 · 점수와 코디별 상위 3명은 별 5·3·1개를 받아요.');
 const participate=(action,other)=>act(action,{season:season.season,other},'반영했어요','season');
 if(!season.joined)button(seasonCard,'시즌 참가',()=>participate('join'));
 else{
  if(!season.entered&&data.style)button(seasonCard,'시즌 고정 코디 출품',()=>participate('enter'));
  button(seasonCard,'참가 취소',()=>confirmAction('시즌 취소','현재 출품과 득표도 삭제돼요.',()=>participate('withdraw')));
 }
 const looks=box(seasonCard,'grid');
 for(const r of season.style){
  const c=box(looks,'tile');art(c,decodeStyle(r.style));node(c,'b',r.rank+'위 · '+r.nick+' ♥ '+r.points);
  if(r.owner!==member.owner)button(c,r.voted?'취소':'투표',()=>participate(r.voted?'undo':'vote',r.owner));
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
 for(const l of data.logins){
  const r=row(log,l.device+(l.current?' · 현재 기기':''),time(l.at)+(l.expires?' · 활성':' · 종료'));
  if(l.expires&&!l.current)button(r,'종료',()=>act('revoke',{target:l.id}));
 }
 button(log,'다른 기기 모두 로그아웃',()=>act('others'));
 const signout=async action=>{
  await api('club',typeof action==='object'?action:{action});
  localStorage.removeItem('rp-active');location.replace('/');
 };
 button(log,'전체 로그아웃',()=>confirmAction('전체 로그아웃','현재 기기도 로그아웃됩니다.',()=>signout('logoutall')));
 if(!member.admin)button(log,'회원 탈퇴 예약',()=>open('회원 탈퇴',[password,[null,'공개 코디와 출품은 즉시 삭제됩니다. 7일 안에 다시 로그인하면 탈퇴가 취소됩니다. 기기 백업과 기존 DB 백업에는 기록이 남을 수 있습니다.']],v=>signout({...v,action:'leave'})));
}
async function manage(){
 if(!member.admin)return;
 const d=await api('manage');
 if(page()!=='manage')return;
 const people=new Map(d.members.map(m=>[m.owner,m]));
 const who=id=>people.get(id)?.name||id;
 const dash=section('운영 대시보드');
 const stats=box(dash,'grid');
 for(const [label,value] of [['가입 회원',d.members.length],['활성 세션',d.members.reduce((n,m)=>n+m.sessions,0)],['미처리 신고',d.reports.length],['잔액 불일치',d.failures.length]]){
  const t=box(stats,'tile');node(t,'small',label);node(t,'h2',String(value));
 }
 link(dash,'DB 백업과 거래 내역','/admin');
 const team=section('회원 관리');
 const query=input(team,'아이디 또는 닉네임 검색'),list=box(team);
 const items=d.items.map(i=>[i.id,i.name+' · '+i.id]);
 const reason=['reason','작업 사유 · 필수','text'];
 function command(parent,label,action,fields=[],target,extra={}){
  button(parent,label,()=>open(label,[[null,target?'대상 · '+who(target):'운영자 작업 기록에 저장됩니다.'],...fields,reason],async values=>{
   if(action==='offer')values.enabled=values.enabled==='yes';
   const result=await api('club',{action,target,rev:people.get(target)?.rev,request:crypto.randomUUID(),...extra,...values});
   await load(true);notice('처리했어요');return result;
  },'실행'));
 }
 function draw(){
  list.replaceChildren();
  for(const m of d.members.filter(m=>(m.name+' '+(m.nick||'')).toLowerCase().includes(query.value.trim().toLowerCase()))){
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
 query.oninput=draw;draw();
 command(team,'시험 계정 생성','tester',[[null,'임시 비밀번호를 한 번 표시합니다. 대회와 순위에는 참가할 수 없습니다.']]);
 const offers=section('클럽 상점 · 이벤트',true);
 command(offers,'가격·판매 설정','offer',[['sku','상품',items],['amount','특가 P · 정가 이하','number'],['days','기간 · 1~90일','number',7],['enabled','클럽 판매',[['yes','판매'],['no','중지']]]]);
 for(const o of d.offers)command(row(offers,itemById(o.sku)?.name,o.enabled?o.price+' P':'판매 중지'),'설정 해제','endoffer',[],null,{sku:o.sku});
 command(offers,'기간 한정 미션','event',[['message','미션명 · 등록 이후 퍼즐 1판 완주','text'],['amount','보상 · 1~1000 P','number',30],['days','기간 · 1~90일','number',7]]);
 for(const f of d.events.filter(e=>e.ends>Date.now()))command(row(offers,f.label,f.points+' P · '+time(f.ends)),'마감','end',[],f.id);
 command(offers,'전체 회원 선물','mail',mailFields,'all');
 const reports=section('신고 처리 · '+d.reports.length,true);
 for(const r of d.reports)command(row(reports,who(r.other),r.category+' · '+time(r.at)),'처리 완료','resolve',[],r.id);
 const stages=section('스테이지별 기록',true);
 node(stages,'p','일반 회원의 첫 클리어와 확인된 실패를 집계합니다. 반복 보상 요청은 제외합니다.');
 for(const r of d.stages)row(stages,'스테이지 '+r.level,r.attempts+'판 · 성공 '+Math.round(100*r.wins/r.attempts)+'% · 평균 '+r.score+'점');
 const logs=section('회원별 거래 검색',true);
 const filter=input(logs,'아이디 검색'),history=box(logs);
 function transactions(){
  history.replaceChildren();
  for(const h of d.transactions.filter(r=>who(r.owner).includes(filter.value)))transaction(history,h,who(h.owner)+' · ');
 }
 filter.oninput=transactions;transactions();
 const audit=section('운영자 작업 기록',true);
 for(const a of d.audit){
  let note=a.reason;
  try{
   const {reason,sku,amount,days,message}=JSON.parse(note);
   if(reason)note=[reason,sku,amount,days&&days+'일',message].filter(x=>x!=null).join(' · ');
  }catch{}
  row(audit,who(a.actor)+' · '+(labels[a.action]||a.action)+' · '+who(a.target),time(a.at)+' · '+note);
 }
}
async function load(keep=false){
 const token=++sequence;
 const {member:m}=await api('profile');
 if(token!==sequence)return;
 if(!m){location.replace('/');return;}
 if(member&&member.owner!==m.owner){location.reload();return;}
 member=m;
 const info=await api('club');
 if(token!==sequence)return;
 data=info;
 const old=scrollY;
 clearArt(root);
 $('#funds').textContent=num(avatarBalance(member.value))+' P  ·  ★ '+data.stars;
 const tabs=[['growth','성장',growth],['shop','상점',store],['social','광장',social],['account','계정',account]];
 if(member.admin)tabs.push(['manage','운영',manage]);
 const nav=$('nav');nav.replaceChildren();
 for(const [key,title] of tabs){
  const a=node(nav,'a',title);a.href='#'+key;
  if(page()===key)a.setAttribute('aria-current','page');
 }
 const tab=tabs.find(([key])=>key===page())||tabs[0];
 await tab[2]();
 if(token===sequence)scrollTo(0,keep?old:0);
}
window.addEventListener('offline',()=>notice('연결이 끊겼어요. 연결되면 기록을 갱신합니다.'));
window.addEventListener('online',()=>{if(!dialog.open)load(true).catch(e=>notice(e.message));});
function start(){load().catch(e=>{root.textContent=e.message;button(root,'다시 시도',start);});}
window.addEventListener('hashchange',start);
window.addEventListener('pageshow',e=>{if(e.persisted)start();});
window.addEventListener('storage',e=>{if(e.key==='rp-active'&&e.newValue!==member?.owner)location.replace('/');});
start();
