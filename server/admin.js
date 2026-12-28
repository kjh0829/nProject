const $=id=>document.getElementById(id),main=document.querySelector('main'),nav=document.querySelector('nav');
let token='',data,page='현황',busy=false;
function el(tag,text,parent=main){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function table(title,rows){
 el('h2',title);
 if(!rows.length){el('p','아직 기록이 없습니다.');return;}
 const t=el('table','',el('div','')),tr=el('tr','',t);
 const keys=Object.keys(rows[0]);
 for(const key of keys)el('th',key,tr);
 for(const r of rows){
  const row=el('tr','',t);
  for(const key of keys)el('td',['at','starts','ends'].includes(key)?new Date(r[key]).toLocaleString():r[key]??'—',row);
 }
}
function chart(title,values,labels){
 const chart=el('section','');chart.className='plot';el('h2',title,chart);
 const bars=el('div','',chart);bars.className='bars';
 const max=Math.max(1,...values);
 const caption=el('output','',chart);
 values.forEach((n,i)=>{
  const text=labels[i]+' · '+n;
  const col=el('button','',bars);
  col.setAttribute('aria-label',text);col.title=text;col.style.setProperty('--height',100*n/max+'%');
  col.onfocus=col.onmouseenter=col.onclick=()=>{caption.textContent=text;};
 });
 const axis=el('div','',chart);
 axis.className='axis';
 for(const i of [...new Set([0,Math.floor(values.length/2),values.length-1])])el('small',labels[i],axis);
 const peak=values.indexOf(max);
 caption.textContent=peak<0?'아직 기록이 없습니다.':'최대 '+labels[peak]+' · '+max;
}
function render(){
 $('desk').hidden=false;$('login').hidden=true;
 $('mode').textContent=data.readOnly?'조회 전용':'변경 권한';
 $('manage').hidden=data.readOnly||page==='현황';
 main.replaceChildren();nav.replaceChildren();
 for(const label of ['현황','계정·재화','공지·신고','시스템']){
  const button=el('button',label,nav);button.setAttribute('aria-pressed',page===label);
  button.onclick=()=>{page=label;render();};
 }
 if(page==='현황'){
  el('h2','통계에 동의한 브라우저 · UTC 기준');
  const cards=el('section','');
  const {live,active,today,days,hours,countries}=data.stats;
  ['최근 2분','오늘','최근 7일','최근 30일'].forEach((s,i)=>el('b',[live,...active][i],el('article',s,cards)));
  el('p','최근 2분은 화면이 열린 브라우저의 접속 신호 기준입니다. 실제 인원과 다를 수 있어요.');
  const dates=Array.from({length:30},(_,i)=>today-29+i);
  const times=Array.from({length:24},(_,i)=>i);
  chart('일별 방문 브라우저 · 최근 30일',dates.map(day=>days.find(x=>x.day===day)?.n||0),dates.map(d=>new Date(d*86400000).toISOString().slice(5,10)));
  chart('시간대별 접속 · 30일간 일별 기기 수 합계',times.map(h=>hours.find(x=>x.hour===h)?.n||0),times.map(h=>h+'시 UTC'));
  const names=new Intl.DisplayNames(['ko'],{type:'region'});
  table('국가별 브라우저 · 최근 30일 마지막 선택',countries.map(c=>({국가:c.region?names.of(c.region):'미선택',기기:c.n})));
  table('이전 방문자 중 오늘 다시 방문',data.stats.cohort.map(({sample,returned},i)=>({방문일:[1,7,30][i]+'일 전',표본:sample,재방문:returned||0,비율:sample?Math.round(100*returned/sample)+'%':'—'})));
  table('기기 포인트로 의상 구매 · 최근 30일',[{활동기기:active[2],구매기기:data.stats.buyers,구매비율:active[2]?Math.round(100*data.stats.buyers/active[2])+'%':'—'}]);
  const stages=new Map();
  const labels={questStart:'퀘스트 첫수',questWin:'퀘스트 완료',play:'모드 완주',buy:'의상 구매',wear:'착용',earned:'적립 P',spent:'사용 P',seconds:'조작 시간(초)',firstBuySeconds:'동의 후 첫 구매(초)',error:'실행 오류'};
  const others=[];
  for(const {kind,label,total,sample,stage} of data.stats.counts){
   if(stage){
    const entry=stages.get(stage)||{won:0,lost:0,leave:0,start:0,retry:0};
    entry[kind]=total;stages.set(stage,entry);
   }else others.push({구분:labels[kind]||kind,항목:label,합계:total,참여기기:sample,기기당평균:(total/sample).toFixed(1)});
  }
  const stalled=[...stages].filter(([,s])=>s.leave+s.lost).sort(([,a],[,b])=>b.leave+b.lost-a.leave-a.lost).slice(0,5);
  if(stalled.length)chart('실패 + 중간이탈 건수 상위 판',stalled.map(([,s])=>s.leave+s.lost),stalled.map(([id])=>'스테이지 '+id));
  table('스테이지 · 최근 30일',[...stages].sort((a,b)=>a[0]-b[0]).map(([id,{start,retry,won,lost,leave}])=>({
   단계:id,첫수:start,재도전:retry,성공:won,실패:lost,중간이탈:leave,완주중성공률:won+lost?Math.round(100*won/(won+lost))+'%':'—'
  })));
  table('이용 기록 · 최근 30일',others);
  table('서버 재화 흐름',data.stats.economy);table('테스트 주문',data.orders);
 }else if(page==='계정·재화'){
  table('계정 · 최근 50개',data.players);table('거래 · 최근 25개',data.ledger);
 }else if(page==='공지·신고'){
  table('보상 우편 · 최근 30개',(data.mail||[]).map(m=>({수신자:m.owner,내용:m.ko,별:m.stars,발송:new Date(m.sent).toLocaleString(),수령:m.claimed?'완료':'대기'})));
  table('예약 및 공지',data.notices);table('처리 대기',data.reports);
 }else{
  table('디스크·메모리 잔여 MB와 1분 부하', [data.system]);table('백업 파일',data.backups);table('관리자 작업 기록',data.audit);
 }
}
const editor=$('edit');
function fields(){
 const action=editor.elements.action.value;
 const extra={adjust:['amount'],grant:['sku'],notice:['amount','ko','en','starts','ends'],mail:['amount','ko','en']};
 const visible=new Set(['action','reason',...(action==='notice'?[]:['target']),...(extra[action]||[])]);
 for(const input of editor.querySelectorAll('input')){
  input.closest('label').hidden=input.disabled=!visible.has(input.name);
  input.required=!input.disabled;
 }
 $('guide').textContent=action==='mail'?'계정 번호 전체와 한영 내용을 입력하세요. 수신자가 받으면 서버 별 1~10개를 한 번 지급합니다.':
  action==='notice'?'현지 시각으로 최대 90일간 게시합니다. 기간 중 랭킹용 오늘의 퍼즐을 완료하면 서버 별 0~10개를 이벤트당 한 번 지급합니다.':
  '적용 전 대상과 사유를 확인하세요. 작업은 운영 기록에 남습니다.';
 const amount=editor.elements.amount;
 amount.min=action==='mail'?1:action==='notice'?0:-10000;
 amount.max=action==='adjust'?10000:10;
}
editor.elements.action.onchange=fields;fields();
setInterval(()=>{
 if(token&&data&&page==='현황'&&!document.hidden&&!busy&&!document.activeElement?.closest('.plot'))void load();
},60000);
async function load(options={}){
 if(busy)return;
 busy=true;$('status').textContent='조회 중…';
 try{
  const res=await fetch('/ops',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({...options,search:$('search').elements[0].value})});
  if(!res.ok)throw Error(res.status===403?'접속 키 또는 권한을 확인하세요.':'입력값과 처리 내역을 확인하세요.');
  data=await res.json();render();$('status').textContent=options.action?'작업을 기록했습니다.':'';
  if(options.action){editor.reset();fields();}
 }catch(e){$('status').textContent=e.message;}finally{busy=false;}
}
$('login').onsubmit=e=>{e.preventDefault();token=$('key').value;$('key').value='';load();};
$('search').onsubmit=e=>{e.preventDefault();load();};
$('edit').onsubmit=e=>{
 e.preventDefault();
 const o=Object.fromEntries(new FormData(e.target));
 o.amount=Number(o.amount);
 for(const k of ['starts','ends'])o[k]=Date.parse(o[k]);
 if(confirm([editor.elements.action.selectedOptions[0].text,o.target,o.ko,o.en,o.sku,o.amount,o.reason,'적용할까요?'].filter(x=>x||x===0).join(' · ')))load({...o,ref:crypto.randomUUID()});
};
