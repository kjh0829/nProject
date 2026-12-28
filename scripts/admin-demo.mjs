// Standalone synthetic dashboard. No database, API calls, tokens, or production records.
import {readFileSync} from 'node:fs';
const load=name=>readFileSync(new URL('../server/admin.'+name,import.meta.url),'utf8');
const counts=[];
for(const [stage,won,lost,leave] of [[1,72,4,5],[2,61,7,2],[3,55,6,6],[25,34,21,10],[27,30,17,6],[106,19,29,12],[156,9,14,3]]){
 for(const [kind,total] of Object.entries({won,lost,leave,start:won+leave,retry:lost}))counts.push({stage,kind,total});
}
counts.push({kind:'buy',label:'shoes-canvas',total:23,sample:23},{kind:'questWin',label:'1',total:84,sample:47});
const today=20500;
const fixture={readOnly:true,stats:{
 live:12,buyers:23,active:[63,185,426],today,counts,
 days:Array.from({length:30},(_,i)=>({day:today-29+i,n:Math.round(28+i+12*Math.sin(i*1.5))})).map((d,i)=>i===29?{...d,n:63}:d),
 hours:Array.from({length:24},(_,hour)=>({hour,n:Math.round(80+50*Math.cos((hour-12)/2)+hour*3)})),
 countries:[{region:'KR',n:227},{region:'US',n:86},{region:'JP',n:53},{region:'',n:60}],
 cohort:[{sample:57,returned:21},{sample:48,returned:10},{sample:25,returned:4}],
 economy:[{unit:'star',issued:115,used:80}]},orders:[],players:[{id:'demo',stars:3,items:1}],ledger:[],
 mail:[{owner:'demo',ko:'시즌 참여 선물 예시',stars:2,sent:today*86400000,claimed:null}],
 notices:[{ko:'출석 이벤트 예시',en:'Sample event',bonus:2}],reports:[],system:{freeMB:8460,availableMB:374,load1:0.42},backups:[],audit:[]};
const ui=load('js').split('const editor=')[0];
if(ui.includes('fetch(')||!ui.includes('function render()'))throw Error('Review demo boundaries');
const html=load('html').replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'">`)
 .replace('<header>','<div style="padding:10px;background:#ffe0aa;margin-bottom:15px;font-weight:bold;text-align:center">체험용 · 모든 숫자와 계정은 가상 예시입니다</div><header>')
 .replace(/<form id="login"[\s\S]*?<div id="desk"/,'<div id="login" hidden></div><div id="desk"')
 .replace(/<form id="search"[\s\S]*?<main>/,'<main>')
 .replace(/<section id="manage"[\s\S]*$/,`<section id="manage" hidden></section></div><script>${ui}\ndata=${JSON.stringify(fixture)};render();</script></body></html>`);
process.stdout.write(html);
