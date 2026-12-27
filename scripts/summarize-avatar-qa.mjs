import {appendFileSync,existsSync,readdirSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {buildAvatarQaPlan,summarizeAvatarQa,avatarQaShards} from '../docs/avatar-qa.mjs';
const dir='test-results/avatar-qa';mkdirSync(dir,{recursive:true});const reports=[];
for(const name of readdirSync(dir))if(/^shard-\d+$/.test(name)&&existsSync(`${dir}/${name}/results.json`))reports.push(JSON.parse(readFileSync(`${dir}/${name}/results.json`,'utf8')));
const plan=buildAvatarQaPlan();
const summary=summarizeAvatarQa(plan,reports,process.env.GITHUB_SHA||null);
summary.jobs=avatarQaShards(plan).map(({index,start,end,passes})=>{
 const report=reports.find(r=>r.shard===index);
 const ms=Number.isFinite(report?.elapsedMs)?report.elapsedMs:null;
 return {index,planned:end-start,passes,checked:report?.checked??0,elapsedMs:ms,
  phase:report?.phase??'missing',current:report?.current??null};
});
writeFileSync(`${dir}/summary.json`,JSON.stringify(summary,null,2));
const heading=`의상 검사 ${summary.passed?'통과':'실패 또는 누락'} · ${summary.checked}/${summary.planned}건`;
const rows=summary.jobs.map(j=>[
 j.index,j.checked+'/'+j.planned,j.passes,j.elapsedMs==null?'—':(j.elapsedMs/1000).toFixed(1),
 j.phase,(j.current||'—')
]);
const titles=['묶음','검사/계획','예상 렌더 횟수¹','경과(초)','단계','작업 중이던 항목'];
const note='¹ 렌더러 하나를 기준으로 추산합니다. 경과 시간은 브라우저 실행부터 마지막 저장까지이며 설치와 대기 시간은 제외합니다.';
const table=[titles,...rows];
if(process.env.GITHUB_STEP_SUMMARY){
 const markdown=[titles,titles.map(()=>'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
 appendFileSync(process.env.GITHUB_STEP_SUMMARY,`## ${heading}\n\n${markdown}\n\n${note}\n`);
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
writeFileSync(`${dir}/summary.html`,`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>의상 검사 결과</title><style>body{font:15px/1.7 system-ui;margin:30px;max-width:1000px}table{border-collapse:collapse}td{padding:5px 10px;border-bottom:1px solid #ddd}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#705182}</style><h1>${summary.passed?'자동 검사 통과':'검사 실패 또는 누락'}</h1><p>${summary.checked} / ${summary.planned} 사례 · ${esc(summary.commit||'local')}</p><p>자동 검사 결과이며 미적 품질 승인이 아닙니다. 새 원화는 확대 검토실에서 직접 확인해야 합니다.</p><a href="https://kjh0829.github.io/nProject/avatar-review/">확대 검토실</a><table>${table.map(row=>'<tr>'+row.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')}</table><p>${note}</p><ul>${summary.failed.map(r=>`<li><a href="https://kjh0829.github.io/nProject/avatar-review/#case=${encodeURIComponent(r.id)}">${esc(r.id)}</a><pre>${esc(JSON.stringify(r.failures,null,2))}</pre></li>`).join('')}</ul><pre>${esc(JSON.stringify({errors:summary.errors,missing:summary.missing,duplicate:summary.duplicate,extra:summary.extra},null,2))}</pre></html>`);
console.log(`Wardrobe completeness: ${summary.checked}/${summary.planned}, ${summary.passed?'PASS':'FAIL'}`);if(!summary.passed)process.exitCode=1;
