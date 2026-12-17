import {msg} from './locale.mjs';
import {chapters,journeyLevels} from './campaign.mjs';
import {MAP_PAGE_SIZE} from './journey-catalog.mjs';

export function stageMapLink(id){
 const chapter=chapters[journeyLevels[id-1]?.chapter];
 if(!chapter)return '#journey';
 const page=1+Math.floor(chapter.levelIds.indexOf(id)/MAP_PAGE_SIZE);
 return '#journey?'+new URLSearchParams({region:chapter.id,page,level:id});
}

export function stageEntry(progress,id) {
 const state=progress.slots[id]?.state;
 const replay=state?.status==='won'||state?.status==='lost';
 const resume=state?.status==='playing'&&state.turns.length>0;
 return {
  href:'#challenge?journey='+id+(replay?'&retry=1':''),
  label:resume?msg('이어하기'):replay||progress.records[id]?msg('다시 도전'):msg('시작하기'),
  remaining:resume?state.moves:null
 };
}
