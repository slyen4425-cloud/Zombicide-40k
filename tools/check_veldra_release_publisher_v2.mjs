import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareOfficialReleaseMediaV1} from './prepare_official_release_media_v1.mjs';
const catalog=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const pin=JSON.parse(fs.readFileSync('release-packs/veldra-animations-v2.json','utf8'));
const release=prepareOfficialReleaseMediaV1({catalog,packs:[{id:pin.id,sha256:pin.sha256,assetId:pin.assetId}]});
try{
 assert.equal(release.files.size,6);
 assert.equal(release.proof[0].sha256,pin.sha256);
 assert.equal(release.proof[0].media.length,6);
 assert.ok([...release.files.values()].every(f=>fs.statSync(f).isFile()));
 console.log('CANONICAL_PUBLISHER_RELEASE_MEDIA_OK '+JSON.stringify(release.proof));
}finally{release.dispose()}
