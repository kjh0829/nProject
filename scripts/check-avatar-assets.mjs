import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {batches,planRun,snapshot} from './avatar-qa-plan.mjs';

export const dir='test-results/avatar-qa';
export const revision=()=>process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
export function prepare(now){
 const path=process.env.AVATAR_QA_BASELINE;
 let base=null;
 if(path&&existsSync(path)){
  try{base=JSON.parse(readFileSync(path));}
  catch{console.warn('Unreadable baseline, requiring all renders');}
 }
 return planRun(snapshot(),{commit:revision(),source:process.env.AVATAR_QA_SOURCE,base,
  force:process.env.AVATAR_QA_FULL==='true',now});
}

if(import.meta.main || process.argv[1]===new URL(import.meta.url).pathname){
 const {manifest}=prepare();
 mkdirSync(dir,{recursive:true});
 const matrix=batches(manifest.shards);
 writeFileSync(dir+'/manifest.json',JSON.stringify(manifest));
 if(process.argv.includes('--matrix'))console.log(JSON.stringify(matrix));
 else for(const suite of ['atlas','studio']){
  const {itemCount,total,selected,reused,reason}=manifest[suite];
  console.log(`${suite}: ${itemCount} items, ${selected.length}/${total} renders, ${reused} reused (${reason})`);
 }
 const output=process.env.GITHUB_OUTPUT;
 if(output)writeFileSync(output,`matrix=${JSON.stringify(matrix)}\njobs=${manifest.shards.length}\n`,{flag:'a'});
}
