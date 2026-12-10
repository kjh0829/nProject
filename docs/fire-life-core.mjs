import {msg} from './locale.mjs';
export const LIFE_KEY='teum-fire-life-v1';
export const scenes=[
 {title:msg('첫 주, 식탁을 채우는 날'),prompt:msg('기본 식비 안에서 먹을까, 이번 주엔 조금 더 쓸까?'),options:[[msg('냉장고 재료로 집밥'),0,msg('남은 재료를 꺼내 한 그릇. 이번 주는 익숙한 맛으로 채웠다.')],[msg('친구를 초대한 저녁'),4,msg('장을 조금 더 보고 둘러앉았다. 근사한 외식 대신 오래 이야기했다.')],[msg('먹고 싶던 식당 방문'),9,msg('한 번쯤 가보고 싶던 곳에서 천천히 식사를 즐겼다.')]]},
 {title:msg('둘째 주, 평일 같은 토요일'),prompt:msg('출근 없는 하루를 어떻게 채울까요?'),options:[[msg('도서관과 동네 산책'),0,msg('책 한 권을 빌리고 동네를 걸었다. 오후가 길고 조용했다.')],[msg('전시와 카페'),3,msg('작은 전시를 보고 커피 한 잔. 새로 본 장면을 메모했다.')],[msg('근교로 하루 여행'),8,msg('가벼운 가방을 들고 떠났다. 돌아오는 길에 다음 행선지를 떠올렸다.')]]},
 {title:msg('셋째 주, 작은 고장이 생겼다'),prompt:msg('생활용품 하나가 고장 났어요. 이번 달 추가 지출입니다.'),options:[[msg('부품을 사서 직접 수리'),2,msg('설명서를 찾아 천천히 고쳤다. 손이 갔지만 하나를 더 배웠다.')],[msg('수리 맡기기'),6,msg('수리를 맡기고 내 시간을 썼다. 돌아온 물건을 다시 제자리에 두었다.')],[msg('새 제품으로 교체'),12,msg('이번에는 새 제품으로 바꿨다. 오래 쓸 수 있도록 관리법도 살폈다.')]]},
 {title:msg('넷째 주, 사람을 만나는 시간'),prompt:msg('한 달의 마지막 약속을 골라보세요.'),options:[[msg('공원에서 만나기'),0,msg('각자 챙겨 온 물을 마시며 걸었다. 밀린 이야기가 길어졌다.')],[msg('동네에서 저녁 약속'),4,msg('멀리 가지 않고 함께 밥을 먹었다. 다음 만남도 느슨하게 잡았다.')],[msg('공연 함께 보기'),10,msg('좋아하는 공연을 함께 봤다. 돌아오는 길에도 그 장면을 이야기했다.')]]},
 {title:msg('첫 주, 조금 다른 식탁'),prompt:msg('정해둔 기본 식비 외에 작은 변화를 더할까요?'),options:[[msg('있는 재료로 새 조합'),0,msg('같은 재료를 다르게 볶았다. 나만의 조합이 하나 늘었다.')],[msg('제철 과일 더하기'),3,msg('식탁 끝에 과일 한 접시를 놓았다. 오후 간식이 기다려졌다.')],[msg('새 요리 재료 도전'),7,msg('처음 사본 재료로 요리를 해봤다. 다음엔 간을 조금 줄여보기로 했다.')]]},
 {title:msg('둘째 주, 나를 위한 오후'),prompt:msg('빈 오후에 무엇을 해볼까요?'),options:[[msg('집에서 영화 한 편'),0,msg('이미 이용 중인 서비스로 영화를 골랐다. 조명을 낮추고 쉬었다.')],[msg('하루 공방 체험'),5,msg('손으로 만든 물건을 가져왔다. 조금 삐뚤어도 내 작품이었다.')],[msg('새 취미 도구 구매'),10,msg('취미 도구를 들였다. 짧게라도 매주 꺼내 쓰기로 했다.')]]},
 {title:msg('셋째 주, 비 오는 날의 이동'),prompt:msg('기본 교통비 외에 이번 달의 이동을 선택해요.'),options:[[msg('약속 시간을 조정'),0,msg('서로 시간을 바꿔 비가 잦아든 뒤 만났다. 일정에 여백이 있었다.')],[msg('택시 한 번 이용'),2,msg('이번에는 편하게 이동했다. 젖지 않고 약속 장소에 도착했다.')],[msg('차량 하루 대여'),8,msg('하루 동안 이동을 묶어 처리했다. 필요한 일을 한 번에 마쳤다.')]]},
 {title:msg('넷째 주, 마음을 전하는 방법'),prompt:msg('기념할 일이 생겼어요. 어떻게 축하할까요?'),options:[[msg('편지와 직접 만든 선물'),0,msg('집에 있는 재료로 마음을 담았다. 말로 못 했던 문장을 적었다.')],[msg('작은 선물 고르기'),4,msg('받는 사람을 떠올리며 골랐다. 물건보다 이야기를 오래 나눴다.')],[msg('식사 대접하기'),10,msg('한 끼를 대접하며 축하했다. 이번 달에 남기고 싶은 장면이었다.')]]}
];
export const allocationRules=[
 {key:'housing',label:msg('월세'),share:30,note:msg('월세 예산 · 보증금 별도')},
 {key:'food',label:msg('식비'),share:20,note:msg('집밥과 가끔 외식')},
 {key:'utilities',label:msg('관리비·공과금·통신 등'),share:10,note:msg('보험 등 생활 필수 비용 포함')},
 {key:'transport',label:msg('교통비'),share:5,note:msg('대중교통 중심의 예산')},
 {key:'leisure',label:msg('여가·모임'),share:10,note:msg('취미와 사람 만나는 시간')},
 {key:'reserve',label:msg('예비비'),share:10,note:msg('수리 등 예상 밖 지출에 대비')},
 {key:'flex',label:msg('여유 자금'),share:15,note:msg('추가 선택에 쓰거나 다음 달로 남길 몫')}
];
export function validExcluded(excluded){return Array.isArray(excluded)&&excluded.length<=allocationRules.length&&new Set(excluded).size===excluded.length&&excluded.every(key=>allocationRules.some(r=>r.key===key));}
function distribute(total,weights){const sum=weights.reduce((a,b)=>a+b,0);if(!sum)return weights.map(()=>0);const rows=weights.map((w,i)=>({i,units:Math.floor(total*w/sum),rem:total*w%sum}));let rest=total-rows.reduce((n,r)=>n+r.units,0);for(const r of [...rows].sort((a,b)=>b.rem-a.rem||a.i-b.i)){if(!rest)break;if(!weights[r.i])continue;r.units++;rest--;}return rows.map(r=>r.units);}
export function allocateBudget(budget,excluded=[]){
 if(!Number.isFinite(budget)||budget<1||budget>10000||Math.abs(budget*100-Math.round(budget*100))>1e-6)throw Error(msg('월 예산을 1~10,000만 원, 100원 단위로 입력해주세요.'));
 if(!validExcluded(excluded))throw Error(msg('ON/OFF 항목을 확인해주세요.'));
 const weights=allocationRules.map(r=>excluded.includes(r.key)?0:r.share),amounts=distribute(Math.round(budget*100),weights),shares=distribute(10000,weights);
 return allocationRules.map((r,i)=>({...r,enabled:weights[i]>0,share:shares[i]/100,amount:amounts[i]/100}));
}
export function referenceLife(plan){const budget=Number(plan.budget.toFixed(2)),excluded=plan.excluded??[],next={...plan,budget,allocation:'ratio-v1'};for(const row of allocateBudget(budget,excluded))if(row.key!=='flex')next[row.key]=row.amount;if(excluded.length)next.excluded=allocationRules.filter(r=>excluded.includes(r.key)).map(r=>r.key);else delete next.excluded;return next;}
export const defaultLife=()=>referenceLife({budget:200,round:0,choices:[]});
export function validLife(v){if(v?.excluded!==undefined&&!validExcluded(v.excluded))return false;if(v?.allocation!==undefined){if(v.allocation!=='ratio-v1')return false;try{for(const r of allocateBudget(v.budget,v.excluded??[]))if(r.key!=='flex'&&Math.abs(v[r.key]-r.amount)>1e-6)return false;}catch{return false;}}return !!v&&['budget','housing','food','utilities','transport','leisure','reserve'].every(k=>Number.isFinite(v[k])&&v[k]>= (k==='budget'?1:0)&&v[k]<=10000)&&Number.isInteger(v.round)&&v.round>=0&&v.round<=1000000&&Array.isArray(v.choices)&&v.choices.length<=4&&v.choices.every(n=>Number.isInteger(n)&&n>=0&&n<3);}
export function sceneAt(round,week){return scenes[(round%2)*4+week];}
export function summarizeLife(v){if(!validLife(v))throw Error(msg('예산과 비용을 확인해주세요.'));const base=v.housing+v.food+v.utilities+v.transport+v.leisure,extra=v.choices.reduce((n,c,i)=>n+sceneAt(v.round,i).options[c][1],0),spent=base+extra,cash=v.budget-spent,reserveTarget=Math.max(0,v.reserve-extra),reserveLeft=Math.min(reserveTarget,Math.max(0,cash));return {base,extra,spent,reserveLeft,reserveShort:reserveTarget-reserveLeft,free:cash-reserveLeft,cash,complete:v.choices.length===4};}
export function readLife(storage){try{storage=storage??globalThis.localStorage;const text=storage.getItem(LIFE_KEY);if(text===null)return {state:{version:1,current:defaultLife(),logs:[]},writable:true};const s=JSON.parse(text);if(s.version!==1||!validLife(s.current)||!Array.isArray(s.logs)||s.logs.length>12||!s.logs.every(l=>typeof l.id==='string'&&l.id.length<=80&&typeof l.createdAt==='string'&&Number.isFinite(Date.parse(l.createdAt))&&validLife(l.plan)&&l.plan.choices.length===4)||new Set(s.logs.map(l=>l.id)).size!==s.logs.length)throw Error();return {state:s,writable:true};}catch{return {state:{version:1,current:defaultLife(),logs:[]},writable:false};}}
export function writeLife(state,storage){try{storage=storage??globalThis.localStorage;if(!readLife(storage).writable)return false;const test={getItem:()=>JSON.stringify(state)};if(!readLife(test).writable)return false;storage.setItem(LIFE_KEY,JSON.stringify(state));return true;}catch{return false;}}
