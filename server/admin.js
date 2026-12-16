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
  ['오늘','최근 7일','최근 30일'].forEach((s,i)=>el('b',data.stats.active[i],el('article',s,cards)));
  table('이전 방문자 중 오늘 다시 방문',data.stats.cohort.map(({sample,returned},i)=>({방문일:[1,7,30][i]+'일 전',표본:sample,재방문:returned||0,비율:sample?Math.round(100*returned/sample)+'%':'—'})));
  const stages=new Map();
  const labels={play:'모드 완주',buy:'의상 구매',wear:'착용',earned:'적립 P',spent:'사용 P',seconds:'조작 시간(초)',firstBuySeconds:'동의 후 첫 구매(초)',error:'실행 오류'};
  const others=[];
  for(const {kind,label,total,sample} of data.stats.counts){
   if(['won','lost','leave'].includes(kind)){
    const entry=stages.get(label)||{won:0,lost:0,leave:0};
    entry[kind]=total;stages.set(label,entry);
   }else others.push({구분:labels[kind]||kind,항목:label,합계:total,참여기기:sample,기기당평균:(total/sample).toFixed(1)});
  }
  table('스테이지 · 최근 30일',[...stages].sort((a,b)=>a[0]-b[0]).map(([id,{won,lost,leave}])=>({
   단계:id,성공:won,실패:lost,중간이탈:leave,완주중성공률:won+lost?Math.round(100*won/(won+lost))+'%':'—'
  })));
  table('이용 기록 · 최근 30일',others);
  table('서버 재화 흐름',data.stats.economy);table('테스트 주문',data.orders);
 }else if(page==='계정·재화'){
  table('계정 · 최근 50개',data.players);table('거래 · 최근 25개',data.ledger);
 }else if(page==='공지·신고'){
  table('예약 및 공지',data.notices);table('처리 대기',data.reports);
 }else{
  table('디스크·메모리 잔여 MB와 1분 부하', [data.system]);table('백업 파일',data.backups);table('관리자 작업 기록',data.audit);
 }
}
async function load(options={}){
 if(busy)return;
 busy=true;$('status').textContent='조회 중…';
 try{
  const res=await fetch('/ops',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({...options,search:$('search').elements[0].value})});
  if(!res.ok)throw Error(res.status===403?'접속 키 또는 권한을 확인하세요.':'입력값과 처리 내역을 확인하세요.');
  data=await res.json();render();$('status').textContent=options.action?'작업을 기록했습니다.':'';
  if(options.action)$('edit').reset();
 }catch(e){$('status').textContent=e.message;}finally{busy=false;}
}
$('login').onsubmit=e=>{e.preventDefault();token=$('key').value;$('key').value='';load();};
$('search').onsubmit=e=>{e.preventDefault();load();};
$('edit').onsubmit=e=>{
 e.preventDefault();
 const o=Object.fromEntries(new FormData(e.target));
 o.amount=Number(o.amount);
 for(const k of ['starts','ends'])o[k]=Date.parse(o[k]);
 if(confirm([o.action,o.target,o.amount,o.reason,'적용할까요?'].join(' · ')))load({...o,ref:crypto.randomUUID()});
};
