import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {memberAssets} from '../server/member-assets.mjs';
import {emptyAvatar} from '../docs/avatar-core.mjs';

const {files,guest,game}=memberAssets('https://example.invalid');
const first={value:{...emptyAvatar(),earned:197,welcomeLook:true},owner:'first-private-id',nick:'</script><script>alert(1)'};
const html=game(first),next=game({value:emptyAvatar(),owner:'second-private-id'});
assert(!html.includes(first.nick));
assert(html.includes('data-avatar-balance>297 P'));
assert(!html.includes('id="welcome-look" hidden'));
assert(next.includes('id="welcome-look" hidden'));
assert(!next.includes(first.owner)&&!guest.includes(first.owner));
assert.equal((html.match(/rel="stylesheet"/g)||[]).length,1);
const style=files.get(html.match(/rel="stylesheet" href="([^"]+)"/)[1]).toString();
assert(!style.includes('@import'));
assert(style.includes('.look-stamp')&&style.includes('#rp-dock')&&style.includes('#fitting-sheet'));
const boot=files.get(html.match(/src="(\/member-init\.js[^"]+)"/)[1]).toString();
const imports=JSON.parse(boot.match(/window\.runway\.imports=(.*);/)[1]);
assert.equal(imports['/avatar-runtime.mjs?canvas=studio-wrap-v20'],imports['/avatar-runtime.mjs']);
assert(files.get(imports['/avatar-store.mjs']).toString().includes('/api/wallet'));
for(const link of Object.values(imports))assert(files.has(link),link);
for(const [url,data] of files){
 assert(!/\.html|^\/api\/|\.sqlite/.test(url),url);
 assert(!data.includes(first.owner)&&!data.includes('second-private-id'));
 assert.equal(url.split('?rp=')[1],createHash('sha256').update(data).digest('hex').slice(0,20));
}
console.log('PASS isolated member HTML, content hashes, canonical wallet, ordered styles and touch sheets');
