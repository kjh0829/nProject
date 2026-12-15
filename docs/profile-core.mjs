// Stable ids are shared across languages. Only preferences and new personal
// bests need a save. Lifetime rewards are derived from durable records.
import {language,formatLocale} from './locale.mjs';
import {avatarSlots} from './avatar-data.mjs';
import {catalog} from './wardrobe-core.mjs';

export const text=(ko,en)=>language==='en'?en:ko;
export const number=n=>n.toLocaleString(formatLocale);
export const maxLevel=50, awardXP=50;
const metrics={
 clears:text('스테이지 클리어','Stages cleared'),
 stars:text('모은 별','Stars earned'),
 triples:text('별 3개 클리어','Three-star clears'),
 quests:text('퀘스트 완료','Quests cleared'),
 games:text('자유 플레이 완료','Free play finishes'),
 best:text('자유 플레이 최고 점수','Free play high score'),
 owned:text('보유 의상','Items owned'),
 days:text('누적 출석','Days checked in'),
 chain:text('최대 연쇄','Longest chain')
};
export const sections=[
 text('여정','Journey'),text('별','Stars'),text('퀘스트','Quests'),
 text('코디','Style'),text('자유 플레이','Free play'),text('기록','Records')
];
const goals=[
 ['clears',1,'첫 발걸음','First steps','새싹 여행자','New Explorer'],
 ['clears',5,'골목 끝까지','Around the corner'],
 ['clears',15,'다음 동네로','Next stop','길잡이','Trail Guide'],
 ['clears',50,'지도 한 장 가득','Across the map'],
 ['clears',100,'백 번째 도착','A hundred stops','대모험가','Grand Adventurer'],
 ['stars',10,'주머니 속 별','Pocketful of stars'],
 ['triples',1,'완벽한 한 판','A perfect round','샛별','Rising Star'],
 ['stars',50,'작은 은하수','Little galaxy','별 수집가','Star Collector'],
 ['triples',20,'빛나는 스무 판','Twenty bright wins'],
 ['stars',300,'밤하늘을 수놓다','Paint the night'],
 ['quests',1,'첫 의뢰','First assignment'],
 ['quests',3,'세 가지 부탁','Three wishes','해결사','Problem Solver'],
 ['quests',10,'열 번째 약속','Ten promises'],
 ['quests',30,'믿고 맡겨요','In good hands','퀘스트 달인','Quest Master'],
 ['quests',100,'도움의 손길','A helping hand','시간의 수호자','Timekeeper'],
 ['owned',5,'옷장에 한 벌 더','One more piece'],
 ['owned',10,'오늘 뭐 입지?','What to wear?','스타일리스트','Stylist'],
 ['owned',25,'계절마다 새롭게','Every season'],
 ['owned',50,'나만의 런웨이','My runway','패션 아이콘','Fashion Icon'],
 ['owned',100,'작은 부티크','Little boutique'],
 ['games',1,'스무 수를 끝까지','All twenty moves'],
 ['best',2000,'가벼운 몸풀기','Warming up','점수 사냥꾼','Score Hunter'],
 ['games',10,'한 판만 더','Just one more'],
 ['best',6000,'점수판을 밝혀라','Light up the board','퍼즐 에이스','Puzzle Ace'],
 ['games',50,'자유로운 오후','Free afternoons'],
 ['days',1,'첫 도장','First stamp'],
 ['days',7,'일곱 빛깔 도장','Seven stamps','단골손님','Regular'],
 ['days',30,'한 달의 발자취','A month of visits'],
 ['chain',3,'꼬리를 물고','Chain reaction','연쇄술사','Chain Maker'],
 ['chain',7,'멈추지 않는 연쇄','Unstoppable','연쇄의 달인','Chain Maestro']
];
export const achievements=goals.map(([metric,target,ko,en,titleKo,titleEn],i)=>({
 id:metric+'-'+target,group:Math.floor(i/5),metric,target,name:text(ko,en),
 title:text(titleKo,titleEn),condition:metrics[metric]+' · '+number(target)
}));

export function levelFor(xp){
 let level=1,remaining=xp;
 while(level<maxLevel&&remaining>=90+10*level){
  remaining-=90+10*level;
  level++;
 }
 return level===maxLevel?{level,current:0,needed:0,percent:100}:
  {level,current:remaining,needed:90+10*level,percent:Math.floor(100*remaining/(90+10*level))};
}

export function summarize(profile,journey,score,wallet){
 const records=Object.values(journey.records);
 const items=new Set(wallet.owned);
 const receipts=Object.values(wallet.claims);
 const stats={
  clears:records.length,stars:records.reduce((sum,r)=>sum+r.stars,0),
  triples:records.filter(r=>r.stars===3).length,
  stageBest:records.reduce((max,r)=>Math.max(max,r.score),0),
  quests:receipts.reduce((sum,r)=>sum+(r.kind==='quest'?r.count:0),0),
  games:receipts.filter(r=>r.kind==='score').length,
  best:score.best,owned:items.size,days:wallet.routine?.total||0,
  chain:profile.chain,turnBest:profile.turnBest
 };
 const collection=avatarSlots.map(slot=>{
  const all=catalog.filter(item=>item.slot===slot.id);
  const count=all.filter(item=>items.has(item.id)).length;
  return {...slot,count,total:all.length,percent:Math.floor(count*100/all.length)};
 });
 const awards=achievements.map(a=>({...a,value:stats[a.metric],earned:stats[a.metric]>=a.target}));
 const earned=awards.filter(a=>a.earned);
 const title=earned.find(a=>a.id===profile.title)?.title;
 const xp=stats.clears*30+stats.stars*10+stats.quests*25+stats.games*20+stats.days*10+earned.length*awardXP;
 return {stats,collection,awards,earned,title,xp,...levelFor(xp)};
}
