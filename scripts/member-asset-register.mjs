// Inventory the deployable static tree. Does not scan accounts or backups.
// No licensing status is inferred from a file name, hash or creation tool.
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,relative,sep} from 'node:path';

const root=fileURLToPath(new URL('../docs/',import.meta.url));
const groups=new Map();
function group(path){
 if(['puzzle-fx.mjs','puzzle-music.mjs'].includes(path))return '합성 음향 코드';
 if(/\.(mp3|wav|opus|ogg|midi?|m4a|aac|flac)$/i.test(path))return '음원';
 if(/\.(woff2?|otf|ttf|ttc|eot)$/i.test(path))return '글꼴';
 if(!/\.(webp|png|svg|jpe?g|avif|gif|ico|webm|mp4|mov)$/i.test(path))return null;
 if(path.startsWith('assets/studio-wardrobe/'))return '캐릭터와 의상';
 if(path.startsWith('icons/'))return '아이콘과 상표';
 if(path.startsWith('assets/avatar-'))return '이전 캐릭터 원화';
 return '기타 이미지와 영상';
}
const list=readdirSync(root,{withFileTypes:true,recursive:true}).filter(file=>file.isFile())
 .map(file=>relative(root,join(file.parentPath,file.name)).split(sep).join('/')).sort();
const csv=process.argv.includes('--csv');
function row(values){
 console.log(values.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','));
}
if(csv)row(['종류','배포 경로','바이트','SHA-256','출처','허용 범위와 표시 의무','증빙 위치','권리 확인']);
for(const path of list){
 const kind=group(path);
 if(!kind)continue;
 const data=readFileSync(join(root,path));
 const counts=groups.get(kind)||{files:0,bytes:0};
 counts.files++;counts.bytes+=data.length;groups.set(kind,counts);
 if(csv)row([kind,'docs/'+path,data.length,createHash('sha256').update(data).digest('hex'),'','','','미확인']);
}
if(!csv)for(const [name,{files,bytes}] of groups)console.log(name,files,bytes);
