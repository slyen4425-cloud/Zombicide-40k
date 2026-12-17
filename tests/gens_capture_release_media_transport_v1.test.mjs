import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareOfficialReleaseMediaV1} from '../tools/prepare_official_release_media_v1.mjs';
test('Old visual catalog has unchanged transport and cannot accidentally activate a release pack',()=>{
 const empty=prepareOfficialReleaseMediaV1({catalog:{assets:[]}});
 assert.equal(empty.files.size,0);assert.deepEqual(empty.proof,[]);empty.dispose();
 const rows={assets:[{resource:{file:'capture/creatures/veldra/release-v2/idle-player.webp'}}]};
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog:rows}),/approved release pin/);
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog:rows,packs:[{id:'other'}]}),/Unsupported/);
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog:rows,packs:[{id:'veldra-animations-v2',sha256:'bad',assetId:880604331}]}),/immutable descriptor/);
});

test('Polocendre release paths require their own pinned descriptor',()=>{
 const catalog={assets:[{resource:{file:'capture/creatures/cheval-de-feu/release-v8/idle-player.webp'}}]};
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog}),/approved release pin/);
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog,packs:[{id:'polocendre-v8-512',sha256:'bad'}]}),/descriptor pin/);
});

test('Veldra dos V17 requires the exact separately approved asset',()=>{
 const catalog={assets:[{resource:{file:'capture/creatures/veldra/release-v2/idle-player.webp'}}]};
 const pin={id:'veldra-animations-v2',sha256:'1f81e66f015fb1ad1bc7d3d42da60b2a41262bd8e4e3f72c43b5add67b7be4ee',assetId:880604331};
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog,packs:[pin]}),/idle replacement differs/);
 assert.throws(()=>prepareOfficialReleaseMediaV1({catalog,packs:[{...pin,idlePlayerReplacement:{assetId:894047973,sha256:'bad'}}]}),/idle replacement differs/);
});
