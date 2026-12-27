import {appendFileSync,existsSync,readdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {dir,prepare} from './check-avatar-assets.mjs';
import {hash} from './avatar-qa-inputs.mjs';
import {evidence,validRender,batches} from './avatar-qa-plan.mjs';
import {summarizeAvatarQa} from '../docs/avatar-qa.mjs';

const suites=['atlas','studio'];
export function aggregate(run,reports,{registry,rendering}={}){
 const {manifest,work}=run;
 const errors=[],jobs=[],failed=[],duplicate=[],extra=[],missing=[],seen=new Set(),results=new Map();
 const stats={};
 if(registry&&registry!=='success')errors.push('Registry '+registry);
 if(rendering&&rendering!==(manifest.shards.length?'success':'skipped'))errors.push('Renderer workflow '+rendering);
 // Keep the original SVG + Canvas checks independently of the combined proof ledger.
 const atlas=summarizeAvatarQa(work.atlas,reports.filter(r=>r.suite==='atlas'),manifest.commit);
 if(!atlas.passed)errors.push('Atlas validation failed',...atlas.errors);
 for(const suite of suites){
  const {itemCount,total,reason,changed,removed,added,selected,reused,reusable}=manifest[suite];
  stats[suite]={itemCount,total,reason,changed,removed,added,planned:selected.length,rendered:0,reused,
   audited:manifest.force?reusable:0,failed:0,missing:0,savedPct:Math.round(1000*reused/total)/10};
 }
 for(const report of reports){
  const {job,shard,suite,complete,planHash,commit}=report;
  const range=manifest.shards[job];
  if(!Number.isInteger(job)||!range||seen.has(job)||range.index!==shard||range.suite!==suite||
    planHash!==manifest.planHash||commit!==manifest.commit||!Array.isArray(report.results)){
   errors.push('Invalid or duplicate job '+job);
   continue;
  }
  seen.add(job);
  const rows=report.results;
  if(complete!==true||report.phase!=='done'||report.totalPlanned!==work[suite].cases.length||
    report.checked!==rows.length||rows.length!==range.end-range.start||
    report.passed!==rows.filter(r=>validRender(suite,r)).length)errors.push('Incomplete or inconsistent job '+job);
  for(const [i,row] of rows.entries()){
   if(results.has(row.id))duplicate.push(row.id);
   if(row.id!==work[suite].cases[range.start+i]?.id||i>=range.end-range.start){extra.push(row.id);continue;}
   results.set(row.id,row);
   stats[suite].rendered++;
   if(!validRender(suite,row)){failed.push(row);stats[suite].failed++;}
  }
 }
 for(const {job,suite,start,end,passes} of manifest.shards){
  const r=reports.find(r=>r.job===job);
  if(!seen.has(job))errors.push('Missing job '+job);
  jobs.push({job,suite,planned:end-start,passes:passes??end-start,checked:r?.checked??0,
   elapsedMs:r?.elapsedMs??null,phase:r?.phase??'missing',current:r?.current??null});
 }
 for(const suite of suites)for(const c of work[suite].cases)if(!results.has(c.id)){
  missing.push(c.id);stats[suite].missing++;
 }
 let baseline;
 if(!errors.length&&!failed.length&&!duplicate.length&&!extra.length&&!missing.length){
  try{baseline=evidence(run,results);}catch(error){errors.push(error.message);}
 }
 const total=key=>suites.reduce((sum,s)=>sum+stats[s][key],0);
 const summary={commit:manifest.commit,source:manifest.source,planHash:manifest.planHash,passed:!!baseline,
  planned:total('total'),checked:total('rendered')+total('reused'),rendered:total('rendered'),
  reused:total('reused'),audited:total('audited'),batches:batches(jobs).include.length,
  stats,errors,missing,duplicate,extra,failed,jobs};
 return {summary,baseline};
}

function publish(summary){
 const {planned,checked,stats,passed,errors,jobs,failed}=summary;
 const heading=`의상 검사 ${passed?'통과':'실패 또는 누락'} · ${checked}/${planned}건`;
 const counts=[['검사','품목','전체','신규','렌더/계획','재사용','실패','누락','재검사 절감','전수 대조','적용 기준'],
 ...suites.map(s=>{
  const v=stats[s];
  return [s,v.itemCount,v.total,v.added,v.rendered+'/'+v.planned,v.reused,v.failed,v.missing,v.savedPct+'%',v.audited,v.reason];
 })];
 const timings=[['작업','검사','검사/계획','예상 렌더¹','초','단계','작업 중이던 항목'],
 ...jobs.map(j=>[j.job,j.suite,j.checked+'/'+j.planned,j.passes,j.elapsedMs==null?'—':(j.elapsedMs/1000).toFixed(1),j.phase,j.current||'—'])];
 const note='신규는 처음 보는 사례이며 렌더 계획에 포함됩니다. 절감률은 전체 대비 재사용 건수입니다. ¹ 원화는 렌더러 하나 기준이며 시간에는 설치와 대기가 빠집니다.';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const html=rows=>'<table>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</table>';
 const md=([first,...rows])=>[first,first.map(()=>'---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
 // Keep the Actions summary bounded. The downloaded report retains every job.
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  `## ${heading}\n\n${md(counts)}\n\n${summary.batches}개 묶음 · ${jobs.length}개 작업 · ${errors.length}개 오류\n\n${md(timings.slice(0,101))}\n\n${note} 전체 내역은 wardrobe-summary에서 확인하세요.\n`);
 const issues=failed.map(r=>{
  const id=esc(r.id);
  const label=id.startsWith('fit-')?`<a href="https://kjh0829.github.io/nProject/avatar-review/#case=${encodeURIComponent(r.id)}">${id}</a>`:id;
  return '<li>'+label+'<pre>'+esc(JSON.stringify(r.failures,null,2))+'</pre></li>';
 });
 writeFileSync(dir+'/summary.json',JSON.stringify(summary,null,2));
 writeFileSync(dir+'/summary.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>의상 검사 결과</title>
 <style>body{font:15px/1.7 system-ui;margin:30px;max-width:1120px}table{border-collapse:collapse;display:block;overflow:auto}td{padding:5px 10px;border-bottom:1px solid #ddd;white-space:nowrap}tr:first-child{font-weight:bold}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style>
 <h1>${heading}</h1><p>${esc(summary.commit)}</p>${html(counts)}<p>${note}</p>
 <p>새 원화의 미적 품질은 <a href="https://kjh0829.github.io/nProject/avatar-review/">확대 검토실</a>에서 직접 확인하세요.</p>
 <ul>${issues.join('')}</ul><pre>${esc(JSON.stringify({errors,missing:summary.missing,duplicate:summary.duplicate,extra:summary.extra},null,2))}</pre>${html(timings)}</html>`);
 console.log(heading,errors.slice(0,8));
 console.table(suites.map(s=>({suite:s,...stats[s],changed:stats[s].changed.length,removed:stats[s].removed.length})));
}

if(import.meta.main||process.argv[1]===new URL(import.meta.url).pathname){
 rmSync(dir+'/baseline.json',{force:true});
 const manifest=JSON.parse(readFileSync(dir+'/manifest.json'));
 const run=prepare(manifest.now);
 if(hash(manifest)!==hash(run.manifest))throw Error('Manifest differs from the independently reconstructed plan');
 const reports=[];
 for(const name of readdirSync(dir))if(/^shard-\d+$/.test(name)&&existsSync(dir+'/'+name+'/results.json')){
  const report=JSON.parse(readFileSync(dir+'/'+name+'/results.json'));
  if(name!=='shard-'+report.job)throw Error('Wrong report location: '+name);
  reports.push(report);
 }
 const {summary,baseline}=aggregate(run,reports,{registry:process.env.REGISTRY_RESULT,rendering:process.env.RENDER_RESULT});
 publish(summary);
 if(baseline)writeFileSync(dir+'/baseline.json',JSON.stringify(baseline));
 else process.exitCode=1;
}
