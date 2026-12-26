import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {materializeOfficialWorldNpcsV1} from '../tools/materialize_official_world_npcs_v1.mjs';

const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const media=[{definition:{id:'npc.user.a'}}];
const exported=Buffer.from(JSON.stringify({kind:'gensrpg.world-with-dependencies.v1',npcMedia:media}));
const npcs={sha256:hash(JSON.stringify(media)),ids:['npc.user.a']};
function fixture(manifest){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'world-npcs-'));
 fs.writeFileSync(path.join(dir,'monde-alpha.release.v1.json'),JSON.stringify(manifest));
 const pinPath=path.join(dir,'pin.json');
 fs.writeFileSync(pinPath,JSON.stringify({schema:'gensrpg-official-world-npcs-release-v1',id:'t',
  source:{releaseId:1,assetId:2,url:'https://example.invalid/w.json',size:exported.length,sha256:hash(exported)},
  npcs:{count:1,sha256:npcs.sha256}}));
 return {worldsDir:dir,pinPath,out:path.join(dir,'Monde_alpha.npcs.json')};
}
test('official NPC sheets come from the pinned Release bytes only',async()=>{
 const ok=fixture({npcs});
 assert.equal((await materializeOfficialWorldNpcsV1({...ok,fetchBytes:()=>exported})).npcs,1);
 assert.equal(hash(fs.readFileSync(ok.out)),npcs.sha256);
 const bad=fixture({npcs});
 await assert.rejects(materializeOfficialWorldNpcsV1({...bad,fetchBytes:()=>Buffer.from('{}')}),/bytes changed/);
 assert.equal(fs.existsSync(bad.out),false);
 await assert.rejects(materializeOfficialWorldNpcsV1({...fixture({npcs:{...npcs,sha256:'0'.repeat(64)}}),fetchBytes:()=>exported}),/differs/);
 assert.equal(await materializeOfficialWorldNpcsV1({...fixture({}),fetchBytes:()=>assert.fail('no download')}),null);
});
test('the committed pin matches the shape of the publisher',()=>{
 const pin=JSON.parse(fs.readFileSync(new URL('../release-packs/monde-reference-v1.json',import.meta.url),'utf8'));
 assert.equal(pin.npcs.count,20);
 assert.match(pin.source.sha256,/^[a-f0-9]{64}$/);
});
