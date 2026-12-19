// Arcanes Manga : un univers dont les personnages utilisent des images perso
// (user-visual:…) doit les voir publiés dans le Bestiaire de l'aventure.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {withPersonalVisualCatalogV1,personalVisualIdsInTransfersV1,personalVisualUrlForFileV1,personalVisualFileV1}
 from '../assets/gensrpg/capture-v2/adventure-personal-visuals-v1.mjs';
import {publishedCaptureVisualUrlV1} from '../assets/gensrpg/capture-v2/adventure-sheet-visual-v1.mjs';

const sha='a'.repeat(64),id='user-visual:creature:'+sha;
const transfer={draft:{presentation:{visual:{front:{assetId:id},back:{assetId:id},icon:{assetId:id}}}}};
const official={draft:{presentation:{visual:{front:{assetId:'pack:capture:x'}}}}};
const record={id,role:'creature',sha256:sha,label:'Kaito',mime:'image/webp',blob:new Blob(['x'],{type:'image/webp'})};

test('only personal image ids are collected from creature transfers',()=>{
 assert.deepEqual(personalVisualIdsInTransfersV1([transfer,official]),[id]);
 assert.deepEqual(personalVisualIdsInTransfersV1([official]),[]);
});
test('personal images become catalog entries served by a Blob URL',async()=>{
 let made=0;
 const urlApi={createObjectURL:()=>'blob:test/'+(++made)};
 const catalog=await withPersonalVisualCatalogV1({assetCatalog:{assets:[{id:'pack:capture:x'}]},
  creatureTransfers:[transfer],library:{list:async()=>[record]},urlApi});
 const entry=catalog.assets.find(a=>a.id===id);
 assert.equal(entry.mediaType,'image');
 assert.equal(entry.assetType,'portrait');
 assert.match(entry.resource.file,/^capture\/user-visual\/creature\/a{64}\.webp$/);
 assert.equal(personalVisualUrlForFileV1(personalVisualFileV1(record)),'blob:test/1');
 // The existing URL adapter serves it without touching the server path rule.
 assert.equal(publishedCaptureVisualUrlV1({asset:{file:entry.resource.file},moduleUrl:'https://x.test/a/b/c/d.mjs'}),'blob:test/1');
 assert.equal(made,1);
});
test('a missing image or an unavailable library leaves the catalog unchanged',async()=>{
 const base={assets:[]};
 assert.equal(await withPersonalVisualCatalogV1({assetCatalog:base,creatureTransfers:[transfer],library:{list:async()=>[]}}),base);
 assert.equal(await withPersonalVisualCatalogV1({assetCatalog:base,creatureTransfers:[transfer],library:{list:async()=>{throw Error('x');}}}),base);
 assert.equal(await withPersonalVisualCatalogV1({assetCatalog:base,creatureTransfers:[official],library:null}),base);
});
test('the universe Bestiary is built with the personal catalog',()=>{
 const app=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 assert.match(app,/withPersonalVisualCatalogV1\(\{assetCatalog:assets,creatureTransfers/);
 assert.match(app,/const input=\{creatureTransfers,skillTransfers,assetCatalog,statRegistry,nativeSkills:\[\]\}/);
});
