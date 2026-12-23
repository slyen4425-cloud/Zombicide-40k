import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {prepareOfficialReleaseMediaV1} from './prepare_official_release_media_v1.mjs';
const catalog=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const pin={id:'dracendre-moussados-v2',sha256:crypto.createHash('sha256').update(fs.readFileSync('release-packs/dracendre-moussados-v2.json')).digest('hex')};
const packs=[];
if(catalog.assets.some(a=>a.resource?.file?.startsWith('capture/creatures/veldra/release-v2/'))){
 const v=JSON.parse(fs.readFileSync('release-packs/veldra-animations-v2.json','utf8'));
 packs.push({id:v.id,assetId:v.assetId,sha256:v.sha256,idlePlayerReplacement:v.idlePlayerReplacement?{assetId:v.idlePlayerReplacement.assetId,sha256:v.idlePlayerReplacement.sha256}:undefined});
}
const replacementOnly={...catalog,assets:catalog.assets.filter(a=>!a.resource?.file?.startsWith('capture/creatures/veldra/release-v2/'))};
assert.throws(()=>prepareOfficialReleaseMediaV1({catalog:replacementOnly,packs:[pin,pin]}),/duplicate/);
assert.throws(()=>prepareOfficialReleaseMediaV1({catalog:replacementOnly,packs:[{...pin,sha256:'bad'}]}),/descriptor pin/);
assert.throws(()=>prepareOfficialReleaseMediaV1({catalog:replacementOnly,packs:[]}),/approved release pin/);
const result=prepareOfficialReleaseMediaV1({catalog,packs:[...packs,pin]});
try{
 const proof=result.proof.find(x=>x.id===pin.id);
 assert.equal(proof.media.length,18);
 assert.equal(proof.sources.length,5);
 for(const entry of proof.media)assert.ok(fs.statSync(result.files.get(entry.file)).isFile());
 console.log('CANONICAL_CREATURE_RELEASE_TRANSPORT_OK 18 media / 5 sources');
}finally{result.dispose()}
