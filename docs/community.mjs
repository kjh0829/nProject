import {msg, formatLocale} from './locale.mjs';

'use strict';
const $=id=>document.getElementById(id);

const storage={get(k,f){try{const x=localStorage.getItem(k);return x===null?f:JSON.parse(x)}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};

// Local repository boundary: replace these read/save operations when a shared backend is added.
const communityKey='teum-community-v1';
const examplePosts = [
  {id:'example-1', example:true, author:msg('예시 · 느긋한 새싹'), category:msg('퍼즐 팁'),
   title:msg('다음 연쇄를 노릴 때는 어디부터 볼까요?'),
   body:msg('아래쪽 조각을 먼저 맞추면 위에서 새 조각이 내려와요. 어떤 조합이 이어질지 살펴보세요.'), created:'', comments:[]},
  {id:'example-2', example:true, author:msg('예시 · 한 정거장'), category:msg('코디 기록'),
   title:msg('크림 베레모에 어울리는 코디'),
   body:msg('옷장에서 체크 스커트와 크림 베레모를 함께 입어 보고, 마음에 들면 코디로 저장해 보세요.'), created:'', comments:[]}
];
function validComment(c){return c&&typeof c.id==='string'&&typeof c.author==='string'&&typeof c.body==='string'&&typeof c.created==='string'&&c.author.length<=20&&c.body.length<=500;}
function validPost(p){return p&&typeof p.id==='string'&&typeof p.author==='string'&&typeof p.category==='string'&&typeof p.title==='string'&&typeof p.body==='string'&&typeof p.created==='string'&&p.author.length<=30&&p.title.length<=80&&p.body.length<=3000&&Array.isArray(p.comments)&&p.comments.length<=20&&p.comments.every(validComment);}
function displayPost(post) {
  const sample = post.example && examplePosts.find(item => item.id === post.id);
  if (sample) return {...sample, comments:post.comments};
  return post;
}
let posts=examplePosts,activePost=null,communityInvalid=false;
try{const raw=localStorage.getItem(communityKey);if(raw!==null){const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.length>32||!parsed.every(validPost))throw new Error('Invalid data');posts=parsed;}}catch{communityInvalid=true;}
const uuid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
function persistPosts(next){if(communityInvalid){$('community-status').textContent=msg('기존 게시판 데이터를 읽지 못해 저장을 중단했어요. 브라우저 저장소 설정을 확인해주세요.');return false;}if(!storage.set(communityKey,next)){$('community-status').textContent=msg('저장 공간이 부족하거나 브라우저 저장이 차단되어 있어요. 입력 내용은 유지됩니다.');return false;}posts=next;return true;}
function postDate(value){const d=new Date(value);return Number.isNaN(d.getTime())?msg('예시 글'):d.toLocaleString(formatLocale,{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});}
function communityView(view){$('community-list-view').hidden=view!=='list';$('community-compose').hidden=view!=='compose';$('community-detail').hidden=view!=='detail';}
function renderPosts(){const query=$('post-search').value.trim().toLocaleLowerCase();const visible=posts.map(displayPost).filter(p=>(p.title+' '+p.body).toLocaleLowerCase().includes(query));$('post-count').textContent=msg("내 기기의 글 {0}개 · 체험 예시 {1}개", posts.filter(p=>!p.example).length, posts.filter(p=>p.example).length);$('post-list').replaceChildren();for(const p of visible){const row=document.createElement('button');row.type='button';row.className='post-row';const badge=document.createElement('span');badge.className='post-badge';badge.textContent=(p.example?msg('체험 예시 · '):msg('내 기기 · '))+msg(p.category);const title=document.createElement('strong');title.textContent=p.title;const meta=document.createElement('span');meta.className='post-meta';meta.textContent=msg("{0} · {1} · 댓글 {2}", p.author, postDate(p.created), p.comments.length);row.append(badge,title,meta);row.addEventListener('click',()=>openPost(p.id));$('post-list').append(row);}if(!visible.length){const e=document.createElement('p');e.className='empty-state';e.textContent=query?msg('검색 결과가 없어요. 다른 단어로 찾아보세요.'):msg('아직 글이 없어요. 첫 이야기를 남겨보세요.');$('post-list').append(e);}}
function openPost(id,focus=true){const saved=posts.find(p=>p.id===id);if(!saved)return;const p=displayPost(saved);activePost=id;communityView('detail');$('detail-title').textContent=p.title;$('detail-meta').textContent=`${p.example?msg('체험용 예시'):msg('내 기기에 저장한 글')} · ${msg(p.category)} · ${p.author} · ${postDate(p.created)}`;$('detail-body').textContent=p.body;$('delete-post').hidden=!!p.example;$('comment-heading').textContent=msg("댓글 {0}", p.comments.length);$('comment-list').replaceChildren();for(const c of p.comments){const row=document.createElement('div');row.className='comment-row';const meta=document.createElement('span');meta.className='post-meta';meta.textContent=c.author+' · '+postDate(c.created);const body=document.createElement('p');body.textContent=c.body;const remove=document.createElement('button');remove.type='button';remove.className='delete-small';remove.textContent=msg('내 댓글 삭제');remove.addEventListener('click',()=>{if(!confirm(msg('이 기기에 저장한 댓글을 삭제할까요?')))return;const next=posts.map(x=>x.id===id?{...x,comments:x.comments.filter(y=>y.id!==c.id)}:x);if(persistPosts(next)){openPost(id,false);$('community-status').textContent=msg('댓글을 삭제했어요.');}});row.append(meta,body,remove);$('comment-list').append(row);}if(!p.comments.length){const e=document.createElement('p');e.className='small';e.textContent=msg('첫 댓글로 응원을 남겨보세요. 댓글도 이 기기에만 저장됩니다.');$('comment-list').append(e);}if(focus)$('detail-title').focus();}
$('open-compose').addEventListener('click',()=>{communityView('compose');$('community-status').textContent='';$('compose-heading').focus();});
function backToPosts(){activePost=null;communityView('list');renderPosts();$('open-compose').focus();}
$('cancel-compose').addEventListener('click',backToPosts);$('back-posts').addEventListener('click',backToPosts);$('post-search').addEventListener('input',renderPosts);
$('post-form').addEventListener('submit',e=>{e.preventDefault();const author=$('post-author').value.trim(),title=$('post-title').value.trim(),body=$('post-body').value.trim();if(!author||!title||!body){$('community-status').textContent=msg('닉네임·제목·내용을 공백 없이 입력해주세요.');return;}if(posts.filter(p=>!p.example).length>=30){$('community-status').textContent=msg('글은 최대 30개까지 저장할 수 있어요. 기존 글을 삭제한 뒤 다시 시도해주세요.');return;}const p={id:uuid(),author,title,body,category:$('post-category').value,created:new Date().toISOString(),comments:[]};if(!validPost(p))return;if(persistPosts([p,...posts])){$('post-form').reset();$('comment-author').value=author;$('community-status').textContent=msg('이 기기에 저장했어요. 다른 사용자에게는 보이지 않습니다.');renderPosts();openPost(p.id);}});
$('comment-form').addEventListener('submit',e=>{e.preventDefault();const p=posts.find(p=>p.id===activePost);if(!p)return;const author=$('comment-author').value.trim(),body=$('comment-body').value.trim();if(!author||!body){$('community-status').textContent=msg('닉네임과 댓글 내용을 입력해주세요.');return;}if(p.comments.length>=20){$('community-status').textContent=msg('글당 댓글은 최대 20개까지 저장할 수 있어요.');return;}const c={id:uuid(),author,body,created:new Date().toISOString()};if(!validComment(c))return;const next=posts.map(x=>x.id===p.id?{...x,comments:[...x.comments,c]}:x);if(persistPosts(next)){$('comment-body').value='';openPost(p.id,false);$('community-status').textContent=msg('댓글을 이 기기에 저장했어요.');}});
$('delete-post').addEventListener('click',()=>{const p=posts.find(p=>p.id===activePost);if(!p||p.example||!confirm(msg('이 글과 댓글을 이 기기에서 삭제할까요?')))return;if(persistPosts(posts.filter(x=>x.id!==activePost))){backToPosts();$('community-status').textContent=msg('글과 댓글을 삭제했어요.');}});
renderPosts();if(communityInvalid)$('community-status').textContent=msg('저장된 게시판 데이터를 읽지 못했어요. 기존 데이터 보호를 위해 저장을 중단했습니다.');
