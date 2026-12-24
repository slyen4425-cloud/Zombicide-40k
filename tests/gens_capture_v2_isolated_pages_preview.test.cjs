'use strict';
// Release gate for one physically isolated HTTPS preview from the EXISTING
// GitHub Pages publisher. Never substitute html-preview or the old Capture.
// All checks read the assembled _site produced by the real publisher.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const site=path.resolve(process.env.GENSRPG_PAGES_SITE||'_site');
const rel='preview/capture-v2-pr225';
const trial=path.join(site,rel);
const previewPin=JSON.parse(fs.readFileSync(path.join(root,'tools/capture_v2_pages_preview_pin.json')));
const previewSha=previewPin.sha;
const publisherSha=process.env.GITHUB_SHA;
assert.match(publisherSha||'',/^[a-f0-9]{40}$/,'Pages build release SHA is required');
// Compare the release against its ONE immutable approved candidate,
 // not a second hardcoded list of older Lab SHAs that becomes stale.
const candidateSources=JSON.parse(fs.readFileSync(
 path.join(trial,'assets/gensrpg/capture-v2/source-pins-v1.json')));
const combatSha=candidateSources.combat.sha;
const explorationSha=candidateSources.exploration.sha;
const certifiedEncouragerExplorationSha='69c7faf3d59bceca22d5f3ec77703596b0a76dba';
const sha256=buf=>crypto.createHash('sha256').update(buf).digest('hex');
// Release seam (WebP illustrations) is undone before any byte certification.
const {certifiedView}=require('../tools/capture_wallpaper_seam_v1.cjs');
const read=(base,p)=>certifiedView(p,fs.readFileSync(path.join(base,p)));
const json=(base,p)=>JSON.parse(read(base,p));
const required=(base,p)=>assert.ok(fs.statSync(path.join(base,p)).isFile(),p);
test('production root remains intact and preview exists ONLY in its isolated Pages subdirectory',()=>{
  for(const f of ['index.html','service-worker.js','manifest.webmanifest'])required(site,f);
  for(const f of ['index.html','service-worker.js','manifest.webmanifest','assets/gensrpg/capture-v2/shell-entry-v1.js',
   'assets/gensrpg/capture-v2/source-pins-v1.json','assets/gensrpg/capture-v2/adventure.html',
   'vendor/combat-lab/examples/dom-demo/capture-editor-v2.html',
   'vendor/exploration-lab/sculpt-lab.html','vendor/exploration-lab/npc-editor.html','vendor/exploration-lab/play.html',
   'vendor/exploration-lab/src/sculpt-lab-main.js'])required(trial,f);
  const provenance=json(trial,'release-provenance.v1.json');
  assert.equal(provenance.schema,'gensrpg-capture-v2-isolated-pages-preview-v1');
  assert.equal(provenance.source.commit,previewSha);
  assert.equal(provenance.publisherCommit,publisherSha,'public preview PWA must update for every Pages SHA');
  assert.equal(provenance.source.ref,'approved-immutable-commit');
  assert.equal(provenance.publicPath,'/'+rel+'/');
  assert.equal(provenance.productionRootSha256,sha256(read(site,'index.html')),
    'publisher must never replace production root with the draft Capture app');
  assert.equal(provenance.previewIndexSha256,sha256(read(trial,'index.html')));
  assert.notEqual(provenance.productionRootSha256,provenance.previewIndexSha256);
  assert.equal(provenance.legacyCaptureRuntime,false);
  const html=read(trial,'index.html').toString('utf8');
  assert.match(html,/assets\/gensrpg\/capture-v2\/shell-entry-v1\.js/);
  assert.doesNotMatch(html,/<script[^>]+src=["']assets\/gensrpg\/capture\//);
  assert.equal(fs.existsSync(path.join(trial,'assets/gensrpg/capture/runtime-data')),false);
});
test('author PNG is transported only inside Capture, byte-identical to certified Combat main',()=>{
 const png='assets/library/capture/file_0000000089ec81f4a7bdfd03220f487c.png';
 const shipped='vendor/combat-lab/'+png;
 required(trial,shipped);
 const image=read(trial,shipped);
 assert.equal(image.length,3195270);
 assert.equal(crypto.createHash('sha1')
  .update('blob '+image.length+String.fromCharCode(0)).update(image).digest('hex'),
  '787a24def6d8c1865f337ce6d5fd485a7274bf02',
  'the public image must be the approved author file, not a resized or stale substitute');
 const manifest=json(trial,'assets/gensrpg/capture-v2/delivery-manifest.json');
 const media=manifest.transport.filter(x=>x.path===shipped);
 assert.equal(media.length,1,'one owner, one image transport');
 assert.equal(media[0].role,'capture-loading-art');
 assert.equal(media[0].size,image.length);
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const css=read(trial,'assets/gensrpg/capture-v2/adventure-style-v1.css').toString('utf8');
 assert.ok(shell.includes(shipped));
 assert.ok(css.includes('../../../'+shipped));
 assert.match(css,/background-size:contain,cover/);
 assert.equal(fs.existsSync(path.join(site,'assets/library/capture/file_0000000089ec81f4a7bdfd03220f487c.png')),false,
  'the image must not escape the Capture preview to the global root');
});

test('preview PWA never shares the production cache namespace or cleanup authority',()=>{
 const production=read(site,'service-worker.js').toString('utf8');
 const candidate=read(trial,'service-worker.js').toString('utf8');
 assert.match(production,/const CACHE_NAME = "gensrpg-cache-/,
   'the existing root worker stays byte-for-byte the production owner');
 assert.match(candidate,/const CACHE_NAME = "gensrpg-preview-capture-v2-[0-9a-f]{12}";/,
   'preview has a distinct deterministic cache namespace');
 assert.match(candidate,/name\.startsWith\("gensrpg-preview-capture-v2-"\)\s*&&\s*name!==CACHE_NAME/,
   'preview worker must never delete production PWA cache names during activation');
 assert.doesNotMatch(candidate,/name\.startsWith\("gensrpg-cache-"\)/,
   'unbounded production cache cleanup is forbidden from an isolated preview');
 const manifest=json(trial,'manifest.webmanifest');
 assert.equal(manifest.start_url,'./');
 assert.equal(manifest.scope,'./');
 assert.equal(manifest.id,'./',
   'preview PWA identity must remain relative to its isolated public path');
 assert.equal(json(trial,'release-provenance.v1.json').previewServiceWorkerSha256,
   sha256(read(trial,'service-worker.js')));
 assert.equal(json(trial,'release-provenance.v1.json').productionServiceWorkerSha256,
   sha256(read(site,'service-worker.js')));
});
test('actual preview service worker activation cannot delete production caches',async()=>{
 // Execute the actual SW activate callback, not a copy of its cleanup
 // algorithm. The minimal CacheStorage fixture exposes a collision with the
 // installed stable PWA on the SAME origin.
 const vm=require('node:vm');
 const worker=read(trial,'service-worker.js').toString('utf8');
 const current='gensrpg-preview-capture-v2-'+publisherSha.slice(0,12);
 const previous='gensrpg-preview-capture-v2-previous';
 const production='gensrpg-cache-16.78.118-capture-v2-scoped-cache-cleanup';
 const keys=[production,current,previous];
 let activation=null,waited=null;
 const deleted=[];
 const scope={
   self:{
     addEventListener(name,listener){if(name==='activate')activation=listener;},
     clients:{claim:async()=>{}},registration:{scope:'https://example.invalid/preview/capture-v2-pr225/'},
     skipWaiting(){}
   },
   caches:{
     keys:async()=>keys.slice(),
     delete:async name=>{deleted.push(name);return true;}
   },
   console
 };
 vm.runInNewContext(worker,scope,{filename:'actual-staged-preview-service-worker.js'});
 assert.equal(typeof activation,'function','real preview SW must install its activation listener');
 activation({waitUntil(promise){waited=promise;}});
 assert.ok(waited&&typeof waited.then==='function');
 await waited;
 assert.deepEqual(deleted,[previous],
   'preview SW may remove old preview cache versions only; installed production stays untouched');
});
test('exact official Lab main files and derived Showcase have one owner and verified checksums',()=>{
  const source=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
  const delivery=json(trial,'assets/gensrpg/capture-v2/delivery-manifest.json');
  const provenance=json(trial,'release-provenance.v1.json');
  assert.equal(source.schema,'gensrpg-capture-v2-official-main-pins-v1');
  assert.equal(source.legacyCaptureRuntime,false);
  assert.equal(source.combat.ref,'main');
  assert.equal(source.exploration.ref,'main');
  assert.ok(Number.isSafeInteger(source.combat.certifiedCiRun)&&source.combat.certifiedCiRun>0);
  assert.ok(Number.isSafeInteger(source.exploration.certifiedCiRun)&&source.exploration.certifiedCiRun>0);
  assert.equal(source.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
  assert.equal(source.exploration.sha,explorationSha);
  assert.equal(delivery.combat.sha,combatSha);
  assert.equal(delivery.exploration.sha,explorationSha);
  assert.equal(provenance.combat.sha,combatSha);
  assert.equal(provenance.exploration.sha,explorationSha);
  assert.equal(delivery.legacyCaptureRuntime,false);
  assert.equal(delivery.combatEncounterBundle.owner,'combat');
  const bundle=delivery.combatEncounterBundle;
  const bytes=read(trial,bundle.path);
  assert.equal(bundle.sourceSha,combatSha);
  assert.equal(bundle.sha256,sha256(bytes));
  const payload=JSON.parse(bytes.toString('utf8'));
  assert.equal(payload.authorSha,combatSha);
  assert.equal(payload.engineSha,combatSha);
  const authors=new Map(payload.creatureTransfers.map(record=>[record.draft?.id,record]));
  assert.equal(authors.size,payload.creatureTransfers.length,
    'official encounter bundle must not duplicate Showcase identities');
  for(const [id,element,icon] of [
    ['Vipfer','steel','pack:capture:creature-vipfer-icon-01'],
    ['polocendre','fire','pack:capture:creature-cheval-de-feu-icon-v1']
  ]){
    const creature=authors.get(id);
    assert.ok(creature,'new author species missing in the actual shipped encounter bundle: '+id);
    assert.deepEqual(creature.draft.elements,[element]);
    assert.equal(creature.draft.capture.rarity,'mythic');
    assert.equal(creature.draft.presentation.visual.icon?.assetId,icon);
    assert.equal(creature.loadout.slots.length,5);
  }
  const polocendre=authors.get('polocendre');
  const newSkills=[
    'polocendre-charge','polocendre-trainee-feu','polocendre-coup-sabot',
    'cap_fire_atk_5','polocendre-ruee-explosive'
  ];
  assert.deepEqual(polocendre.draft.skillIds,newSkills,
    'published PWA must equip Polocendre with its four authored skills and the single existing Vague incendiaire');
  assert.deepEqual(polocendre.loadout.slots.map(slot=>slot.skillId),newSkills,
    'published PWA must preserve the exact five combat slots without fallback to demo fireball');
  for(const skillId of newSkills.filter(id=>id.startsWith('polocendre-'))){
    const transfer='vendor/combat-lab/data/capture/showcase/'+skillId+'.capture-skill-transfer-v1.json';
    const saved=JSON.parse(read(trial,transfer).toString('utf8'));
    assert.equal(saved.draft.id,skillId,'Combat owns the canonical authored ability '+skillId);
  }
  const fireWave=JSON.parse(read(trial,
    'vendor/combat-lab/data/capture/showcase/cap_fire_atk_5.capture-skill-transfer-v1.json').toString('utf8')).draft;
  assert.equal(fireWave.id,'cap_fire_atk_5','Vague incendiaire must preserve its canonical ID');
  assert.equal(fireWave.presentation.visual.icon.assetId,'pack:capture:icon-skill-fireball-01',
    'PWA must ship the fireball skill icon, not the old dome');
  assert.equal(fireWave.presentation.visual.travel.assetId,'pack:capture:sprite-fire-bubble-expansion-01');
  assert.equal(fireWave.definition.effects[0].amount,25);
  const horse=polocendre.draft.presentation.visual;
  assert.deepEqual(['movement','movementBack','rangedAttack','rangedAttackBack']
    .map(key=>horse[key]?.frameCount),[6,7,5,5],
    'PWA must ship the approved horse animation frame counts');
  const recorded=new Set();
  for(const record of delivery.transport){
    assert.match(record.path,/^vendor\/(combat-lab|exploration-lab)\//);
    assert.ok(!record.path.includes('..'));
    assert.ok(!recorded.has(record.path),'duplicate native owner transport');
    recorded.add(record.path);
    assert.equal(record.sha256,sha256(read(trial,record.path)),record.path);
  }
  assert.ok(delivery.transport.length>=8);
});
test('Capture editor combat previews reuse the ONE signed Lab transport with music and SFX',()=>{
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const canonical='vendor/exploration-lab/combat-preview/';
 for(const item of ['creature','skills','combat','music','bestiary','arenas']){
  const target=item==='arenas'?'arena-library-v1.html':item==='bestiary'?'bestiary.html':'capture-editor-v2.html?tab='+item;
  assert.ok(shell.includes('path:"'+canonical+'examples/dom-demo/'+target+'"'),
   'Capture '+item+' must use the already shipped Combat+audio owner');
 }
 assert.equal(shell.includes('path:"vendor/combat-lab/examples/dom-demo/'),false,
  'the light editor-only package does not own any active Capture editor route');
 for(const name of ['capture-editor-v2.html','bestiary.html','arena-library-v1.html','arena-library-v1.js']){
  const owner='examples/dom-demo/'+name;
  assert.equal(sha256(read(trial,'vendor/combat-lab/'+owner)),
   sha256(read(trial,canonical+owner)),
   'one SHA-pinned Combat editor source must be reused, never modified or forked: '+name);
 }
 // Preserve the EXACT original Combat JS in the verified light transport.
 // The PWA's single generated editor route differs by ONLY a nonblocking
 // fullscreen-await seam; engine, rules, media and authored data stay intact.
 const original=read(trial,'vendor/combat-lab/examples/dom-demo/capture-editor-v2.js').toString('utf8');
 const staged=read(trial,canonical+'examples/dom-demo/capture-editor-v2.js').toString('utf8');
 const blocked='    await displayModePromise;\n';
 const nonblocking='    // PWA Android: fullscreen can settle only after system Back. Never gate battle launch.\n'+
  '    void displayModePromise.catch(error => console.warn("PWA fullscreen unavailable", error));\n';
 assert.equal(staged.includes(blocked),false,'PWA must not await Android fullscreen to open the fight');
 assert.equal(staged.split(nonblocking).length,2,'one and only one PWA launch integration seam');
 assert.equal(staged.replace(nonblocking,blocked),original,
  'the staged PWA editor must be identical to the official Combat source except the launch seam');
 const bank=canonical+'assets/runtime/';
 for(const file of [
  'audio/music-v1/battle-01-cb4ed87d.mp3',
  'audio/music-v1/victory-01-0b52ce2b.mp3',
  'audio-test/fire_cast.mp3',
  'audio-test/melee_impact.mp3',
  'audio-test/teleport.mp3'
 ]){
  required(trial,bank+file);
  assert.ok(read(trial,bank+file).length>100,'Official audio is empty: '+file);
 }
 const privateDir=path.join(trial,bank,'audio/private-v1');
 assert.ok(fs.readdirSync(privateDir).some(name=>name.endsWith('.mp3')),
  'private creature and skill SFX must survive the release packaging');
 assert.equal(fs.existsSync(path.join(trial,'vendor/combat-lab/assets/runtime/audio/private-v1')),false,
  'do not add a second private sound bank to the lightweight editor package');
});

test('PWA carries exact cleaned bridge and stair binaries with stable native IDs',()=>{
 const base='vendor/exploration-lab/assets/exploration/objects/';
 const bridges=json(trial,base+'bridges/manifest.v1.json');
 const stairs=json(trial,base+'stairs/manifest.v1.json');
 const cleaned=bridges.files.filter(x=>['wood_rustic','castle'].includes(x.family)&&x.assetId.includes('_2p5d.'));
 assert.equal(cleaned.length,8);
 for(const entry of cleaned){
  assert.equal(entry.runtimeProfile,'mobile-webp-512x512-lossless-v75',entry.assetId);
  const b=read(trial,'vendor/exploration-lab/'+entry.path);
  assert.equal(b.length,entry.bytes,entry.assetId);
  assert.equal(sha256(b),entry.sha256,entry.assetId);
  assert.equal(b.toString('ascii',0,4),'RIFF');
  assert.equal(b.toString('ascii',8,12),'WEBP');
 }
 for(const variant of ['front','oblique','side','side_alt']){
  const assetId='object.stairs.earth_log_path_2p5d.'+variant+'.01';
  const found=stairs.files.filter(x=>x.assetId===assetId);
  assert.equal(found.length,1,'exactly one '+assetId);
  const b=read(trial,'vendor/exploration-lab/'+found[0].path);
  assert.equal(b.length,found[0].bytes);
  assert.equal(sha256(b),found[0].sha256);
  assert.equal(b.toString('ascii',0,4),'RIFF');
  assert.equal(b.toString('ascii',8,12),'WEBP');
 }
 const adapter=read(trial,'vendor/exploration-lab/src/assets/world-object-asset-adapter.js').toString('utf8');
 const catalog=read(trial,'vendor/exploration-lab/src/objects/object-definition-catalog.js').toString('utf8');
 assert.ok(adapter.includes("'object.stairs.earth_log_path_2p5d.side_alt.01'"));
 assert.ok(catalog.includes("id: 'side_alt', label: 'Côté · Profil A'"));
 assert.equal(fs.existsSync(path.join(trial,'assets/exploration/objects/bridges')),false,
  'no competing bridge visual directory outside native Exploration owner');
 assert.equal(fs.existsSync(path.join(trial,'ponts_nettoyes_labo_exploration_2026-11-22.zip')),false);
});

test('native World Builder map exporter and configurable in-game dezoom are shipped once from certified Exploration',()=>{
 const source=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(source.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba',
   'ship certified Exploration main with the sculpt palette, cleaned bridges and stair profiles');
 const helper='vendor/exploration-lab/src/builder/world-assembler-map-preset-export-v1.js';
 required(trial,helper);
 const page=read(trial,'vendor/exploration-lab/world-assembler.html').toString('utf8');
 const app=read(trial,'vendor/exploration-lab/src/builder/world-assembler-main.js').toString('utf8');
 const exported=read(trial,helper).toString('utf8');
 const library=read(trial,'vendor/exploration-lab/src/builder/sculpt-map-preset-library.js').toString('utf8');
 const projection=read(trial,'vendor/exploration-lab/src/render/sculpt-camera-projection.js').toString('utf8');
 const game=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 assert.match(page,/id="export-selected-map-preset"/);
 assert.match(page,/id="export-world"/);
 assert.match(app,/exportWorldAreaAsMapPresetV1\(draft,selectedId\)/);
 assert.match(exported,/createSculptMapPreset\(scene/);
 assert.match(library,/decorativeFringe/);
 assert.match(projection,/SCULPT_PLAY_CAMERA_ZOOM=Object\.freeze\(\{min:\.5,max:2\.4,default:1\.75\}\)/);
 assert.match(game,/navigationTesting\?sculptPlayableCameraZoom\(requestedZoom,sculptMaxDezoom\)/);
 assert.match(game,/navigationTesting\?sculptPlayableCameraZoom\(desiredZoom,sculptMaxDezoom\)/);
 assert.doesNotMatch(page,/id="world-map-preset-select"/);
});

test('south 2.5D renderer is BYTE-IDENTICAL to the certified Exploration main (no fork)',()=>{
 const provenance=json(trial,'release-provenance.v1.json');
 const owner=provenance.explorationSouthRenderer;
 const official='vendor/exploration-lab/src/render/sculpt-height-renderer.js';
 assert.equal(owner?.path,official);
 assert.equal(owner?.repository,'slyen4425-cloud/laboratoire_dynamique_exploration-');
 // The old pinned Explorer needed one exact renderer patch; newer official
 // Explorer already contains it and must remain byte-identical at release.
 assert.equal(owner?.mainSha,explorationSha==='13bbd8230d8dfcef612586974b2dcb54e18e16c4'
   ? 'ea336f885fa7fb7e1ea43ebf95c58504874d852a' : explorationSha);
 const pixelExplorationSha='1efa72151701a144687fbece77aad8e4a1052d42';
 const warmupAudioExplorationSha='42d0f9608c17f6d56d65038ac895564252126d5e';
 const crossfadeExplorationSha='e0175760e686c4c911e0b91d5614aab2d0b708fe';
 const authorExportCameraExplorationSha='f17e4aea75a49da42f7c9b945cc26e8934fc1424';
 const fringeRoadExplorationSha='0128e69c290b43014a5a899804c588d805e2b4b0';
 const recoveredWorldExplorationSha='da4420cef7ff4666d93fb492f246518e0c6803f9';
 const stairsExplorationSha='2cb75a601cadcd26d33ffdd093a07badaaa9e86f';
  const certifiedNov21ExplorationSha='abe51d7f0634684d29772e0730719b2eb347fa98';
  const certifiedNov22NpcExplorationSha='c3b69270919923d130c74af1a8577fa40476eff2';
  const certifiedNov22CleanedAssetsSha='de86b04f35f96df3783f1f953c7f138bc44a28f8';
  const certifiedNov22NpcInlineSha='1553c0e8f9bab89f5c1badfa64c5d41fb75cff73';
  // #522 official Exploration main CI 45043998646 & Pages 45043998629 GREEN.
  // Exact renderer Git blob independently verified identical on both main refs.
  const certifiedNov22MultiplayerOverlapSha='77bebb83ff176f49edff7ae49c03ba48c28202ca';
  // #521 certified Exploration main: CI 45050483870, Pages 45050483881.
  // Same exact native height renderer blob, not a PWA fork.
  const certifiedNov22SculptPaletteSha='a8d9f8bd61bee7a14ab4e71e6cedc85250457f5c';
  const certifiedNov22FiveTerrainTexturesSha='1b69d62a88e77c545ab9a476a6a2b7f81ad4dd90';
  const certifiedNov23AutoPortalsSha='98e3f67700494d76ab12628ee52d498e7cc24606';
  const certifiedNov23NavigationAllowSha='b0f52e23bea6e9eaf359fc7faf206c13386bdb4a';
  const certifiedNov23StairsAuthoringSha='35dbe475e53abcc7ba8f4c5ee3be972390232584';
  const certifiedMerchantDialogSha='d55dd4d4f565baefc66bc5ccbde2f10e501f67fe';
  const certifiedUniversePlaySha='46e2e1e11cfd841232998d452dbf4f235f2b482c';
  const certifiedWildEncounterSha='bdac9bade51cb908fe0e7a5fc8d06ac3f2a8d874';
  const certifiedWildBehaviorSha='52c0736f16b4bf75209a3839255135786719188c';
const certifiedHudSha='46654efe2b7d084d8ae891362e5d4e2999c3ab8c'; // #550: CI 45554656523, Pages 45554656527, identical renderer blob.
const certifiedDirectMerchantSha='afdd45a4ab4065c0921b160a38a948ca3663e62f'; // #552: CI 45569743090, Pages 45569743151, identical renderer blob.
const certifiedFinalMerchantSha='55aac7cef63134e6f92355bf530c8967d08d0d10'; // #553: CI 45586658460, Pages 45586658600, identical renderer blob.
const certifiedLightingSha='18acbbf28e82973e3d0cf3935fe3a56cf47c159b'; // certified #555 renderer 82e230a2095bceecfdc7e566d3bddaf63f3c2dbc
const certifiedDoorPromptSha='1333b74a5306bb07473f3c1f58be18804b9a5a75'; // #557 certified CSS-only transition visual, native south renderer Git blob unchanged.
const certifiedDecorAssetsSha='da445a85caa11d3d0503a3fc1227cad4e6b11471'; // #558 CI 45680415618 + Pages 45680415517 GREEN.
 const certifiedWildVictorySha='afb8d878f4c0b60c61aef4bf59306d518481efe6'; // #559 main CI 45703174726 + Pages 45703174709 GREEN; same renderer blob.
const certifiedWorldQuotaSha='c3dd13358b1f4f3c8a2e8b29e40a1b5134061901'; // #560 CI 45759990513, Pages 45759990509; same renderer.
const certifiedLivingWaterSha='98f76585c6109e46558d364e6ac697ed4319963e';
const certifiedGreenHeroSha='3ed0c06e0ffdc798a011ecfcafe9037712864d9c';
const certifiedGraphicIndexedDbSha='26a0f15f97db0d39d91dca13999d537b8f8af7dc'; // certified roads/water main.
const certifiedPlayRevisionSha='aaf3fa58f1d6406c2dfa5c4d89432bf1aa47380f'; // Object interactions #573 merged main; organic shoreline renderer unchanged.
const certifiedErgonomieSha='7dd03a1aa718e6e71ecfb95519db430a002e0bff'; // #563 renderer byte-identical; CI 45826547569 / Pages 45826547034 SUCCESS, exact HTTPS verified.
const certifiedTesterDoorsSha='e17fc0f9cd17c67755024653691fe4653048d305'; // #554: CI 45624477145, Pages 45624477116 and 45640176867 SUCCESS, identical renderer blob.
 // The stair fix changes navigation and sprite presentation only. Its
 // canonical south terrain renderer remains byte-identical to recoveredWorld.
 const expectedOfficialRendererBlob=explorationSha===certifiedEncouragerExplorationSha?'5f64cd273109d307ec14fc9ea469c06b0180cae1':explorationSha===certifiedPlayRevisionSha?'b3a6bac8d31e4f713be9397fa3fa92b7148cdd2f':explorationSha===certifiedGraphicIndexedDbSha?'0ad5f4d95840eed5204063eb76cff073c591ffee':[certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)?'f9dc12bd8979625828347b51f0805853da44f3f4':[certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha,certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)?'82e230a2095bceecfdc7e566d3bddaf63f3c2dbc': [certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha,certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)
   ?'19b0c9822048381793cd705f7cfcb2d4cdc207fa'
   :[certifiedNov23NavigationAllowSha,certifiedNov23StairsAuthoringSha,certifiedMerchantDialogSha].includes(explorationSha)
   ?'98c70979a719b2bad48a35df972bb880b6a62f5e'
   :[recoveredWorldExplorationSha,stairsExplorationSha,certifiedNov21ExplorationSha,certifiedNov22NpcExplorationSha,certifiedNov22CleanedAssetsSha,certifiedNov22NpcInlineSha,certifiedNov22MultiplayerOverlapSha,certifiedNov22SculptPaletteSha,certifiedNov22FiveTerrainTexturesSha,certifiedNov23AutoPortalsSha,certifiedNov23NavigationAllowSha,certifiedNov23StairsAuthoringSha,certifiedMerchantDialogSha,certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha,certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)
   ?'6c101756bdf9c58a9ae8cf3fe104e49575145748'
   :explorationSha===fringeRoadExplorationSha
    ?'1a0869afc5b258e8f403f43cd26b3f417a6c8786'
    :[pixelExplorationSha,warmupAudioExplorationSha,crossfadeExplorationSha,authorExportCameraExplorationSha].includes(explorationSha)
    ?'53545186122ce963f66cdb15172d8b145728caa7'
    :'e20f6ccf4c717574f0e0260bc481c839e66444f8';
 assert.equal(owner?.officialBlobSha,expectedOfficialRendererBlob);
 assert.equal(provenance.exploration.sha,explorationSha,
   'the complete native Exploration checkout must match the source pin');
 assert.ok(['13bbd8230d8dfcef612586974b2dcb54e18e16c4',
   '4df91fdc4d5eedcf421e4767e175cba80e469bb1',pixelExplorationSha,warmupAudioExplorationSha,crossfadeExplorationSha,authorExportCameraExplorationSha,fringeRoadExplorationSha,recoveredWorldExplorationSha,stairsExplorationSha,certifiedNov21ExplorationSha,certifiedNov22NpcExplorationSha,certifiedNov22CleanedAssetsSha,certifiedNov22NpcInlineSha,certifiedNov22MultiplayerOverlapSha,certifiedNov22SculptPaletteSha,certifiedNov22FiveTerrainTexturesSha,certifiedNov23AutoPortalsSha,certifiedNov23NavigationAllowSha,certifiedNov23StairsAuthoringSha,certifiedMerchantDialogSha,certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha,certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha),
   'release must reject unreviewed Exploration main SHAs');
 const bytes=read(trial,official);
 const gitBlob=crypto.createHash('sha1')
   .update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 assert.equal(gitBlob,owner.officialBlobSha,
   'released south renderer differs from official Exploration main owner');
 const text=bytes.toString('utf8');
 assert.match(text,/ctx\.fillStyle=!drawOuterSouthRim&&pattern\?pattern:baseColor;/);
 assert.doesNotMatch(text,/ctx\.fillStyle=baseColor;ctx\.fillRect\(0,0,totalWidth,totalHeight\)/,
  'the old flat-color south backing MUST NOT be present in published PWA');
 // All native scene entry points already consume this one renderer path.
 const sculpt=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 assert.match(sculpt,/drawOuterSouthRim:false/);
 assert.match(sculpt,/drawDecorativeFringeTerrain\(\)/);
 if([fringeRoadExplorationSha,recoveredWorldExplorationSha,stairsExplorationSha,certifiedNov21ExplorationSha,certifiedNov22NpcExplorationSha,certifiedNov22CleanedAssetsSha,certifiedNov22NpcInlineSha,certifiedNov22MultiplayerOverlapSha,certifiedNov22SculptPaletteSha,certifiedNov22FiveTerrainTexturesSha,certifiedNov23AutoPortalsSha,certifiedNov23NavigationAllowSha,certifiedNov23StairsAuthoringSha,certifiedMerchantDialogSha,certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha,certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)){
  if([certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)){
   // C9 retired the exterior decoration passes by author request, but
   // historical fringe documents must still survive an editor round trip.
   assert.match(sculpt,/function visualDecorativeFringe\(\)\{return null;\}/);
   assert.doesNotMatch(sculpt,/drawDecorativeFringeObjects\('(back|front)'\)/);
   assert.match(sculpt,/decorativeFringe:snapshot\.decorativeFringe|decorativeFringe=snapshot\.decorativeFringe/);
   assert.match(sculpt,/\.\.\.\(decorativeFringe\?\{decorativeFringe\}:\{\}\)/);
   const html=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
   assert.match(html,/<input type="checkbox" disabled id="scenery-fringe-toggle"/);
   assert.match(html,/id="scenery-fringe-panel" hidden/);
  }else{
  assert.match(sculpt,/drawDecorativeFringeObjects\('back'\)/);
  assert.match(sculpt,/drawDecorativeFringeObjects\('front'\)/);
  const north=sculpt.indexOf("drawDecorativeFringeObjects('back');");
  const hero=sculpt.indexOf('drawNavigationActor();',north);
  const south=sculpt.indexOf("drawDecorativeFringeObjects('front');",hero);
  assert.ok(north>=0&&hero>north&&south>hero,
   'a southern tree must layer in front of the player but own no collision');
  }
  if([recoveredWorldExplorationSha,stairsExplorationSha,certifiedNov21ExplorationSha,certifiedNov22NpcExplorationSha,certifiedNov22CleanedAssetsSha,certifiedNov22NpcInlineSha,certifiedNov22MultiplayerOverlapSha,certifiedNov22SculptPaletteSha,certifiedNov22FiveTerrainTexturesSha,certifiedNov23AutoPortalsSha,certifiedNov23NavigationAllowSha,certifiedNov23StairsAuthoringSha,certifiedMerchantDialogSha,certifiedUniversePlaySha,certifiedWildEncounterSha,certifiedWildBehaviorSha,certifiedHudSha,certifiedDirectMerchantSha,certifiedFinalMerchantSha,certifiedTesterDoorsSha,certifiedLightingSha,certifiedDoorPromptSha,certifiedDecorAssetsSha,certifiedWildVictorySha,certifiedWorldQuotaSha,certifiedErgonomieSha,certifiedLivingWaterSha,certifiedGreenHeroSha,certifiedGraphicIndexedDbSha,certifiedPlayRevisionSha,certifiedEncouragerExplorationSha].includes(explorationSha)){
   assert.doesNotMatch(text,/ctx.fillRect\(rect.x,rect.y,rect.width,rect.height\)/,
    'no per-tile translucent altitude paint on a raised road or grass');
   assert.match(text,/for\(const \{side,opacity\} of info.contactShadows\)/,
    'actual cliff shadows remain after removing the tint');
   assert.match(sculpt,/downloadWorldSculptRecovery\(/);
   assert.match(sculpt,/worldLinkedBuildingWouldDisappear\(/);
   const adapter=read(trial,'vendor/exploration-lab/src/builder/sculpt-world-area-link.js').toString('utf8');
   assert.match(adapter,/snapshotSculptWorldAreaForRecovery\(/);
   assert.match(sculpt,/world-recovery\.json/);
  }else{
   assert.match(text,/const rect=sculptPaintCellBoundsV1\(ctx,x,y,w,h\)/);
   assert.match(text,/ctx.fillRect\(rect.x,rect.y,rect.width,rect.height\)/);
  }
  assert.doesNotMatch(text,/ctx.fillRect\(x-1,y-1,w\+2,h\+2\)/);
 }
});

test('published preview carries exactly one item library, healing potions and PNJ merchant link',()=>{
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const contract=read(trial,'assets/gensrpg/capture-v2/adventure-contract-v1.mjs').toString('utf8');
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 const economy=read(trial,'assets/gensrpg/capture-v2/adventure-economy-editor-v1.mjs').toString('utf8');
 const html=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 const explorer=read(trial,'vendor/exploration-lab/src/actors/npc-editor-v1.js').toString('utf8');
 assert.match(shell,/label:"Bibliothèque d’objets"/);
 assert.match(shell,/label:"Drops \/ Ressources"/);
 assert.doesNotMatch(shell,/\["items","drops","merchant"\]/,
   'The separate merchant navigation must be absent');
  assert.match(shell,/\["items","drops"\]/);
 assert.match(contract,/item\.potion\.heal/);
 assert.match(contract,/item\.potion\.revive/);
 assert.match(app,/useAdventureConsumableV1/);
 assert.match(html,/id="adventure-library-view"/);
 assert.match(html,/id="adventure-drops-view"/);
 assert.match(economy,/function focusMerchant\(merchantId\)/);
 const npcHtml=read(trial,'vendor/exploration-lab/npc-editor.html').toString('utf8');
  assert.match(explorer,/url\.searchParams\.set\('embed','npc'\)/);
  assert.match(explorer,/gensrpg\.capture\.v2\.npc\.merchant\.saved\.v1/);
  assert.match(npcHtml,/id="npc-merchant-frame"/);
  assert.match(npcHtml,/id="npc-merchant-config"/);
  assert.doesNotMatch(npcHtml,/id="npc-merchant-choice"/);
  const sculptHtml=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
  assert.match(sculptHtml,/id="npc-merchant-configure"/);
  assert.doesNotMatch(sculptHtml,/<select[^>]*id="[^"]*merchant[^"]*"/);
  assert.match(explorer,/inlineMerchantId=merchantIdDraft\|\|'merchant-'\+selected\.id/);
  assert.match(app,/merchantScope:embeddedMerchantScope/);
  assert.match(economy,/scopedId\?\?editedId\?\?/);
  assert.match(html,/id="adventure-fragment-species"/);
  assert.match(html,/id="adventure-loot-global-rewards"/);
  assert.match(html,/id="adventure-drop-focused-portrait"/);
  assert.match(app,/isEmbeddedNpcMerchant/);
  assert.match(app,/onMerchantCommitted:merchantId/);
  assert.match(economy,/onMerchantCommitted\(merchant\.id\)/);
});

test('the existing single Pages publisher remains the only deployment authority',()=>{
  const text=read(root,'.github/workflows/main.yml').toString('utf8');
  assert.match(text,/name: Deploy GenSrpG to GitHub Pages/);
  assert.match(text,/uses: actions\/deploy-pages@v4/);
  assert.match(text,/github\.ref == 'refs\/heads\/main'/);
  assert.ok(text.includes('ref: ${{ steps.preview_pin.outputs.sha }}'),
    'preview checkout must derive only from the canonical immutable release pin');
  assert.match(text,/node tools\/stage_capture_v2_pages_preview\.mjs/);
  assert.doesNotMatch(text,/ref: work\/gensrpg-capture-clean-replacement-/);
});

test('preview transport can include the official Jouer entry from its certified Explorer checkout',()=>{
  const flow=read(root,'.github/workflows/main.yml').toString('utf8');
  const stage=read(root,'tools/stage_capture_v2_pages_preview.mjs').toString('utf8');
  const sparse=[...flow.matchAll(/path: preview-exploration-lab\n\s+sparse-checkout: \|\n((?: {12,}\S[^\n]*\n)+)/g)];
  assert.equal(sparse.length,2);
  for(const [,files] of sparse)assert.match(files,/^\s*play\.html\s*$/m);
  assert.match(stage,/for\(const filename of \[[^\]]*'play\.html'[^\]]*\]\)/);
   assert.match(stage,/const from=path\.join\(exploration,filename\);/);
   assert.match(stage,/if\(filename==='npc-editor\.html'&&!fs\.existsSync\(from\)\)/,
     'missing canonical NPC page must fail the build instead of publishing a broken menu');
   assert.match(stage,/if\(fs\.existsSync\(from\)\)fs\.copyFileSync\(from,path\.join\(exploreDest,filename\)\)/);
});


test('Adventure advanced start-level and gold settings are physically present in the PWA',()=>{
 const html=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 const contract=read(trial,'assets/gensrpg/capture-v2/adventure-contract-v1.mjs').toString('utf8');
 assert.equal(html.split('id="adventure-starter-level"').length,2);
 assert.equal(html.split('id="adventure-gold-multiplier"').length,2);
 assert.ok(app.includes('startLevel:numberFrom(idField.starterLevel)'));
 assert.ok(app.includes('currencyMultiplier:numberFrom(idField.goldMultiplier)'));
 assert.ok(app.includes('progressionCore:window.GensProgressionV1'));
 assert.ok(contract.includes('export function adventureStartingXpForLevelV1('));
 assert.ok(contract.includes('export function calculateAdventureVictoryCurrencyV1('));
});

test('Creator and default 50% items exist in ONE official Capture source',()=>{
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const creator=read(trial,'assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs').toString('utf8');
 const item=read(trial,'assets/gensrpg/capture-v2/item-templates-v1.mjs').toString('utf8');
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 assert.equal(shell.split('creator.dataset.captureV2Menu="creator"').length,2,
  'one Creator button in the existing module home');
 assert.ok(shell.includes('path:"vendor/exploration-lab/npc-editor.html"'),
  'Creator must preserve the existing native NPC route');
 assert.ok(shell.includes('shell-creator-presentation-v1.mjs'),
  'Creator module must be lazy-loaded without parallel game state');
 assert.ok(creator.includes('createCaptureShellCreatorV1('));
 assert.ok(item.includes('chancePercent:50,minQuantity:1,maxQuantity:1'));
 assert.ok(item.includes('saleValue:100'));
 assert.ok(app.includes('adventure-starter-level'));
 const adventure=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 assert.ok(creator.includes("await loading.add('launch',artInput.files)"),
  'Creator alone must be able to add art to the canonical gallery');
 assert.ok(creator.includes('const images=await loading.list()'),
  'Creator must still show all old zone/combat-tagged images');
 assert.ok(!creator.includes('scene.value'),
  'Creator exposes ONE common gallery, not rival loading-scene authorities');
 assert.ok(!adventure.includes('id="adventure-loading-art-files"'),
  'in-game preparation must not expose a second art editor');
 assert.ok(!app.includes('refreshLoadingArtEditor'),
  'the adventure owns playback, never configuration');
 assert.ok(app.includes('const entries=library?(await library.list()).slice(0,12):[]'),
  'all existing illustrations remain readable across the three loading contexts');
});

test('Creator audio choices reuse only the shipped official audio library without copying another engine',()=>{
 const creator=read(trial,'assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs').toString('utf8');
 const catalog=read(trial,'assets/gensrpg/capture-v2/shell-official-audio-catalog-v1.mjs').toString('utf8');
 const combat='vendor/exploration-lab/combat-preview/';
 const metadata=json(trial,combat+'data/presentation/audio/private-audio-runtime.v1.json');
 assert.equal(metadata.schema,'gensrpg-private-audio-runtime-v1');
 assert.equal(metadata.entries.length,metadata.count);
 assert.ok(metadata.count>=200,'full official sound library must be present');
 assert.ok(metadata.entries.some(entry=>entry.roles.includes('ui')),
  'UI sound effects must exist in the official library');
 required(trial,combat+'src/assets/private-audio-runtime-library-v1.js');
 required(trial,combat+'src/assets/soundtrack-runtime-library-v1.js');
 required(trial,combat+'src/assets/soundtrack-starter-catalog-v1.js');
 required(trial,'vendor/exploration-lab/src/audio/exploration-soundtrack-v1.js');
 for(const item of metadata.entries)
  required(trial,combat+'assets/runtime/audio/'+item.runtimeFile);
 for(const name of ['battle-01-cb4ed87d.mp3','victory-01-0b52ce2b.mp3'])
  required(trial,combat+'assets/runtime/audio/music-v1/'+name);
 for(let i=1;i<=11;i++)
  required(trial,'vendor/exploration-lab/assets/runtime/audio/exploration-v1/exploration-'+String(i).padStart(2,'0')+'.mp3');
 assert.match(creator,/async putCatalog\(universeId,slot,assetId,name\)/);
 assert.match(creator,/loadCaptureShellOfficialAudioCatalogV1/);
 assert.match(creator,/▶ Préécouter/);
 assert.match(creator,/await media\.put\(universe,slot,file\.files\[0\]\)/);
 assert.match(catalog,/private-audio-runtime\.v1\.json/);
 assert.match(catalog,/soundtrackRuntimeAssetV1/);
 assert.match(catalog,/privateAudioRuntimeAssetV1/);
 assert.equal(fs.existsSync(path.join(trial,'vendor/combat-lab/assets/runtime/audio/private-v1')),false,
  'never copy the signed Combat sound bank to a second location');
});

test('NPC editor is the canonical native Exploration page with one visible Capture menu route',()=>{
 const npc=read(trial,'vendor/exploration-lab/npc-editor.html').toString('utf8');
 const sculpt=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 required(trial,'vendor/exploration-lab/src/actors/npc-editor-v1.js');
 assert.ok(npc.includes('<h1>👥 Éditeur de PNJ — Monster InvoC</h1>'));
 assert.match(npc,/id="npc-role"/);
 assert.match(npc,/id="npc-allow-flee"/);
 assert.match(sculpt,/id="actor-npc-workshop-open"/);
 assert.ok(sculpt.includes('href="./npc-editor.html"'));
 assert.equal(shell.split('path:"vendor/exploration-lab/npc-editor.html"').length,2);
 assert.match(shell,/id:"npc",title:"PNJ"/);
 assert.match(shell,/current!=="builder"&&current!=="world"&&current!=="npc"/,
  'NPC editor must reuse same-origin merchant and reward catalog bridge');
});

test('the physical published preview contains the single native 2.5D destination and the player menu',()=>{
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const css=read(trial,'assets/gensrpg/capture-v2/shell-style-v1.css').toString('utf8');
 const game=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 assert.match(shell,/dataset\.captureV2Menu="editors"/,'the menu must offer Éditeurs, not nine loose shortcuts');
 assert.match(shell,/dataset\.captureV2View="adventure"/,'the menu must offer one Jouer entry');
 assert.equal([...shell.matchAll(/path:"vendor\/exploration-lab\/sculpt-lab\.html"/g)].length,1,
  'the duplicate Exploration Tester and Sculpt routes must not reach publication');
 assert.doesNotMatch(shell,/\bexplore:\{label:/);
 for(const id of ['world','combat'])assert.ok(shell.includes('id:"'+id+'"'),
  'the editors must group the official World and Combat native screens');
 assert.match(css,/gensCaptureV2MainMenu/);
 assert.match(css,/gensCaptureV2Editors/);
 assert.match(game,/<h1>Jouer<\/h1>/);
 assert.match(game,/<details id="adventure-rules-panel"/);
 assert.match(game,/<details id="adventure-loot-panel"/);
});


test('isolated HTTPS Jouer has creator-owned unlimited level caps, Core XP bands and the real Combat stat budget',()=>{
 const game=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 const contract=read(trial,'assets/gensrpg/capture-v2/adventure-contract-v1.mjs').toString('utf8');
 const core=read(trial,'assets/gensrpg/core/progression-v1.js').toString('utf8');
 const playing=read(trial,'assets/gensrpg/capture-v2/adventure-playing-party-grant-v1.mjs').toString('utf8');
 const exploration=read(trial,'vendor/exploration-lab/src/encounters/adventure-playing-party-v1.js').toString('utf8');
 const combat=read(trial,'vendor/combat-lab/src/ui/capture-encounter-combat-source-v1.js').toString('utf8');
 assert.match(game,/id="adventure-level-max"/);
 assert.match(game,/id="adventure-hero-max-level"/);
 for(const id of ['adventure-level-max','adventure-hero-max-level']){
  const field=game.match(new RegExp('<input[^>]+id="'+id+'"[^>]*>'))?.[0];
  assert.ok(field,'creator must see '+id);
  assert.doesNotMatch(field,/max="100"/,'no 100 hard cap on '+id);
 }
 for(const id of ['adventure-xp-bands','adventure-stat-points-per-level','adventure-gm-enabled','adventure-combat-hp-percent'])
  assert.ok(game.includes('id="'+id+'"'),'real game creator setting missing: '+id);
 assert.doesNotMatch(game,/id="adventure-stat-wallet"/,
  'stat allocation belongs to the playing sheet, never to game setup');
 assert.match(game,/data-adventure-sheet-tab="team"/,
  'the unified creature tab remains available');
 assert.doesNotMatch(game,/data-adventure-sheet-tab="stats"/,
  'no redundant statistics tab');
 assert.match(app,/allocatePlayingSheetStat/,
  'the original Core-backed in-game allocation owner remains active');
 assert.match(contract,/SHOWCASE_ADVENTURE_RULES_V1/);
 assert.match(core,/progressInBands/);
 assert.match(app,/extendFinalXpBandToCap/);
 assert.doesNotMatch(app,/upper\.max\s*=\s*100\b/);
 assert.match(playing,/saved\.level>session\.rules\.progression\.maxLevel/);
 assert.match(contract,/combat:\{hpMultiplier:0\.25,defeatPolicy:'restore'\}/,
  'showcase HP and defeat recovery policies must both be explicit and editable');
 assert.match(game,/id="adventure-defeat-policy"/,'creator must be able to choose KO persistence');
 assert.match(game,/<option value="keep-ko">/,'creator must be able to preserve KO for later healing items');
 assert.match(app,/hpPercent:'adventure-combat-hp-percent'/);
 assert.match(playing,/combatHpMultiplier:multiplier/,'native playing grant keeps the game-wide HP policy');
 assert.match(exploration,/combatHpMultiplier/,'official Exploration must carry the same rule');
 assert.match(combat,/hpMultiplier/,'official Combat alone applies HP to both sides');
 assert.doesNotMatch(exploration,/active\.level\s*>\s*100\b/);
 assert.doesNotMatch(combat,/participant\.level\s*>\s*100\b/);
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(json(trial,'release-provenance.v1.json').source.commit,previewSha);
 assert.equal(pins.exploration.sha,explorationSha);
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
});


test('published World Builder retains independent incoming portals in the official Exploration owner',()=>{
 const html=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
 const sculpt=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 const world=read(trial,'vendor/exploration-lab/src/builder/world-builder-draft.js').toString('utf8');
 const controls=read(trial,'vendor/exploration-lab/src/builder/sculpt-world-spawn-controls-v1.js').toString('utf8');
 assert.ok(html.includes('id="object-waypoint-arrivals"'));
 assert.ok(html.includes('id="object-waypoint-arrival-place"'));
 assert.ok(world.includes('ensureWorldPortalIndependentArrivalV1'));
 assert.ok(controls.includes('describeWorldAreaIncomingPortalsForEditorV1'));
 assert.ok(sculpt.includes('ensureWorldPortalIndependentArrivalV1'));
});
test('published merchant + Combat PNJ share the certified owner and the 25-media catalog',()=>{
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 const provenance=json(trial,'release-provenance.v1.json');
 const delivery=json(trial,'assets/gensrpg/capture-v2/delivery-manifest.json');
 const adapter=read(trial,'vendor/combat-lab/src/adapters/input/capture/capture-npc-opponent-instance-v1.js').toString('utf8');
 const economy=read(trial,'assets/gensrpg/capture-v2/adventure-economy-v1.mjs').toString('utf8');
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(pins.combat.certifiedCiRun,51457576012);
 assert.equal(provenance.combat.sha,pins.combat.sha);
 assert.equal(delivery.combat.sha,pins.combat.sha);
 assert.equal(previewPin.officialVisuals.sha,'089ad3255e6902ed54e9c76f388b9382c47dc9ee');
 assert.equal(previewPin.officialVisuals.certifiedCiRun,51356272846);
 assert.ok(adapter.includes('export '));
 assert.match(economy,/adventureMerchantPriceV1/);
});

test('PWA stages Vipfer five Steel skills and exactly the eight approved author media references',()=>{
 const source=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 const bundle=json(trial,'assets/gensrpg/capture-v2/delivery-manifest.json');
 assert.equal(source.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(source.combat.certifiedCiRun,51457576012);
 assert.equal(bundle.combat.sha,source.combat.sha,'the real staged combat must match the certified pin');
 assert.equal(previewPin.officialVisuals.sha,'089ad3255e6902ed54e9c76f388b9382c47dc9ee');
 const slugs=['morsure-ressort','etreinte-acier','mue-tranchante','couronne-eclats','broyeur-serpentin'];
 const ids=slugs.map(slug=>'vipfer-'+slug);
 const creature=json(trial,'vendor/combat-lab/data/capture/showcase/Vipfer.capture-creature-transfer-v1.json');
 assert.deepEqual(creature.draft.skillIds,ids);
 assert.deepEqual(creature.loadout.slots.map(slot=>slot.skillId),ids);
 const approved={'morsure-ressort':'impact','mue-tranchante':'cast','couronne-eclats':'travel'};
 for(const slug of slugs){
  const id='vipfer-'+slug;
  const skill=json(trial,'vendor/combat-lab/data/capture/showcase/'+id+'.capture-skill-transfer-v1.json').draft;
  assert.equal(skill.id,id);
  assert.equal(skill.definition.id,id);
  assert.equal(skill.definition.element,'steel');
  assert.equal(skill.presentation.visual.icon.assetId,'pack:capture:icon-skill-vipfer-'+slug+'-v1');
  const slot=approved[slug];
  if(slot){
   assert.equal(skill.presentation.visual[slot].assetId,'pack:capture:sprite-skill-vipfer-'+slug+'-v1');
  }else{
   assert.deepEqual(Object.keys(skill.presentation.visual),['icon'],
    'Étreinte et Broyeur must not import rejected silhouette animations');
  }
  if(slug==='couronne-eclats')assert.equal(skill.definition.salvo.shots,3);
 }
 // The legacy root Combat directory remains protected for the historical
 // capture-world-2v2-test URL; the new Vipfer source is staged in this preview.
});

test('publisher includes checked merchant catalog and canonical percent-price model only in Capture',()=>{
 const files=['assets/gensrpg/capture-v2/adventure-economy-v1.mjs',
  'assets/gensrpg/capture-v2/adventure-economy-editor-v1.mjs',
  'assets/gensrpg/capture-v2/adventure-merchant-play-v1.mjs'];
 const [core,editor,play]=files.map(p=>read(trial,p).toString('utf8'));
 const html=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 assert.match(core,/export function adventureMerchantPriceV1/);
 assert.match(core,/sellPercent/);
 assert.match(core,/buyPercent/);
 assert.match(editor,/adventure-merchant-library/);
 assert.match(editor,/getRules\(\)\.loot\.items/);
 assert.match(play,/adventureMerchantPriceV1/);
 assert.match(html,/id="adventure-merchant-sell-percent"/);
 assert.match(html,/id="adventure-merchant-buy-percent"/);
 assert.equal(fs.existsSync(path.join(site,'assets/gensrpg/capture-v2/adventure-economy-v1.mjs')),false,
  'Capture merchant economy must not leak to production root');
});

test('published Capture creator keeps audio active in native editors but silent inside Adventure gameplay',()=>{
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const creator=read(trial,'assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs').toString('utf8');
 const pin=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.ok(pin.combat.sha&&pin.exploration.sha,'certified Lab pins unchanged');
 assert.match(shell,/function bindNativeEditorAudio\(nativeFrame,nativeKind\)/);
 assert.match(shell,/editorDoc\.addEventListener\('click',onClick,true\)/);
 assert.match(shell,/if\(kind==='adventure'\)bindAdventureMenuPresentation\(frame\)/);
 assert.match(shell,/if\(playing\(\)\)creatorOwner\?\.leaveHome\(\)/);
 assert.match(shell,/else creatorOwner\?\.enterHome\(\)/);
 assert.match(shell,/if\(nativeKind==="adventure"\)return/);
 assert.match(shell,/editorDoc\.removeEventListener\('click',onClick,true\)/);
 assert.match(creator,/function startAmbient\(\)/);
 assert.match(creator,/doc\.addEventListener\('pointerdown',resumeOnGesture,true\)/);
 assert.match(creator,/doc\.removeEventListener\('pointerdown',resumeOnGesture,true\)/);
 assert.match(creator,/ambienceEnabled:true/);
 assert.doesNotMatch(shell,/new Audio\(/);
 assert.equal(fs.existsSync(path.join(trial,'vendor/combat-lab/assets/runtime/audio/private-v1')),false);
});


test('published Capture menus keep the creator image and ambience while preserving native game isolation',()=>{
 const creator=read(trial,'assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs').toString('utf8');
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-entry-v1.js').toString('utf8');
 const menuCss=read(trial,'assets/gensrpg/capture-v2/shell-style-v1.css').toString('utf8');
 const adventureCss=read(trial,'assets/gensrpg/capture-v2/adventure-style-v1.css').toString('utf8');
 assert.ok(shell.includes('function bindAdventureMenuPresentation(nativeFrame)'),
  'Jouer preparation must stay application UI until actual world entry');
 assert.ok(shell.includes("attributeFilter:['data-adventure-playing']"),
  'only Adventure-owned play status may toggle app ambience');
 assert.ok(shell.includes("if(playing())creatorOwner?.leaveHome();"));
 assert.ok(shell.includes("else creatorOwner?.enterHome();"));
 assert.ok(shell.includes("if(kind==='adventure')bindAdventureMenuPresentation(frame);"));
 assert.ok(creator.includes('wallpaper:()=>backgroundUrl?Object.freeze('));
 assert.ok(menuCss.includes('rgba(28,88,96,.81)'),
  'main menu buttons must be mildly translucent');
 assert.ok(menuCss.includes('[data-menu="main"] > .gensCaptureV2MainMenu button'),
  'the translucency is scoped to main menu only');
 assert.ok(adventureCss.includes('body[data-capture-shell-wallpaper="true"]:not([data-adventure-playing="true"]) main'));
 assert.ok(!shell.includes('new Audio('),'do not create a rival player');
 assert.ok(!creator.includes('soundPlayers.set(\'game\''),'never create gameplay audio');
});

test('published PC enemy reserve HUD stays beside enemy names and wallpapers keep whole art in portrait',()=>{
 const combatCss=read(trial,'vendor/combat-lab/examples/dom-demo/capture-editor-v2.css').toString('utf8');
 const shell=read(trial,'assets/gensrpg/capture-v2/shell-style-v1.css').toString('utf8');
 const game=read(trial,'assets/gensrpg/capture-v2/adventure-style-v1.css').toString('utf8');
 const pc=combatCss.slice(combatCss.indexOf('/* PC-only combat legibility.'),
   combatCss.indexOf('/* Canonical skill recolor controls:'));
 assert.ok(pc.length>400,'certified PC geometry rules must be shipped');
 assert.match(pc,/right:\s*calc\(min\(15\.5rem,\s*26%\)\s*\+\s*1\.4rem\)/,
   'enemy reserve tab is outside the card using its canonical PC width');
 assert.match(pc,/\.combat-test-enemy-reserves__body\s*\{\s*left:\s*auto;\s*right:\s*0;/,
   'opened enemy bench cannot cover the visible enemy name');
 assert.match(shell,/background-size:cover,contain,cover/,
   'Capture Shell menu must show the complete image and an edge-filling background');
 assert.match(shell,/background-size:contain,100% 100%,cover/,
   'Capture Shell load must retain uncut foreground in portrait and landscape');
 assert.match(game,/background-size:cover,contain,cover/,
   'Adventure preparation wallpaper must keep its full source image');
 assert.match(game,/background-size:contain,100% 100%,cover/,
   'custom loading images remain complete at all screen ratios');
});

test('PWA portrait Capture menu paints ONE opaque wallpaper without exposing GenSRPG below it',()=>{
 const css=read(trial,'assets/gensrpg/capture-v2/shell-style-v1.css').toString('utf8');
 const gameCss=read(trial,'assets/gensrpg/capture-v2/adventure-style-v1.css').toString('utf8');
 const home=css.match(/#gensCaptureV2Root\[data-view="home"\]\[data-creator-wallpaper="true"\]\{([\s\S]*?)\n\}/)?.[1];
 assert.ok(home,'real published Capture home wallpaper exists');
 assert.match(home,/background-color:#08121b/,'Capture must mask the root GenSRPG hub under transparent art');
 assert.match(home,/background-size:cover,contain,cover/,'complete illustration remains uncropped');
 assert.equal((home.match(/var\(--capture-home-art\)/g)||[]).length,1,
  'no duplicate enlarged Kitsune behind the full art');
 assert.match(home,/radial-gradient\(/,'gutter fill must be gradient rather than another art projection');
 const preparation=gameCss.match(/body\[data-capture-shell-wallpaper="true"\]:not\(\[data-adventure-playing="true"\]\) main\{([\s\S]*?)\n\}/)?.[1];
 assert.ok(preparation);
 assert.match(preparation,/background-color:#08131c/);
 assert.equal((preparation.match(/var\(--capture-shell-wallpaper\)/g)||[]).length,1,
  'Jouer setup menu must not recreate the duplicated image');
 const portrait=css.match(/@media \(orientation:portrait\) and \(max-width:650px\)\{([\s\S]*?)\n\}/)?.[1];
 assert.ok(portrait,'real portrait header layout is published');
 if(css.includes('[data-capture-v2-exit]')){
  assert.match(portrait,/display:flex;justify-content:center/);
  assert.match(css,/header > \.gensCaptureReturnToMain\{display:none!important\}/);
  assert.match(css,/data-menu="editors"\] > header > \[data-capture-v2-exit\]\{display:none!important\}/);
  assert.match(css,/data-menu="universes"\]\{\s*background:radial-gradient/);
 }else{
  assert.match(portrait,/grid-template-columns:max-content minmax\(0,1fr\)/);
  assert.match(portrait,/grid-column:1\/-1/);
  assert.match(portrait,/\.gensCaptureReturnToMain\{/);
 }
});

test('merchant and monster drops use one shipped Capture item catalog and original fragment controls',()=>{
 const base='assets/gensrpg/capture-v2/';
 const html=read(trial,base+'adventure.html').toString('utf8');
 const economy=read(trial,base+'adventure-economy-v1.mjs').toString('utf8');
 const merchant=read(trial,base+'adventure-economy-editor-v1.mjs').toString('utf8');
 const shop=read(trial,base+'adventure-merchant-play-v1.mjs').toString('utf8');
 const app=read(trial,base+'adventure-app-v1.mjs').toString('utf8');
 assert.match(html,/id="adventure-merchant-category"/);
 for(const kind of ['resource','usable','fragment'])
  assert.ok(html.includes('value="'+kind+'">'),
   'missing official item library category '+kind);
 assert.match(economy,/fragmentPrices/);
 assert.match(economy,/adventureMerchantPriceV1/);
 assert.match(merchant,/getPublishedSpecies/);
 assert.match(merchant,/fragmentPricesDraft/);
 assert.match(shop,/merchant\.fragmentPrices/);
 assert.match(html,/id="adventure-drop-fragment-summary"/);
 assert.match(html,/id="adventure-drop-new"/);
 assert.equal((html.match(/id="adventure-monster-fragments-panel"/g)||[]).length,1,
  'existing fragment override controls must not be duplicated');
 assert.match(app,/function focusSelectedMonsterDrop\(\)/);
 assert.match(app,/autoFocusedDropIndex/);
 assert.match(app,/\$\('adventure-drop-fragment-settings'\)\.append\(controls\)/);
 assert.equal(fs.existsSync(path.join(site,base+'adventure-economy-editor-v1.mjs')),false,
  'canonical merchant editor must stay scoped to the Capture preview');
});

test('five new Exploration terrain WebPs are shipped ONCE with stable native material IDs',()=>{
  const owner='vendor/exploration-lab/';
  const manifest=json(trial,owner+'assets/exploration/materials/forest/manifest.v1.json');
  const registry=read(trial,owner+'src/materials/material-pack-v1.js').toString('utf8');
  const adapter=read(trial,owner+'src/assets/material-asset-adapter.js').toString('utf8');
  const painter=read(trial,owner+'src/world/sculpt-surface-paint.js').toString('utf8');
  const html=read(trial,owner+'sculpt-lab.html').toString('utf8');
  const paint=html.match(/<select id="surface-material">([\s\S]*?)<\/select>/)?.[1]??'';
  const base=html.match(/<select id="material">([\s\S]*?)<\/select>/)?.[1]??'';
  const rows=[["grass.forest.tall","texture.grass.forest.tall.01","terrain_haute_herbe_01.webp","forest","9a127bde4f600d1fbb77fc8cb1a03f7bc05d569576805e98ad461bb59627a49b"],["grass.forest.flowers","texture.grass.forest.flowers.01","terrain_herbe_fleurie_01.webp","forest","6cef9ed6c7e12b67f1e9d2cb1ab2ba7d3f13908ef6e111a32797462ae92bfff0"],["ground.snow.rocky","texture.ground.snow.rocky.01","terrain_neige_rocheuse_01.webp","snow","2e336b9446c335b0cf5f1913b45dbae5a137cb691ab77bd2ff7dbc57337cda35"],["ground.dirt.textured","texture.ground.dirt.textured.01","terrain_sol_terre_01.webp","plain","e3d1958b076497b6b56b29a582792ad583a42d94cff7d2206efae5af691f1440"],["ground.volcanic.rocky","texture.ground.volcanic.rocky.01","terrain_sol_volcanique_01.webp","volcano","d14a157801e96c4a0e7121cb044799c1bfe17ea15125aa9e63029f417faf2cbc"]];
  const provenance=json(trial,'release-provenance.v1.json');
  assert.equal(provenance.exploration.sha,certifiedEncouragerExplorationSha);
  for(const [materialId,assetId,filename,family,hash] of rows){
    const rel=owner+'assets/exploration/materials/forest/surfaces/'+filename;
    required(trial,rel);
    const bytes=read(trial,rel);
    assert.equal(bytes.toString('ascii',0,4),'RIFF',filename);
    assert.equal(bytes.toString('ascii',8,12),'WEBP',filename);
    assert.equal(sha256(bytes),hash,filename);
    const m=manifest.files.find(item=>item.assetId===assetId);
    assert.equal(m?.sha256,hash);
    assert.equal(m?.bytes,bytes.length);
    assert.equal(m?.width,128);assert.equal(m?.height,128);
    assert.ok(registry.includes("id: '"+materialId+"'"),materialId);
    assert.ok(registry.includes("terrainFamilyId: '"+family+"'"),materialId);
    assert.ok(adapter.includes("id:'"+assetId+"'"),assetId);
    assert.ok(painter.includes("id:'"+materialId+"'"),materialId);
    assert.ok(paint.includes('value="'+materialId+'"'),'paint '+materialId);
    assert.ok(base.includes('value="'+materialId+'"'),'base '+materialId);
    assert.equal(fs.existsSync(path.join(trial,'assets/exploration/materials/forest/surfaces',filename)),false,
      'no parallel terrain asset library outside official Exploration');
  }
  assert.ok(base.includes('value="ground.volcanic_ash_lava"'),'historical volcanic base remains');
  assert.equal(fs.existsSync(path.join(trial,owner+'GENSRPG_Exploration_5_textures_2026-11-22.zip')),false);
  assert.equal(fs.existsSync(path.join(site,'GENSRPG_Exploration_5_textures_2026-11-22.zip')),false);
});

test('the PWA physically ships the generic author description and zone/trail editor, not species-specific code',()=>{
 const pinned=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pinned.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(pinned.exploration.sha,certifiedEncouragerExplorationSha);
 const explanation=read(trial,'vendor/combat-lab/src/ui/capture-skill-explanation-v1.js').toString('utf8');
 const editor=read(trial,'vendor/combat-lab/src/ui/capture-editor-human-v2.js').toString('utf8');
 assert.match(explanation,/if\(d\.salvo\)/,'auto description must show configured salvo count');
 assert.match(explanation,/s\.contactDamage>0/,'fixed melee retaliation must not print 0%');
 for(const selector of ['data-skill-zone-trail-enabled','data-skill-zone-trail-index',
    'data-skill-zone-trail-count'])assert.ok(editor.includes(selector),
    'generic trajectory-zone author setting missing: '+selector);
 const fire=json(trial,'vendor/combat-lab/data/capture/showcase/polocendre-trainee-feu.capture-skill-transfer-v1.json');
 const zones=fire.draft.definition.effects.filter(effect=>effect.kind==='persistent_zone');
 assert.equal(zones.length,3);
 assert.deepEqual(zones.map(zone=>[zone.trailIndex,zone.trailCount,zone.tickEffect.amount]),
   [[1,3,5],[2,3,5],[3,3,5]]);
 const volley=json(trial,'vendor/combat-lab/data/capture/showcase/vipfer-couronne-eclats.capture-skill-transfer-v1.json');
 assert.deepEqual(volley.draft.definition.salvo,{shots:3,shotDurationMs:550,gapMs:150});
 assert.equal(volley.draft.definition.effects.find(effect=>effect.kind==='damage').amount,12);
});

test('published 2.5D portals auto-cross their canonical trigger and preserve editable marker visuals',()=>{
  const dir='vendor/exploration-lab/';
  const main=read(trial,dir+'src/sculpt-lab-main.js').toString('utf8');
  const doc=read(trial,dir+'src/world/portal-model.js').toString('utf8');
  const html=read(trial,dir+'sculpt-lab.html').toString('utf8');
  const markers=read(trial,dir+'src/builder/sculpt-world-portal-markers.js').toString('utf8');
  const renderer=read(trial,dir+'src/render/portal-renderer.js').toString('utf8');
  assert.match(main,/findPortalEnteredDuringMove\(sculptWorldDraft,sculptWorldAreaId/);
  assert.match(main,/void traverseSculptWorldPortal\(\{x:previousX,y:previousY\}\)/);
  assert.match(doc,/export function findPortalEnteredDuringMove\(/);
  assert.match(doc,/visual\.marker === 'shadow'/);
  assert.match(doc,/textureMaterialId/);
  assert.match(markers,/showHidden=false/);
  assert.match(renderer,/drawPortalArt/);
  for(const id of ['object-waypoint-marker-mode','object-waypoint-marker-texture',
    'object-waypoint-marker-save'])assert.ok(html.includes('id="'+id+'"'));
  assert.doesNotMatch(main,/secondPortalState|duplicatePortalLibrary/);
});

test('PWA stages the approved Vipfer buff sprite tied to its native 8-second defense status and opponent HUD',()=>{
 const mue=json(trial,'vendor/combat-lab/data/capture/showcase/vipfer-mue-tranchante.capture-skill-transfer-v1.json').draft;
 const defense=mue.definition.effects.find(e=>e.kind==='apply_status'&&e.status.kind==='stat_modifier');
 const riposte=mue.definition.effects.find(e=>e.kind==='apply_status'&&e.status.kind==='damage_reflection');
 assert.equal(defense.status.durationMs,8000);
 assert.equal(defense.status.deltaPoints,200);
 assert.equal(riposte.status.contactDamage,25);
 assert.equal(riposte.status.consumeOnContact,true);
 const visual=mue.presentation.statusVisuals[defense.status.id];
 assert.equal(visual.mode,'sprite');
 assert.equal(visual.sprite.playbackMode,'hold-last');
 assert.equal(visual.sprite.assetId,mue.presentation.visual.cast.assetId);
 const html=read(trial,'vendor/combat-lab/examples/dom-demo/capture-editor-v2.html').toString('utf8');
 const code=read(trial,'vendor/combat-lab/src/ui/combat-2v2-test-ui.js').toString('utf8');
 const css=read(trial,'vendor/combat-lab/examples/dom-demo/capture-editor-v2.css').toString('utf8');
 assert.match(html,/data-combat-hud-widget="opponent-skill-loadout"/);
 assert.match(html,/<details class="combat-test-enemy-skills"/);
 assert.match(code,/projectOpponentSkillLoadoutV1/);
 assert.match(code,/rosterController\?\.skillIdsFor\(actorId\)/);
 assert.match(code,/skillCooldownRemainingMs\(state,actorId,id\)/);
 assert.match(css,/\.combat-test-enemy-skills__body\s*\{/);
 assert.ok(!html.includes('data-combat-enemy-skill-activate'));
});

test('the same Exploration collision authority ships the three navigation modes and invisible physical corridors',()=>{
 const root='vendor/exploration-lab/';
 const html=read(trial,root+'sculpt-lab.html').toString('utf8');
 const main=read(trial,root+'src/sculpt-lab-main.js').toString('utf8');
 const model=read(trial,root+'src/world/sculpt-height-model.js').toString('utf8');
 const render=read(trial,root+'src/render/sculpt-height-renderer.js').toString('utf8');
 const collision=read(trial,root+'src/core/sculpt-navigation-collision.js').toString('utf8');
 const stair=read(trial,root+'src/core/sculpt-stair-traversal.js').toString('utf8');
 for(const id of ['navigation-zones-tools','nav-zone-block','nav-zone-allow','nav-zone-normal'])
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))??[]).length,1);
 assert.match(main,/appendSculptNavigationAllowedCorridor/);
 assert.match(main,/removeSculptNavigationAllowedCorridorAt/);
 assert.match(model,/navigationOnly:true/);
 assert.match(model,/appendSculptTerrainRamp\(terrain/);
 assert.match(render,/if\(ramp.navigationOnly\)continue/);
 assert.match(collision,/sculptStairCorridor/);
 assert.match(stair,/sculptStairAt/);
 assert.doesNotMatch(main,/secondNavigationCollision/);
 // The already published auto-portal links and markers remain present.
 assert.match(main,/findPortalEnteredDuringMove\(sculptWorldDraft,sculptWorldAreaId/);
 assert.match(html,/id="object-waypoints-panel"/);
});

test('published Capture carries the opt-in potion import and actual merchant stock from #635/#636',()=>{
 const base='assets/gensrpg/capture-v2/';
 const html=read(trial,base+'adventure.html').toString('utf8');
 const app=read(trial,base+'adventure-app-v1.mjs').toString('utf8');
 const editor=read(trial,base+'adventure-economy-editor-v1.mjs').toString('utf8');
 const economy=read(trial,base+'adventure-economy-v1.mjs').toString('utf8');
 const shop=read(trial,base+'adventure-merchant-play-v1.mjs').toString('utf8');
 assert.equal((html.match(/id="adventure-item-import-potions"/g)||[]).length,1);
 assert.match(app,/\$\('adventure-item-import-potions'\)\.addEventListener\('click'/);
 assert.match(editor,/itemStocksDraft/);
 assert.match(economy,/merchant\.itemStocks/);
 assert.match(shop,/state\.merchantStocks/);
 const pins=json(trial,base+'source-pins-v1.json');
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(pins.exploration.sha,certifiedEncouragerExplorationSha);
});

test('both owners explain missing merchant links in the assembled PWA',()=>{
 const explorer=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 const capture=read(trial,'assets/gensrpg/capture-v2/adventure-merchant-play-v1.mjs').toString('utf8');
 assert.match(explorer,/Aucune boutique associée à ce marchand/);
 assert.match(capture,/Boutique introuvable dans les règles de cette partie/);
});

test('PWA ships the single merchant repair and wild-defeat lifetime, not another gameplay owner',()=>{
 const base='assets/gensrpg/capture-v2/';
 const app=read(trial,base+'adventure-app-v1.mjs').toString('utf8');
 const bridge=read(trial,base+'adventure-playing-party-grant-v1.mjs').toString('utf8');
 const contract=read(trial,base+'adventure-contract-v1.mjs').toString('utf8');
 const merchant=read(trial,base+'adventure-merchant-play-v1.mjs').toString('utf8');
 const source=read(trial,base+'adventure-rules-draft-v1.mjs').toString('utf8');
 const world=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 const reader=read(trial,'vendor/exploration-lab/src/encounters/adventure-playing-party-v1.js').toString('utf8');
 const projected=read(trial,'vendor/exploration-lab/src/actors/npc-wild-defeat-projection-v1.js').toString('utf8');
 assert.match(contract,/wildVictories:\[\.\.\.\(state\.wildVictories\?\?\[\]\),wild\]/,
  'only the official Combat receipt may persist an actor victory');
 assert.match(bridge,/wildVictories:normalizeAdventureWildVictoriesV1\(session\.wildVictories\)/);
 assert.match(reader,/wildVictories=Object\.freeze\(/);
 assert.match(world,/projectDefeatedPlacedWildV1\(authored,/,
  'the renderer and collisions must share one filtered actor projection');
 assert.match(projected,/actor\?\.npc\?\.kind!=='wild'/,
  'trainer and merchant NPCs must never disappear because of wild wins');
 assert.match(source,/reconcileAuthoredMerchantForSessionV1/);
 assert.match(app,/repairMissingMerchant:async/);
 assert.match(merchant,/await repairMissingMerchant/);
 assert.doesNotMatch(projected,/localStorage|sessionStorage|deleteActor|removeWorldActor/);
});

test('the shipped game connects the same universe to the Bestiary, navigation and native fight',()=>{
 const base='assets/gensrpg/capture-v2/',explorer='vendor/exploration-lab/';
 const launch=read(trial,base+'adventure-app-v1.mjs').toString('utf8');
 assert.match(launch,/readCaptureUniverseEncounterSourceV1\(\{/);
 assert.match(launch,/storage:universeWorldStorage,world/);
 assert.match(launch,/url\.searchParams\.set\('universe',selectedUniverseId\)/);
 const collection=read(trial,base+'adventure-play-sheet-view-v1.mjs').toString('utf8');
 assert.match(launch,/collection,universeId:selectedUniverseId/);
 assert.match(collection,/page\.searchParams\.set\('universe',universeId\)/);
 const combat='src/adapters/input/capture/capture-universe-encounter-source-v1.js';
 const owner=read(trial,'vendor/combat-lab/'+combat);
 assert.deepEqual(read(trial,explorer+'combat-preview/'+combat),owner);
 const bridge=read(trial,explorer+'combat-preview/examples/dom-demo/exploration-encounter.js').toString('utf8');
 assert.match(bridge,/selectCaptureEncounterBundleV1/);
 const editor=read(trial,explorer+'sculpt-lab.html').toString('utf8');
 assert.match(editor,/id="actor-route-draw"/);
 assert.match(editor,/value="footbridge"/);
});


test('certified HUD editor, native encounter handoff and four author-validated Veuve jaune atlases ship through existing owners',()=>{
 const combat='vendor/combat-lab/';
 const explorer='vendor/exploration-lab/';
 const editor=read(trial,combat+'examples/dom-demo/capture-editor-v2.html').toString('utf8');
 // Combat #401 replaced the old form with the native visual authoring surface.
 for(const selector of ['data-hud-layout-preview','data-hud-author-toolbar','data-hud-author-profile','data-hud-author-drag','data-hud-author-add-slot','data-hud-author-add-column','data-hud-author-portraits-local','data-hud-author-portraits-opponent','data-hud-author-apply','data-hud-author-test'])assert.ok(editor.includes(selector),selector);
 assert.doesNotMatch(editor,/data-hud-layout-profile/,'obsolete competing authoring form must not return');
 required(trial,combat+'src/contracts/capture-hud-layout-v1.js');
 const author=read(trial,combat+'src/ui/capture-hud-visual-author-v1.js').toString('utf8');
 const preview=read(trial,combat+'src/ui/capture-hud-layout-preview-v1.js').toString('utf8');
 assert.match(author,/mountCaptureHudVisualAuthorV1/);
 assert.match(author,/data-hud-author-apply/);
 assert.match(author,/data-hud-author-test/);
 assert.match(preview,/mountCaptureHudLayoutPreviewV1/);
 assert.equal(fs.existsSync(path.join(trial,combat+'src/ui/capture-hud-layout-editor-v1.js')),false,'retired parallel editor must not ship');
 const handoff=read(trial,explorer+'combat-preview/examples/dom-demo/exploration-encounter.js').toString('utf8');
 assert.match(handoff,/hudLayout/);
 const media=explorer+'capture-assets/assets/library/capture/creatures/veuve_jaune/animations/';
 const expected={
  'attack-opponent-6f-20261125.webp':'70f57aa1927fc7adabf5590b0158a40a09aff367',
  'attack-player-9f-20261125.webp':'f2a4fd616d335b1ff1137ddcec256eddf76db563',
  'movement-opponent-5f-20261125.webp':'b07de3a498687dc16c79b1c9946bf36b9f275853',
  'movement-player-6f-20261125.webp':'ebd9f0a275d2a0b656dc307842ded15cbe308f00'};
 for(const [file,blob] of Object.entries(expected)){
  const bytes=read(trial,media+file);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),blob);
 }
});


test('PWA ships native manual building doors and Capture-owned merchant Tester',()=>{
 const sculpt=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 const html=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
 const portals=read(trial,'vendor/exploration-lab/src/world/portal-model.js').toString('utf8');
 const merchant=read(trial,'assets/gensrpg/capture-v2/adventure-merchant-play-v1.mjs').toString('utf8');
 assert.match(portals,/isManualBuildingPortal/);
 assert.match(portals,/resolvePortalWaypoint/);
 assert.match(sculpt,/openEditorMerchantTest/);
 assert.match(sculpt,/arrivalPortalId/);
 assert.match(html,/id="npc-merchant-test-frame"/);
 assert.match(merchant,/openPreview/);
});

test('Dracendre and Moussados V2 ship exactly eighteen approved media with stable IDs, four real KOs and no obsolete runtime paths',()=>{
 const library='vendor/exploration-lab/capture-assets/';
 const catalog=json(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 assert.equal(catalog.counts.assets,702);
 assert.equal(catalog.counts.assets,catalog.assets.length);
 assert.equal(new Set(catalog.assets.map(a=>a.id)).size,catalog.assets.length);
 assert.equal(catalog.counts.sprites,419);
 assert.equal(catalog.counts.sprites,catalog.assets.filter(a=>a.assetType==='sprite').length);
 const descriptorBytes=read(root,'release-packs/dracendre-moussados-v2.json');
 const descriptor=JSON.parse(descriptorBytes);
 const pin=previewPin.releaseMediaPacks.find(x=>x.id==='dracendre-moussados-v2');
 assert.equal(pin.sha256,sha256(descriptorBytes));
 const bridge=json(trial,'bridge-transport-manifest.v1.json');
 const proof=bridge.assets.releaseMediaPacks.find(x=>x.id===pin.id);
 assert.equal(proof.sha256,pin.sha256);
 assert.deepEqual(proof.sources,descriptor.sources.map(({assetId,releaseId,sha256})=>({assetId,releaseId,sha256})));
 const active=descriptor.media.filter(x=>x.activate);
 assert.equal(active.length,18);
 const stationary=active.filter(x=>x.creature==='braisombre'&&x.role==='idle');
 assert.equal(stationary.length,2);
 for(const [view,sha,frameMs,archive] of [['opponent','4b426665418842cd2d2d34dbdf1df824a3df68bd3fcde16ae1ab2e09798e33b7',71,'Dracendre_Idles_Stationnaires_V3.zip'],['player','503f2fe71dc594dc35a33b7f2e8b3794effdaa95cdc0e085d6e8889b0b8ce4cc',76,'sprite-max-px-frames-36-rows-6-cols-6.zip']]){
  const idle=stationary.find(x=>x.view===view);
  assert.equal(idle.archive,archive);
  assert.equal(idle.id,'pack:capture:creature-braisombre-idle-'+view+'-gif-v1');
  assert.equal(idle.sha256,sha);
  assert.equal(idle.frames,36);
  assert.equal(idle.frameMs,frameMs);
 }
 const rows=catalog.assets.filter(a=>/^capture\/creatures\/(braisombre|golem-moussu)\/release-v2\//.test(a.resource?.file));
 assert.equal(rows.length,18);
 assert.equal(proof.media.length,18);
 assert.equal(new Set(proof.media.map(x=>x.file)).size,18);
 assert.deepEqual(rows.map(x=>x.id).sort(),active.map(x=>x.id).sort());
 for(const item of active){
  const asset=rows.find(x=>x.id===item.id),media=proof.media.find(x=>x.assetId===item.id);
  const rel=asset.resource.file;
  assert.equal(media.file,rel);
  const bytes=read(trial,library+'assets/library/'+rel);
  assert.equal(bytes.length,media.bytes);
  assert.equal(sha256(bytes),media.sha256);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bridge.files.filter(x=>x.path===library+'assets/library/'+rel).length,1);
  if(item.transport==='native'){
   assert.equal(sha256(bytes),item.sha256,'original animated WebP bytes must remain intact');
   assert.equal(asset.resource.format,'animated-image');
   let frames=0;
   for(let pos=12;pos+8<=bytes.length;){
    const len=bytes.readUInt32LE(pos+4);
    assert.ok(pos+8+len<=bytes.length,'valid WebP chunk extent');
    if(bytes.toString('ascii',pos,pos+4)==='ANMF')frames++;
    pos+=8+len+(len%2);
   }
   assert.equal(frames,item.frames,'actual WebP animation frame count');
  } else if(item.transport==='sheet'){
   // HD Dracendre dos idle: master sheet centred on a square, one animated WebP.
   assert.equal(asset.resource.format,'animated-image');
   assert.equal(asset.resource.frameCount,1);
   assert.equal(bytes.toString('ascii',12,16),'VP8X');
   assert.equal(bytes.readUIntLE(24,3)+1,item.frameSize,'square HD canvas width');
   assert.equal(bytes.readUIntLE(27,3)+1,item.frameSize,'square HD canvas height');
   let frames=0;
   for(let pos=12;pos+8<=bytes.length;){
    const len=bytes.readUInt32LE(pos+4);
    if(bytes.toString('ascii',pos,pos+4)==='ANMF')frames++;
    pos+=8+len+(len%2);
   }
   assert.equal(frames,item.frames,'actual WebP animation frame count');
  } else if(item.transport==='strip'){
   assert.equal(asset.resource.format,'sprite-strip');
   assert.equal(asset.resource.frameCount,item.frames);
   assert.equal(asset.resource.frameMs,item.frameMs);
   assert.equal(asset.resource.playbackMode,item.role==='ko'?'hold-last':item.role==='movement'?'loop':'once');
  }
 }
 for(const item of descriptor.media.filter(x=>!x.activate))
  assert.ok(!catalog.assets.some(x=>x.id===item.id),'unbound ground idle must not silently activate');
 for(const old of [
  "capture/creatures/braisombre/runtime/braisombre_opponent.webp",
  "capture/creatures/braisombre/runtime/braisombre_player.webp",
  "capture/creatures/golem_moussu/runtime/golem_moussu_opponent.webp",
  "capture/creatures/golem_moussu/runtime/golem_moussu_player.webp",
  "capture/creatures/golem_moussu/animations/movement/face/atlases/golem_moussu_movement_face_12_atlas.webp",
  "capture/creatures/golem_moussu/animations/movement/dos/atlases/golem_moussu_movement_dos_12_atlas.webp",
  "capture/creatures/braisombre/animations/movement/face/atlases/braisombre_flight_face_12_atlas.webp",
  "capture/creatures/braisombre/animations/attack/face/atlases/braisombre_attack_face_12_atlas.webp",
  "capture/creatures/braisombre/animations/movement/dos/atlases/braisombre_flight_dos_12_atlas.webp",
  "capture/creatures/braisombre/animations/attack/dos/atlases/braisombre_attack_dos_12_atlas.webp",
  "capture/creatures/golem_moussu/animations/idle/opponent/moussados_idle_face.gif",
  "capture/creatures/golem_moussu/animations/idle/player/moussados_idle_dos.gif",
  "capture/creatures/braisombre/animations/idle/opponent/braisombre_idle_face.gif",
  "capture/creatures/braisombre/animations/idle/player/braisombre_idle_dos.gif"
]){
  assert.ok(!catalog.assets.some(x=>x.resource?.file===old),'old authority still in active catalog: '+old);
  assert.equal(fs.existsSync(path.join(trial,library,'assets/library',old)),false,'old media still in runtime delivery: '+old);
 }
 for(const [id,slug,idleScale,frames] of [['crea_dracendre','braisombre',{front:2,back:2.625},24],['crea_mossback','golem-moussu',{front:1,back:1},32]]){
  const draft=json(trial,'vendor/combat-lab/data/capture/showcase/'+id+'.capture-creature-transfer-v1.json').draft;
  assert.equal(draft.id,id);
  assert.equal(draft.presentation.version,11);
  const visual=draft.presentation.visual;
  assert.equal(visual.idle.mode,'both');
  for(const [side,role,view] of [['front','opponent','face'],['back','player','dos']]){
   const prefix='pack:capture:creature-'+slug;
   assert.equal(visual[side].assetId,prefix+'-'+role+'-01');
   assert.equal(visual.idle[side].displayScale,idleScale[side]);
   assert.equal(visual.idle[side+'AssetId'],prefix+'-idle-'+role+'-gif-v1');
   const movement=visual[side==='front'?'movement':'movementBack'];
   assert.equal(movement.assetId,prefix+'-movement-'+view+'-12-v1');
   assert.equal(movement.frameCount,frames);
   assert.equal(movement.rotationTurns,0);
   const attack=visual[side==='front'?'rangedAttack':'rangedAttackBack'];
   assert.equal(attack.assetId,prefix+'-attack-'+view+'-12-v1');
   const attackAsset=catalog.assets.find(x=>x.id===attack.assetId);
   if(slug==='braisombre')assert.equal(attack.frameCount,24);
   else assert.equal(attackAsset.resource.file,'capture/creatures/golem_moussu/animations/attack/'+view+'/atlases/golem_moussu_attack_'+view+'_12_atlas.webp','old approved Moussados attack must stay');
  }
 }
 const native=read(trial,'vendor/combat-lab/src/adapters/input/capture/capture-export-to-native-visual-source-v1.js').toString('utf8');
 assert.match(native,/koFxByView/);
 assert.match(native,/koFxForView/);
 const renderer=read(trial,'vendor/combat-lab/src/ui/demo-app.js').toString('utf8');
 assert.match(renderer,/planAuthoredCreatureKoV1/);
});
test('Veuve jaune retains all four author-approved view actions in the certified PWA',()=>{
 const creature=json(trial,'vendor/combat-lab/data/capture/showcase/veuve-jaune.capture-creature-transfer-v1.json').draft;
 assert.equal(creature.id,'veuve-jaune');
 for(const [slot,id] of [
  ['movement','pack:capture:creature-veuve-jaune-movement-opponent-5-20261125'],
  ['movementBack','pack:capture:creature-veuve-jaune-movement-player-6-20261125'],
  ['rangedAttack','pack:capture:creature-veuve-jaune-attack-opponent-6-20261125'],
  ['rangedAttackBack','pack:capture:creature-veuve-jaune-attack-player-9-20261125']
 ])assert.equal(creature.presentation.visual[slot].assetId,id);
 assert.deepEqual(creature.presentation.visual.rangedAttackPlacement.back,{x:0,y:-20});
 assert.equal(creature.combat.maxHp,110);
});

test('85 certified Genesis decor WebPs ship once with their exact native definitions',()=>{
 const owner='vendor/exploration-lab/';
 const manifestPath='assets/exploration/objects/manifest.genesis-decor-20261125.json';
 const raw=read(trial,owner+manifestPath);
 assert.equal(crypto.createHash('sha1').update('blob '+raw.length+String.fromCharCode(0)).update(raw).digest('hex'),'7da7dc825f189df7e82cbf50952b1a1ca1862f62');
 const m=JSON.parse(raw);
 assert.equal(m.assetCount,85);assert.equal(m.sourceCount,77);assert.equal(m.bytes,4298742);
 assert.equal(m.assets.length,85);
 assert.equal(new Set(m.assets.map(x=>x.sha256)).size,85);
 assert.equal(new Set(m.assets.map(x=>x.assetId)).size,85);
 assert.equal(m.assets.filter(x=>x.traversable).length,32);
 const registry=read(trial,owner+'src/objects/object-definition-catalog.js').toString('utf8');
 const adapter=read(trial,owner+'src/assets/world-object-asset-adapter.js').toString('utf8');
 for(const rec of m.assets){
  const bytes=read(trial,owner+rec.file);
  assert.equal(bytes.length,rec.bytes,rec.file);
  assert.equal(sha256(bytes),rec.sha256,rec.file);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(registry.includes(rec.definitionId),rec.definitionId);
  assert.ok(adapter.includes(rec.assetId)&&adapter.includes(rec.file),rec.assetId);
  assert.equal(fs.existsSync(path.join(trial,rec.file)),false,'no parallel decor copy');
  assert.equal(fs.existsSync(path.join(site,rec.file)),false,'no root decor copy');
  assert.equal(fs.existsSync(path.join(trial,owner+rec.archive)),false,'source archives excluded');
  assert.equal(fs.existsSync(path.join(site,rec.archive)),false);
 }
});


test('World Builder quota fix ships exact native storage owners',()=>{
 const owner='vendor/exploration-lab/';
 for(const [file,expected] of [["src/storage/world-document-web-storage-codec-v1.js","959dc6461a6d6d96ea38f009a2f4c810d413f2d2"],["src/builder/world-assembler-handoff.js","6964ad0d1c18c89b25f61485f66446335b0c605e"],["src/builder/exploration-world-document-library-v1.js","cc38d9c7a452a3ad07fefd91287ed6b2ddf96df0"],["src/storage/world-document-release-access-v1.js","cb9e02eb58af68245cc8c472a8d059093405df50"],["src/storage/world-document-indexeddb-store-v1.js","2d006661573225b5068ed3f00bd196de03bafded"],["src/storage/world-document-transactional-owner-v1.js","31d75b018cd04e56fdb070faa881aca4f873e11e"]]){
  const bytes=read(trial,owner+file);
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),expected,file);
 }
});

// Mandatory physical gate for this certified release.
test('approved water/lava atlases travel once through the canonical Exploration owner',()=>{
 assert.equal(explorationSha,certifiedEncouragerExplorationSha);
 const owner='vendor/exploration-lab/';
 const dir='assets/exploration/materials/forest/water/animated/';
 const sizes={eau_bleue_profonde:740465,eau_turquoise:971091,eau_riviere:650338,eau_marais:649825,lave:1000934};
 let sum=0;
 assert.deepEqual(fs.readdirSync(path.join(trial,owner+dir)).sort(),Object.keys(sizes).map(x=>x+'.png').sort());
 for(const [name,size] of Object.entries(sizes)){
  const b=read(trial,owner+dir+name+'.png');
  assert.equal(b.length,size);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(b.readUInt32BE(16),1008);assert.equal(b.readUInt32BE(20),756);sum+=b.length;
  assert.equal(fs.existsSync(path.join(trial,dir,name+'.png')),false);
 }
 assert.equal(sum,4012653);
 for(const base of [site,trial,path.join(trial,owner)])
  assert.equal(fs.existsSync(path.join(base,'Genesis_textures_animees_eau_lave.zip')),false);
 const html=read(trial,owner+'sculpt-lab.html').toString('utf8');
 assert.match(html,/value="water\.lava"/);assert.match(html,/id="water-fps"/);assert.match(html,/id="water-foam"/);
 const sprites=read(trial,owner+'src/render/animated-surface-sprites-v1.js').toString('utf8');
 assert.match(sprites,/loadAnimatedSurfaceAtlas/);
});

// Byte-exact replacement of the 48 canonical walking frames from #565.
test('green hero walk frames are the exact certified Exploration blobs, without author archive duplication',()=>{
 const owner='vendor/exploration-lab/';
 const expected={
  "assets/exploration/actors/official/02_heros_vert/frames/E/00.png": "634f800c7517bcc7e5cf5a2ab08ea4c698fc23eb",
  "assets/exploration/actors/official/02_heros_vert/frames/E/01.png": "b49642d62056fdb227c4f0546e56490d086d0c55",
  "assets/exploration/actors/official/02_heros_vert/frames/E/02.png": "ab479e214694bcd5a7e029777cc888a9bd108c7a",
  "assets/exploration/actors/official/02_heros_vert/frames/E/03.png": "ce68a91f05830d2028f68d143db4feb992030fad",
  "assets/exploration/actors/official/02_heros_vert/frames/E/04.png": "8c354e4a49052237668b8972f7b10edbfc5518f1",
  "assets/exploration/actors/official/02_heros_vert/frames/E/05.png": "ee0d5220ccbab0ffbc503f3621e5887600a5e244",
  "assets/exploration/actors/official/02_heros_vert/frames/N/00.png": "bbb79f2af544263625e28faefe83ce68d7bdc300",
  "assets/exploration/actors/official/02_heros_vert/frames/N/01.png": "f60b8386cbd62ae1eb85c04fbf8f866ca1e71146",
  "assets/exploration/actors/official/02_heros_vert/frames/N/02.png": "ab5e07eec42b257b7dd9d6fa3893fce00952b5c6",
  "assets/exploration/actors/official/02_heros_vert/frames/N/03.png": "a29b6452e90c42fdde8eba54754e6884c003dae3",
  "assets/exploration/actors/official/02_heros_vert/frames/N/04.png": "52e199761bc14a5a9cd12a86512f778e1ca81e1b",
  "assets/exploration/actors/official/02_heros_vert/frames/N/05.png": "2e5a181e30e20001f004a00a72376643aba92ebd",
  "assets/exploration/actors/official/02_heros_vert/frames/NE/00.png": "5cf21e8e2f1b89d274d4d56337326bf558af9e9d",
  "assets/exploration/actors/official/02_heros_vert/frames/NE/01.png": "1670e5fd6e155d7e30c6ac400abf1cd611517104",
  "assets/exploration/actors/official/02_heros_vert/frames/NE/02.png": "8f0c686ef70258c19be5143171ee6d812bec0ab9",
  "assets/exploration/actors/official/02_heros_vert/frames/NE/03.png": "97bb9db76c3dacae888226c71d30634bae4ca578",
  "assets/exploration/actors/official/02_heros_vert/frames/NE/04.png": "827b4e8c1b16225b7560afb0a43eaa8106314350",
  "assets/exploration/actors/official/02_heros_vert/frames/NE/05.png": "f7ce4733b49d7d001398bad7898d40ea11e09d56",
  "assets/exploration/actors/official/02_heros_vert/frames/NW/00.png": "111a6bf0893770463737116a0536e7c7c4d09dad",
  "assets/exploration/actors/official/02_heros_vert/frames/NW/01.png": "4584f91481e31bc300a40c82bbdcab9a827150cf",
  "assets/exploration/actors/official/02_heros_vert/frames/NW/02.png": "621fa1d63b5369fae5888485324fe06ee7f117bf",
  "assets/exploration/actors/official/02_heros_vert/frames/NW/03.png": "a5129e1bfba5e3a13f70aff16e71f8503f1adf02",
  "assets/exploration/actors/official/02_heros_vert/frames/NW/04.png": "c2af881fc889fc4a42619881c783d9740c86086e",
  "assets/exploration/actors/official/02_heros_vert/frames/NW/05.png": "e131191af7cd74ff7abfe8c1dca3905248f21f1c",
  "assets/exploration/actors/official/02_heros_vert/frames/S/00.png": "eddce64b56703eb7149270a18349a48a1f50172c",
  "assets/exploration/actors/official/02_heros_vert/frames/S/01.png": "24cfbe29c8905192696a8b32eadd04fb68dc6f51",
  "assets/exploration/actors/official/02_heros_vert/frames/S/02.png": "312487c3ee0430e0bd13c8a585fcff1a19c4292b",
  "assets/exploration/actors/official/02_heros_vert/frames/S/03.png": "e8d9281615fceaa1c8e406864ff38fd8cd53032c",
  "assets/exploration/actors/official/02_heros_vert/frames/S/04.png": "72a223b1b7d552e1d3a960d1fe28f08ed1f8b9cb",
  "assets/exploration/actors/official/02_heros_vert/frames/S/05.png": "18aa1ac60ca9fea482e5f913299e3e61692cd114",
  "assets/exploration/actors/official/02_heros_vert/frames/SE/00.png": "e1257d5dc2d8fa5ca18dfb5bb74bdb5c79775506",
  "assets/exploration/actors/official/02_heros_vert/frames/SE/01.png": "126d53f4c7029090373f48ce9ca203e012124219",
  "assets/exploration/actors/official/02_heros_vert/frames/SE/02.png": "a5866d1c661f3770ec8923c9041290e40da0cb91",
  "assets/exploration/actors/official/02_heros_vert/frames/SE/03.png": "aad173987dc7956aab4f3d70ffcfe44bcad50ac4",
  "assets/exploration/actors/official/02_heros_vert/frames/SE/04.png": "5b2d05ce7b4f4ab1f8ee3367d38c647b3164e109",
  "assets/exploration/actors/official/02_heros_vert/frames/SE/05.png": "fb4964c11b5e9f01cab7743e4ed7f84dfb818951",
  "assets/exploration/actors/official/02_heros_vert/frames/SW/00.png": "c4e51577994c4d873c96200426c370e86a233e41",
  "assets/exploration/actors/official/02_heros_vert/frames/SW/01.png": "b565e9abe2e75348b6471a646b5f77bd46b8f624",
  "assets/exploration/actors/official/02_heros_vert/frames/SW/02.png": "f1ac16a6675a062292cd208f246645a165653c39",
  "assets/exploration/actors/official/02_heros_vert/frames/SW/03.png": "9e2a297526aec5c437631ac070b36e6aaf4a47b5",
  "assets/exploration/actors/official/02_heros_vert/frames/SW/04.png": "af90c7b11feadf9fc293da0979cf9150b92c6211",
  "assets/exploration/actors/official/02_heros_vert/frames/SW/05.png": "e9afc9de5f7c9fa152351ea8597ed95a5d6d51ed",
  "assets/exploration/actors/official/02_heros_vert/frames/W/00.png": "b4fa816b4aed1658e89e54faba00794c018b8f8d",
  "assets/exploration/actors/official/02_heros_vert/frames/W/01.png": "2019cc64cd4a66df24ecaeb50e459ccf5e3fcf9c",
  "assets/exploration/actors/official/02_heros_vert/frames/W/02.png": "0319407556b07ba499a4f642ec240a31e236d2c9",
  "assets/exploration/actors/official/02_heros_vert/frames/W/03.png": "090f1f362685591e676267fbb6047b2466e0da2b",
  "assets/exploration/actors/official/02_heros_vert/frames/W/04.png": "72d21f94a93b142c716a8960a18007866ee7fe5a",
  "assets/exploration/actors/official/02_heros_vert/frames/W/05.png": "e3b0e7aed561807af1eed48fc5d1665932cb7504"
};
 assert.equal(Object.keys(expected).length,48);
 for(const [rel,hash] of Object.entries(expected)){
  const b=read(trial,owner+rel);
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a',rel);
  assert.equal(b.readUInt32BE(16),128,rel);assert.equal(b.readUInt32BE(20),160,rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),hash,rel);
  assert.equal(fs.existsSync(path.join(trial,rel)),false,rel);
 }
 for(const root of [site,trial,path.join(trial,owner)])assert.equal(fs.existsSync(path.join(root,'GenSRPG_heros_vert_complet_test_jeu.zip')),false);
});

test('PWA adopts the single durable WorldDocument owner and native graphical library',()=>{
 const owner='vendor/exploration-lab/';
 const access=read(trial,owner+'src/storage/world-document-release-access-v1.js').toString('utf8');
 const capture=read(trial,'assets/gensrpg/capture-v2/world-native-access-v1.mjs').toString('utf8');
 assert.match(access,/WORLD_DOCUMENT_RELEASE_OWNER_V1='indexeddb'/);
 assert.match(capture,/access\?\.durable!==true/);
 assert.doesNotMatch(capture,/readWorldAssemblerDraft|contract==='legacy'/);
 for(const rel of ['src/assets/sculpt-graphic-catalog-v1.js','src/assets/graphic-library-import-v1.js','src/assets/graphic-library-backup-v1.js','src/objects/object-library-picker-v1.js'])required(trial,owner+rel);
 for(const base of [site,trial,path.join(trial,owner)])assert.equal(fs.existsSync(path.join(base,'Genesis_Bordures_Routes_v1.zip')),false);
});


test('all fourteen certified road border WebP files travel once through native Exploration',()=>{
 const owner='vendor/exploration-lab/',dir='assets/exploration/materials/road-borders/';
 const names=[...['naturelle','cailloux','pierre_taillee','beton','bois','neige'].map(n=>'bandes/bordure_'+n+'.webp'),...Array.from({length:8},(_,i)=>'sprites_cailloux/caillou_'+String(i+1).padStart(2,'0')+'.webp')];
 let sum=0;for(const name of names){const b=read(trial,owner+dir+name);assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,16).toString(),'WEBPVP8L');sum+=b.length;assert.equal(fs.existsSync(path.join(trial,dir,name)),false);}
 assert.equal(sum,415644);
 for(const base of [site,trial,path.join(trial,owner)])assert.equal(fs.existsSync(path.join(base,'Genesis_Bordures_Routes_v1.zip')),false);
 for(const name of ['road-border-renderer-v1.js','road-border-contour-v3.js'])required(trial,owner+'src/render/'+name);
});

// Native immutable revision owners transported exactly; no separate Capture world writer.
test('certified PWA ships native immutable revision owners byte-for-byte',()=>{
 for(const [file,expected] of [["src/play/exploration-play-world-resolution-v1.js","3103ffe476c9e1860364a3839cdad0ee1060abc0"],["src/storage/play-world-revision-archive-v1.js","3292fbcc45b019dbb02f47aea384d8f403ec7380"],["src/storage/world-document-authoring-access-v1.js","650e7e990e1c5ac597b26b4f6ad28d220e3ed09d"],["src/sculpt-lab-main.js","f62f5dd681a8225113e19b032153f376a9033777"]]){
  const bytes=read(trial,'vendor/exploration-lab/'+file);
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),expected,file);
 }
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 assert.match(app,/resolveCaptureSoloPlayWorldV1/);
});

test('PWA transports exact native object interaction owners and transaction receipt, without a second runtime',()=>{
 const provenance=json(trial,'release-provenance.v1.json');
 // The release is always bound to the exact approved candidate; object owner blobs below remain immutable.
 assert.equal(provenance.source.commit,previewSha);
 assert.equal(provenance.exploration.sha,certifiedEncouragerExplorationSha);
 assert.equal(provenance.explorationSouthRenderer.officialBlobSha,'5f64cd273109d307ec14fc9ea469c06b0180cae1');
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.exploration.certifiedCiRun,51590236699);
 for(const [file,expected] of [
  ['vendor/exploration-lab/sculpt-lab.html','1120c6e6b7ffe0022b73f9adf3b744c1527809ee'],
  ['vendor/exploration-lab/src/play/sculpt-object-interaction-runtime-v1.js','f9c35578602436f7e35e0ac8c5cdf773e202123e'],
  ['vendor/exploration-lab/src/ui/sculpt-object-interaction-controls-v1.js','862b52667d7b69bcef64eed7bf23f9c2c5d5ffb9'],
  ['vendor/exploration-lab/src/world/world-object-interaction-v1.js','fa34d451e704feb7c24d4d8f54bb909c2f8ff26a'],
  ['assets/gensrpg/capture-v2/adventure-app-v1.mjs','cf9c24eee50ad0ba7f2404446a7bd978c6527ff6'],
  ['assets/gensrpg/capture-v2/adventure-contract-v1.mjs','5e23441413b583d74ba38bd768a6b8d0ed69bc14'],
  ['assets/gensrpg/capture-v2/adventure-object-interaction-v1.mjs','8272a99c1241c03c8b7c7f6524f60163ca17fab9']
 ]){
  const b=read(trial,file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
});

test('PWA ships the certified wet object and native city module owners without copying artwork',()=>{
 for(const [file,expected] of [
  ['src/world/sculpt-scene-preview.js','98ab5233ba8e6317d808ab550988720a03220662'],
  ['src/render/sculpt-object-picking.js','02c99e0e2ebd76240c9644db32bb338d462d69bf'],
  ['src/materials/road-border-catalog-v1.js','652d1e2097e38f2a4a93a16cf15944bb21891686'],
  ['src/render/road-border-renderer-v1.js','d940031cf4769d5d6874b2b529613e0d9bf65b3f']
 ]){
  const b=read(trial,'vendor/exploration-lab/'+file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
 const catalog=read(trial,'vendor/exploration-lab/src/materials/road-border-catalog-v1.js').toString('utf8');
 assert.match(catalog,/road-border\.bordure_ville_module_droit/);
 assert.ok(read(trial,'vendor/exploration-lab/assets/exploration/objects/city/bordures_modules/bordure_droite_horizontale.webp').length>0);
});

test('the 2.5D / 3D choice ships in the adventure menu and in the universe Creator',()=>{
 const base='assets/gensrpg/capture-v2/';
 const html=read(trial,base+'adventure.html').toString('utf8');
 assert.match(html,/id="adventure-menu-view3d"/);
 assert.match(html,/id="adventure-menu-trees3d"/);
 assert.match(read(trial,base+'shell-creator-presentation-v1.mjs').toString('utf8'),/renderCaptureViewDefaultV1/);
 assert.match(read(trial,base+'shell-view-default-v1.mjs').toString('utf8'),/exploration-render-settings-v1\.js/);
 assert.match(read(trial,'vendor/exploration-lab/src/world/exploration-render-settings-v1.js').toString('utf8'),/writeExplorationUniverseRenderV1/);
 assert.ok(read(trial,'vendor/exploration-lab/src/render3d/exploration-3d-rocks-v1.js').length>1000);
});

// Verify the exact transported camera owners, not a reconstruction.
test('certified per-adventure camera limit and independent Encourager settings are shipped',()=>{
 for(const [file,expected] of [
  ['vendor/exploration-lab/src/render/sculpt-camera-projection.js','fc0bc5d07c6be2d472310c6dcc52279caf3f946b'],
  ['vendor/exploration-lab/src/play/exploration-creator-camera-v1.js','f35584815ca2d28a36780db8d0cafdae96c154f4'],
  ['assets/gensrpg/capture-v2/adventure.html','3d616b4cb3c733b06169d8982d9c06e500402855']
 ]){
  const b=read(trial,file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
 const html=read(trial,'assets/gensrpg/capture-v2/adventure.html').toString('utf8');
 assert.match(html,/id="adventure-encourage-panel"/);
 assert.match(html,/id="adventure-camera-max-dezoom"/);
});


test('safe portal transition ships native owner byte-for-byte',()=>{
 for(const [file,expected] of [['src/sculpt-lab-main.js','f62f5dd681a8225113e19b032153f376a9033777'],['src/play/sculpt-play-visual-readiness-v1.js','0b9b0230794542ddaeb7270acf9426bcc6b8b7ef']]){
  const b=read(trial,'vendor/exploration-lab/'+file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
 const main=read(trial,'vendor/exploration-lab/src/sculpt-lab-main.js').toString('utf8');
 assert.match(main,/await withSculptReadinessDeadlineV1\(awaitSculptPlayArtReady\)/);
 assert.match(main,/if\(sculptPortalLoading&&!explicit\)return false/);
});


test('Alpha official bytes and fog native owners are transported without a second world writer',()=>{
 const owner='vendor/exploration-lab/';
 for(const [rel,blob] of [
 ['src/render/sculpt-world-lighting-v1.js','ea969305b7154741b4d7eaf3de46f822830ae54c'],
 ['src/world/world-lighting-v1.js','f85053f689bdc4e9478f6ed61980e77fb16768a2'],
 ['src/storage/world-document-release-access-v1.js','cb9e02eb58af68245cc8c472a8d059093405df50'],
 ['src/storage/official-world-showcase-v1.js','55dbe899a7dfbeff7c2dbf16e4c9e11698419ead'],
 ['assets/worlds/monde-alpha.release.v1.json','b2177a5a1a295a91689e232734ff6f7ac15960a1']]){
  const b=read(trial,owner+rel);assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),blob,rel);
 }
 const manifest=json(trial,owner+'assets/worlds/monde-alpha.release.v1.json');
 const world=read(trial,owner+'assets/worlds/Monde_alpha.world.json');
 assert.equal(manifest.id,'Monde_alpha');assert.equal(world.length,3870925);
 assert.equal(sha256(world),'23d47d8006e8e09c8b7157cc5ab16ff61625fc32626fda933d67a89818592234');
 assert.equal(sha256(world),manifest.sha256);
 const doc=JSON.parse(world.toString('utf8'));
 assert.equal(doc.areas.length,9);assert.equal(doc.portals.length,14);
 assert.equal(doc.areas.reduce((n,a)=>n+a.objects.length,0),1138);
 assert.ok(read(trial,owner+'sculpt-lab.html').includes('world-fog-enabled'));
 assert.equal(fs.existsSync(path.join(trial,'assets/worlds/Monde_alpha.world.json')),false);
});


test('PWA ships the four combined Exploration corrections byte-identically from the official owner',()=>{
 const owner='vendor/exploration-lab/';
 for(const [rel,expected] of [
  ['src/core/sculpt-native-contact-library-v1.js','74dc40bc373f5d26ee0a924826c31058a71f0c75'],
  ['src/core/world-object-contact-mask-v1.js','633ed293a4af1b798268f9a252940434375bdebb'],
  ['src/assets/sculpt-contact-import-v1.js','5b70369e972144a2f0456bccfec41f8e46b5547a'],
  ['src/world/world-object-placement-model.js','ae5c80043cb48d1de3ae00cc06a75c5d318d28b6'],
  ['src/render/sculpt-local-hero-occlusion-v1.js','ad6c0b7cb66c5c44be27dae283e1681853b1cad9'],
  ['src/core/sculpt-navigation-collision.js','60e567c1de7ef3841e822ea6c20cc363bf3430e8'],
  ['src/render/world-object-depth-v1.js','1a4a5e756dcbf18088927bd6d56821587c58db6a'],
  ['src/sculpt-lab-main.js','f62f5dd681a8225113e19b032153f376a9033777']
 ]){
  const b=read(trial,owner+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const manifestText=read(trial,owner+'src/core/sculpt-native-contact-library-v1.js').toString('utf8');
 const manifest=JSON.parse(manifestText.slice(manifestText.indexOf(' = ')+3).trim().replace(/;$/,''));
 assert.equal(manifest.eligible,314);
 assert.equal(Object.keys(manifest.profiles).length,314);
 assert.deepEqual(manifest.fallback,[]);
});


test('PWA ships the certified owned-stat projection, sheet and view from #727',()=>{
 for(const [file,expected] of [
  ['adventure-hp-projection-v1.mjs','9f246cebfe90a45fc29a6ad54e6261ebe4139b17'],
  ['adventure-play-sheet-v1.mjs','8c8dd9170f02b1757b7e12173e2994fccba44e87'],
  ['adventure-play-sheet-view-v1.mjs','f8929b485e9c0de61c8fd280dc3549e76d11cbda']
 ]){
  const b=read(trial,'assets/gensrpg/capture-v2/'+file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
});

 test('certified object defaults and personal import UI ship exactly from Exploration #619',()=>{
 const owner='vendor/exploration-lab/';
 for(const [rel,expected] of [
 ['src/objects/object-definition-catalog.js','08c1201b8aa4dbecba3c64e5d17284fe2a8a0c53'],
 ['src/objects/object-library-taxonomy.js','00e71ca127cca8a4d9c83be3727479fd81f0a6b6'],
 ['src/assets/graphic-library-import-v1.js','26f582c7c70952cac39cf8dcd083a73fc039fc80'],
 ['src/assets/sculpt-graphic-import-controls-v1.js','8ad8b2dcb90053188e68edd48b9b67ba20b4d0da']]){
  const b=read(trial,owner+rel);assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const raw=read(trial,owner+'src/core/sculpt-native-contact-library-v1.js').toString('utf8');
 const manifest=JSON.parse(raw.slice(raw.indexOf(' = ')+3).trim().replace(/;$/,''));
 for(const lamp of ['courbe','cyan','droit','rond'])assert.ok(manifest.profiles['object.decor.city.lampadaire_'+lamp+'.01']?.contactMask?.rows.length);
 });

 test('certified native NPC readiness owners travel byte-for-byte in the PWA',()=>{
 for(const [rel,expected] of [['src/sculpt-lab-main.js','f62f5dd681a8225113e19b032153f376a9033777'],['src/actors/npc-wander-runtime-v1.js','ee98637e9aeb9cc6f3af86514069557d663ddd0e']]){
  const b=read(trial,'vendor/exploration-lab/'+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 });


test('PWA ships exact Combat-owned skill and resistance projection #407 and its certified Capture presentation',()=>{
 for(const [file,expected] of [
  ['vendor/combat-lab/src/ui/capture-owned-combat-preview-v1.js','35b83da668b61bd3eb621f54bd0b2b5eaed27923'],
  ['vendor/combat-lab/src/ui/capture-skill-explanation-v1.js','14c5087f3143415ad4d46f25ca31b2657736038a'],
  ['vendor/combat-lab/src/ui/capture-bestiary-cards-v1.js','b651d549f17d5dda321efb49fa7faf5ed4b0b735'],
  ['assets/gensrpg/capture-v2/adventure-style-v1.css','fc41430ad28f9ca185fa7cb199d8e45127a7111c'],
  ['assets/gensrpg/capture-v2/adventure-sheet-visual-v1.mjs','3946b44ae9d064bcd688805b95be446c8362d35e']
 ]){
  const b=read(trial,file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 assert.match(app,/captureBestiaryCardsV1\(\{\.\.\.input,ownedActor:actor\}\)/);
});


test('PWA ships the certified unified creature sheet and persisted permanent-loss message',()=>{
 const rel='assets/gensrpg/capture-v2/';
 const result=read(trial,rel+'adventure-result-presentation-v1.mjs');
 assert.equal(crypto.createHash('sha1').update('blob '+result.length+String.fromCharCode(0)).update(result).digest('hex'),'42d444e202ae19796a7a2e54d99da6b9775caf8d');
 const html=read(trial,rel+'adventure.html').toString('utf8');
 const view=read(trial,rel+'adventure-play-sheet-view-v1.mjs').toString('utf8');
 assert.match(html,/id="adventure-result-losses"[^>]+role="alert"/);
 assert.doesNotMatch(html,/data-adventure-sheet-tab="stats"/);
 assert.match(view,/card\.append\(statGrid\(c\.stats,\{\s*availablePoints:c\.availablePoints,\s*onAllocate\s*\}\)\)/);
 assert.match(result.toString('utf8'),/saved\.permanentLosses/);
});

test('native combat bridge authorizes only the immutable Adventure world, from certified Exploration #622',()=>{
 const bytes=read(trial,'vendor/exploration-lab/combat-preview/examples/dom-demo/exploration-encounter.js');
 const bridge=bytes.toString('utf8');
 // The packaged bridge may be transformed by the canonical assembly for
 // official asset paths. Assert its actual session resolution and guard.
 const fn=bridge.slice(bridge.indexOf('async function readAdventureCombatParty('),bridge.indexOf('async function launch()'));
 assert.match(fn,/const world=await resolveScopedPlayWorldV1\(/);
 assert.match(fn,/storage,legacyStorage:window\.localStorage,universeId,sessionId:encounterSessionId/);
 assert.doesNotMatch(fn,/readDraft|loadCandidates|openWorldDocumentReleaseAccessV1/);
 assert.match(fn,/worldId:world\.id/);
 assert.match(fn,/readScopedAdventurePublishedEncountersV1\(context\)/);
 assert.match(fn,/party\.partyRef!==handoff\.snapshot\.player\.partyRef\|\|party\.active\.hp===0/);
});


// Native passage owners are transported byte-for-byte, never duplicated in Capture.
test('PWA ships native passage owners, map occlusion and visual-only atelier',()=>{
 for(const [rel,expected] of [["sculpt-lab.html","1120c6e6b7ffe0022b73f9adf3b744c1527809ee"],["src/sculpt-lab-main.js","f62f5dd681a8225113e19b032153f376a9033777"],["src/core/sculpt-navigation-collision.js","60e567c1de7ef3841e822ea6c20cc363bf3430e8"],["src/core/sculpt-object-passage-mask-v1.js","ae378a1c21cf698d562fddcf5cdf396993396c66"],["src/core/sculpt-stair-traversal.js","82d97ad60ea988994c3be448ce311e840bd369aa"],["src/ui/sculpt-object-passage-controls-v1.js","fe90aed9cf8fc0d175ea25dbc80bfb564cd0d685"],["src/objects/object-passage-model-library-v1.js","20dcff8602c3fb949ee6bfc1837d83dfffee92a6"],["src/objects/object-passage-model-library-controls-v1.js","1e427ab36b3bc338f2188a3360f64245d0806bd2"],["src/storage/object-library-layout-store-v1.js","555872ffe4be57c39ac488acf33a1a3913e82b32"],["src/world/sculpt-scene-preview.js","98ab5233ba8e6317d808ab550988720a03220662"]]){
  const bytes=read(trial,'vendor/exploration-lab/'+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),expected,rel);
 }
 // The original bridge is relocated by the single canonical assembly.
 const originalBridge=read(path.join(root,'preview-exploration-lab'),'integration/combat-bridge/exploration-encounter.js');
 assert.equal(crypto.createHash('sha1').update('blob '+originalBridge.length+String.fromCharCode(0)).update(originalBridge).digest('hex'),'84c68a2a13d22eee019f6dde21628caad8510401');
 const shippedBridge=read(trial,'vendor/exploration-lab/combat-preview/examples/dom-demo/exploration-encounter.js').toString('utf8');
 assert.match(shippedBridge,/projectAdventureCombatMembersV1/);
 assert.match(shippedBridge,/readScopedAdventurePublishedEncountersV1/);
 assert.equal(shippedBridge,originalBridge.toString('utf8'),'native bridge transported without modification');
 assert.match(shippedBridge,/createPersonalArenaCatalogV1/);
 assert.match(shippedBridge,/applyNativeArenaPresentationAnchorsV1/);
 required(trial,'vendor/exploration-lab/src/encounters/combat-arena-presentation-bridge-v1.js');
 required(trial,'vendor/exploration-lab/combat-preview/src/assets/arena-ground-anchors-v1.js');
 assert.match(shippedBridge,/personalArenaCatalog\?\.dispose\(\)/);
 const html=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
 assert.doesNotMatch(html,/id="object-passage-(profile|model-library)"/);
 const panel=html.slice(html.indexOf('id="navigation-zones-tools"'));
 for(const id of ['nav-zone-block','nav-zone-allow','nav-zone-occlusion','nav-zone-occlusion-erase'])assert.ok(panel.includes('id="'+id+'"'),id);
 const source=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(source.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 assert.equal(source.exploration.certifiedCiRun,51590236699);
 assert.equal(source.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
});


test('PWA ships the certified native 60 second portal readiness deadline',()=>{
 const bytes=read(trial,'vendor/exploration-lab/src/play/sculpt-play-visual-readiness-v1.js');
 assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),'0b9b0230794542ddaeb7270acf9426bcc6b8b7ef');
 assert.match(bytes.toString('utf8'),/timeoutMs=60000/);
});


test('Carglasse face, back and icon resolve to the three corrected 512 RGBA files in the one public library',()=>{
 const library='vendor/exploration-lab/capture-assets/';
 const catalog=json(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 for(const [role,side,digest] of [
  ['opponent','face','cf739d94d2366f2c4867d43e2ad6b202ccdc3002b3b93ac38f253a47e72cdf04'],
  ['player','dos','ba977f6eed738cb6ff38c8fc15f7b37bfa3198c41e5d4d7c65ad06008d88800c'],
  ['icon','icone','72ee8ed771de7f26f04724d0174d407de45e9170fb6896cda1b4e0e03851f9a6']
 ]){
  const matches=catalog.assets.filter(x=>x.id==='pack:capture:creature-carglasse-'+role+'-01');
  assert.equal(matches.length,1);
  assert.equal(matches[0].resource.file,'capture/creatures/carglasse/runtime/carglasse_'+side+'.png');
  const png=read(trial,library+'assets/library/'+matches[0].resource.file);
  assert.equal(png.readUInt32BE(16),512);
  assert.equal(png.readUInt32BE(20),512);
  assert.equal(png[25],6);
  assert.equal(sha256(png),digest,'corrected Carglasse '+side+' must be staged byte-identical');
 }
});


test('PWA ships the certified immediate Encourager decision and irreversible loss receipt from its unique owners',()=>{
 for(const [rel,expected] of [
  ['vendor/combat-lab/src/core/combat/roster-session.js','9dd8cb442bf0693064b15b2d6d95a4842a976b0b'],
  ['vendor/combat-lab/src/ui/combat-2v2-test-ui.js','c3f72c6d1f79414db2330ea5ecd24db0a2fc477e'],
  ['vendor/combat-lab/src/ui/capture-combat-roster-controller-v1.js','16b13b91f2c7d301d983d3c2a498b26618990d91'],
  ['vendor/exploration-lab/src/encounters/capture-combat-result-contract.js','80a58a403a5922c3df6e2209d147436373b74038'],
  ['assets/gensrpg/capture-v2/adventure-contract-v1.mjs','5e23441413b583d74ba38bd768a6b8d0ed69bc14']
 ]){
  const b=read(trial,rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const ui=read(trial,'vendor/combat-lab/src/ui/combat-2v2-test-ui.js').toString('utf8');
 assert.match(ui,/data-combat-encourage-loss-dialog/);
 assert.match(ui,/Risque immédiat de mort définitive/);
 const contract=read(trial,'assets/gensrpg/capture-v2/adventure-contract-v1.mjs').toString('utf8');
 assert.match(contract,/fighter\.encourageRiskResolved===true/);
 assert.match(contract,/risk=fighter\.permanentLoss\.riskPercent/);
});


test('PWA ships the certified native building Z -30 default without changing explicit placement overrides',()=>{
 const model=read(trial,'vendor/exploration-lab/src/world/world-object-placement-model.js').toString('utf8');
 assert.ok(model.includes("definition?.kind==='building'?-30:['bridge','stairs'].includes(definition?.kind)?-15:0"));
 assert.ok(model.includes('explicitZ&&(z!==0||defaultZ!==0||!definition)'));
});


test('PWA ships exact canonical map occlusion model and independent hero clip',()=>{
 for(const [rel,expected] of [['src/world/sculpt-height-model.js','b32698ecc9ac15bed3593986607430cf599d9ed5'],['src/render/sculpt-local-hero-occlusion-v1.js','ad6c0b7cb66c5c44be27dae283e1681853b1cad9']]){
  const b=read(trial,'vendor/exploration-lab/'+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const model=read(trial,'vendor/exploration-lab/src/world/sculpt-height-model.js').toString('utf8');
 assert.match(model,/export function applySculptOcclusionStroke/);
 assert.match(model,/occlusionCells/);
});

test('published editors include the current NPC library, music catalog and nine recordings',()=>{
 const editors = [
  ['vendor/exploration-lab/src/actors/npc-visual-library-v1.js','1e1804ffd400f7f64882f362319c705a612f441c'],
  ['vendor/exploration-lab/combat-preview/src/assets/soundtrack-starter-catalog-v1.js','6f641011e9759300d4c2fab79f9494a4dafd21a1']
 ];
 for (const [file,expected] of editors) {
  const data = read(trial,file);
  assert.equal(crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),expected,file);
 }
 const recordings = [
  ['exploration-05.mp3','b76dee447f05d5a6c5fb6b2f1b52cecc4004ac3d6ecb0ab649044a1cd75b4360'],
  ['exploration-06.mp3','160be860c34a63ecb6cee0f19c1182157ba8c5c008bcbb8592b101e9fc095c08'],
  ['exploration-07.mp3','5f16eb51eef00104f9cf8e993810616eb390e8831578dc5d033419daa7dbaedf'],
  ['exploration-08.mp3','fff9c93efeec3940a09472123e4295fa0ad074c8419710b29d9c6af0c6f3990f'],
  ['exploration-09.mp3','20b39862dd768060928886c21135f0edda8236953a091ee85bb9f9a1a1d49d84'],
  ['exploration-10.mp3','930410fb84fc1613d5336471d3ad67fb9908ea9102b78efa3e9a735f24967ef6'],
  ['exploration-11.mp3','931fa2abd6fa5d5e37cd9df97cedf84fdd2afbfe3bc2af69de26a0dadc2e3931'],
  ['exploration-12.mp3','6370f7f3be3f22e4d99860649afaede556d030afa9a083c894c3b8581dc08786'],
  ['exploration-13.mp3','f00e3cf6e230ff52924e40140cac167aaa0ef249071dc450cead192e623323bd']
 ];
 for (const [file,expected] of recordings) {
  assert.equal(sha256(read(trial,'vendor/exploration-lab/assets/runtime/audio/exploration-v1/'+file)),expected,file);
 }
});

// Certified Capture UI theme owner: no repackaging or fork of its media library.
test('PWA delivers exact certified creator theme modules and styles',()=>{
 const rel='assets/gensrpg/capture-v2/';
 for(const [name,expected] of [
 ['capture-ui-theme-v1.mjs','faff01c5d263a129474723f6533a079fdab7f1b9'],
 ['capture-ui-theme-editor-v1.mjs','96917e604b5be4f4cadb4fef48698b42246ebbbb'],
 ['shell-creator-presentation-v1.mjs','5b19ebd84431ea10bcbd8056ab13a93f1b0f010b'],
 ['shell-style-v1.css','cc6d343153ff82ed5656b23949a072a5e1ef9e0c']
 ]){
  const b=read(trial,rel+name);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,name);
 }
 assert.match(read(trial,rel+'shell-creator-presentation-v1.mjs').toString('utf8'),/renderCaptureUiThemeEditorV1/);
 assert.match(read(trial,rel+'adventure-app-v1.mjs').toString('utf8'),/createCaptureThemeMediaViewV1/);
});


test('PWA ships the certified native bridge rail and diagonal rendering owners',()=>{
 for(const [rel,expected] of [['src/render/sculpt-bridge-deck-layers.js','5de6506e9db26dcd7cb48c8d096a1a9c39d90e2f'],['src/world/world-object-model.js','ab244bd67f0521c165c0807d928baee3e1fde6c4']]){
  const b=read(trial,'vendor/exploration-lab/'+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const nav=read(trial,'vendor/exploration-lab/src/core/sculpt-navigation-collision.js').toString('utf8');
 const renderer=read(trial,'vendor/exploration-lab/src/render/sculpt-bridge-deck-layers.js').toString('utf8');
 assert.match(nav,/function nativeBridgeRailBlocked/);
 assert.match(renderer,/export function sculptBridgeDiagonalForegroundPolygon/);
});


test('PWA ships independent menu and game typography through the one theme owner',()=>{
 const rel='assets/gensrpg/capture-v2/';
 const theme=read(trial,rel+'capture-ui-theme-v1.mjs').toString('utf8');
 const editor=read(trial,rel+'capture-ui-theme-editor-v1.mjs').toString('utf8');
 const adventure=read(trial,rel+'adventure-app-v1.mjs').toString('utf8');
 assert.match(theme,/export function projectCaptureUiThemeV1/);
 assert.match(theme,/gameTypography/);
 assert.match(editor,/Taille de police des menus/);
 assert.match(editor,/Taille de police en jeu/);
 assert.match(adventure,/projectCaptureUiThemeV1\(storedTheme,'game'\)/);
 assert.match(adventure,/projectCaptureUiThemeV1\(storedTheme,'menu'\)/);
});


test('Unified PWA transports certified local encounters, arena authoring and all 46 approved Poule sprites',()=>{
 for(const [rel,expected] of [
 [
  "src/actors/official-animal-presets-v1.js",
  "24fcebf5217b10f918cd0153f00aecc1620fe122"
 ],
 [
  "src/encounters/area-encounter-local-rules.js",
  "bcb94b64856a6264a03d2bcbf47ed2e8c55b8fd0"
 ],
 [
  "src/ui/champion-arena-controls.js",
  "f054c501505f71d8b6a60c6f3b0f1f1ea9747dce"
 ],
 [
  "src/world/champion-arena.js",
  "07350dc9e3933b01f134300e267885178c7f0e59"
 ],
 [
  "assets/exploration/actors/animals/catalog.json",
  "51613b94f8bde2fdbac8ee0f9d4d394ba540205b"
 ],
 [
  "npc-editor.html",
  "e6efccd9b3b07408dd96d717875a062de3fccc17"
 ],
 [
  "src/actors/npc-editor-v1.js",
  "f5f9987a491cdfaf6244bbd9bcedae5235b8407c"
 ],
 [
  "src/actors/actor-animation-zip-import-v1.js",
  "8a42eb16cef30645d5030d8a7d5b8436814676ff"
 ],
 [
  "src/actors/user-npc-definition-v1.js",
  "52b76b10c0dd9e1746044470536afa450cc04726"
 ],
 [
  "src/encounters/encounter-controller.js",
  "1e518178df27a5a5d1baf5577363ee27ed72d8a2"
 ],
 [
  "src/encounters/sculpt-encounter-area-adapter.js",
  "d5568c45ff0e1bac4f954d015d1ea63424612fa8"
 ],
 [
  "src/world/world-area-model.js",
  "bd536a043b4edf8d806ef2d5258a4c645bdf0c0e"
 ],
 [
  "assets/exploration/actors/animals/poule/E/01.png",
  "1983b2019670d02533988b446515c4cb8ac5af18"
 ],
 [
  "assets/exploration/actors/animals/poule/E/02.png",
  "ffe64938ecc15ea893a95b59c529714684ec6dce"
 ],
 [
  "assets/exploration/actors/animals/poule/E/03.png",
  "bde49edf0cfa769af9f6f9bc529d119b6212933a"
 ],
 [
  "assets/exploration/actors/animals/poule/E/04.png",
  "668c62aca5fc895db788aac91957ad2d72600508"
 ],
 [
  "assets/exploration/actors/animals/poule/E/05.png",
  "ca0345fee13c0bfad0544d63fa1ffac9596d31b4"
 ],
 [
  "assets/exploration/actors/animals/poule/E/06.png",
  "b01a6ad9a01a4f9a6cc63d3750011787943fee36"
 ],
 [
  "assets/exploration/actors/animals/poule/N/01.png",
  "9e5e92860cf4c079866b8a449fe628c3894e9995"
 ],
 [
  "assets/exploration/actors/animals/poule/N/02.png",
  "438f31fab408659606e7005c4cf9eec686be9ec7"
 ],
 [
  "assets/exploration/actors/animals/poule/N/03.png",
  "4b6095489dc6be8bbf62c606097282e2fbc612d4"
 ],
 [
  "assets/exploration/actors/animals/poule/N/04.png",
  "22625207e18e4b19a22e02d5f6f51d14ec6f6ae1"
 ],
 [
  "assets/exploration/actors/animals/poule/N/05.png",
  "e5331b3153a27b2eeec20abd0388b674b511f735"
 ],
 [
  "assets/exploration/actors/animals/poule/N/06.png",
  "2eea5debdad967378da32d84c8238a27cb7ef216"
 ],
 [
  "assets/exploration/actors/animals/poule/NE/01.png",
  "f8b5726bf9c3ab982f32b2b82d6ddeda20adf66a"
 ],
 [
  "assets/exploration/actors/animals/poule/NE/02.png",
  "16a829dd4a7394a265be3d1d9763c806203ddcac"
 ],
 [
  "assets/exploration/actors/animals/poule/NE/03.png",
  "7daa3f116fe1474834c03d5e29e95e28dab4b407"
 ],
 [
  "assets/exploration/actors/animals/poule/NE/04.png",
  "7cb25e81b1ad37c4255914c8b82c6ff72f41b68e"
 ],
 [
  "assets/exploration/actors/animals/poule/NE/05.png",
  "b485db0e83069347f7e5ad88f1676d459083e26a"
 ],
 [
  "assets/exploration/actors/animals/poule/NE/06.png",
  "136d663fc9f15c0a06043cdf284d01e1136e88d3"
 ],
 [
  "assets/exploration/actors/animals/poule/NW/01.png",
  "2139a81d0b8b4773d7650ebe661b2a787fe549ee"
 ],
 [
  "assets/exploration/actors/animals/poule/NW/02.png",
  "3898139f306fe786b2e71d135f545ec0e4033bdf"
 ],
 [
  "assets/exploration/actors/animals/poule/NW/03.png",
  "a5b49d700103109880ebd660453aa94e33494396"
 ],
 [
  "assets/exploration/actors/animals/poule/NW/04.png",
  "18c5d8085cf776c246c097f8532727d59ebb6af2"
 ],
 [
  "assets/exploration/actors/animals/poule/NW/05.png",
  "ad0f613a96817409b0dea67517952f323b6dc35e"
 ],
 [
  "assets/exploration/actors/animals/poule/NW/06.png",
  "301491bd7f9c16b11fc1ddb2fc6e1929305dd4e6"
 ],
 [
  "assets/exploration/actors/animals/poule/S/01.png",
  "e8f3bd8372b95c2b2ba13f74fc8c21b74682869d"
 ],
 [
  "assets/exploration/actors/animals/poule/S/02.png",
  "c1d996f4ac5623fb1bb9a9bdee3c256ccdac2bf8"
 ],
 [
  "assets/exploration/actors/animals/poule/S/03.png",
  "5d392f8caa1a4f49a017390161579c7f47d49f74"
 ],
 [
  "assets/exploration/actors/animals/poule/S/04.png",
  "b14bcf33bbf30a26957e13f7312e48d2edff1960"
 ],
 [
  "assets/exploration/actors/animals/poule/S/05.png",
  "7d255b2cd2a77ccc85963ac04e8a25441da60f79"
 ],
 [
  "assets/exploration/actors/animals/poule/S/06.png",
  "9374e095dc55c87c04e0f2ab3d70f8ebda3c52c1"
 ],
 [
  "assets/exploration/actors/animals/poule/SE/01.png",
  "8fd1612f95ef8644e9b79c97c7fa413d7932c1a3"
 ],
 [
  "assets/exploration/actors/animals/poule/SE/02.png",
  "34b74a57e4b775d2d36abab92fd4bd7724f0c15f"
 ],
 [
  "assets/exploration/actors/animals/poule/SE/03.png",
  "c935aa6e2e3e203d98465d4252aa9a29bb1ae272"
 ],
 [
  "assets/exploration/actors/animals/poule/SE/04.png",
  "59d1d89103476f8e4f89f0452b5dbed50b1cce01"
 ],
 [
  "assets/exploration/actors/animals/poule/SE/05.png",
  "1fdaef0b9c7b5a8787432af2eb5dd45556eac093"
 ],
 [
  "assets/exploration/actors/animals/poule/SW/01.png",
  "8b1613c2a4fffb07b13f9221b6b054c00c3b91bd"
 ],
 [
  "assets/exploration/actors/animals/poule/SW/02.png",
  "e4825cc1515edc0453c99cdebb74b975699b4cb2"
 ],
 [
  "assets/exploration/actors/animals/poule/SW/03.png",
  "0b4afaca19495071cdf0fb24b4550a3eb4d7ec6c"
 ],
 [
  "assets/exploration/actors/animals/poule/SW/04.png",
  "80a32f1bfdc206055dec56d4daea37f09d651995"
 ],
 [
  "assets/exploration/actors/animals/poule/SW/05.png",
  "8f9508550898458d8ad05a0cc27d95e09127cd6d"
 ],
 [
  "assets/exploration/actors/animals/poule/W/01.png",
  "80fc6b20ddef0419548d117ec1952bcfa99454cc"
 ],
 [
  "assets/exploration/actors/animals/poule/W/02.png",
  "f83ec1bfe3470acb83290cf39fe2f49f9050cfa0"
 ],
 [
  "assets/exploration/actors/animals/poule/W/03.png",
  "423870a3b40c669009494e9e66bee6406256e718"
 ],
 [
  "assets/exploration/actors/animals/poule/W/04.png",
  "1c8f3ea4e21258732c776f9aa053b23704f26fe9"
 ],
 [
  "assets/exploration/actors/animals/poule/W/05.png",
  "fd331eec550e242ab4cd68f464c5811c09f2ba45"
 ],
 [
  "assets/exploration/actors/animals/poule/W/06.png",
  "ec457cba78b27b7af226356d70d98c82c06885eb"
 ]
]){
  const b=read(trial,'vendor/exploration-lab/'+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
});


test('PWA ships both trainer fragment selectors, the visual-only atelier and bank approach fix',()=>{
 const root='vendor/exploration-lab/';
 const map=read(trial,root+'sculpt-lab.html').toString('utf8');
 const npc=read(trial,root+'npc-editor.html').toString('utf8');
 const nav=read(trial,root+'src/core/sculpt-navigation-collision.js').toString('utf8');
 assert.match(map,/id="npc-fragment-item"/);
 assert.match(npc,/id="npc-fragment-choice"/);
 assert.match(map,/id="object-occlusion-atelier"/);
 for(const tool of ['canvas','save','save-model','export','import','undo','redo'])assert.ok(map.includes('data-occlusion="'+tool+'"'));
 assert.doesNotMatch(map,/data-passage="dialog"/);
 assert.match(nav,/railHalfLength/);
 for(const rel of ['src/world/world-object-occlusion-mask-v1.js','src/ui/sculpt-object-occlusion-controls-v1.js','src/objects/object-occlusion-model-library-v1.js'])required(trial,root+rel);
 const contract=read(trial,'assets/gensrpg/capture-v2/adventure-contract-v1.mjs').toString('utf8');
 assert.match(contract,/Fragment de dresseur indisponible/);
});


test('PWA ships map-specific music editor, local encounters and fixed gameplay camera',()=>{
 const dir='vendor/exploration-lab/';
 for(const [rel,expected] of [['world-assembler.html','997c321eba176d0a90ea99089c4146fbf10caf9a'],['src/builder/world-assembler-main.js','907f1540fb6799d5ee1161d6b6e3590743ab3b38']]){
  const b=read(trial,dir+rel);assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const world=read(trial,dir+'world-assembler.html').toString('utf8');
 const map=read(trial,dir+'sculpt-lab.html').toString('utf8');
 const runtime=read(trial,dir+'src/sculpt-lab-main.js').toString('utf8');
 assert.match(world,/id="world-area-music"/);assert.match(map,/id="local-encounter-scope"/);assert.match(runtime,/const sculptCreatorCameraAngle=35;/);
 const audio=read(trial,'assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs').toString('utf8');
 assert.match(audio,/gensrpg:music:exploration:11/);assert.match(audio,/gensrpg:sound:divers_mp3-fe09528d/);
});


test('PWA ships grouped depth, compass NPC movement, adjustable grounded shadows and rest',()=>{
 const dir='vendor/exploration-lab/';
 for(const [rel,expected] of [
  ['src/audio/exploration-soundtrack-v1.js','8d1b94e22f44520760d624b46ba1ea845689a50b'],
  ['src/actors/placed-map-actor-view.js','4090f3d0e221a274a46c5a374d929424f7133ceb'],
  ['src/render/map-actor-renderer.js','f148b79e59e3c329708ded247bd88746ba0c7e18'],
  ['src/render/world-object-renderer.js','fc55c19d5d81c7250f1162adac7eecdada3cd0bb'],
  ['src/storage/user-npc-store-v1.js','21047e9d7b85d57e2bebc016752492fe06cc8175']
 ]){
  const b=read(trial,dir+rel);assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const map=read(trial,dir+'sculpt-lab.html').toString('utf8');
 for(const id of ['actor-depth-z','object-depth-scope','actor-map-search'])assert.ok(map.includes('id="'+id+'"'));
 assert.ok(map.includes('value="rest"'));
 const npc=read(trial,dir+'npc-editor.html').toString('utf8');
 for(const id of ['npc-delete','npc-restore','npc-shadow-x','npc-shadow-y'])assert.ok(npc.includes('id="'+id+'"'));
 const contract=read(trial,'assets/gensrpg/capture-v2/adventure-contract-v1.mjs').toString('utf8');
 assert.ok(contract.includes("i.action==='rest'"));
});


test('aquatic immersion native owners travel byte-for-byte alongside the certified interior relief renderer',()=>{
 const owner='vendor/exploration-lab/';
 for(const [file,expected] of [['src/render/world-object-immersion-renderer-v1.js','728ef1ff7c447e5c141d7f973f3c1b34eec13800'],['src/world/world-object-immersion-v1.js','05c942e5ca7855ae3919000566f1342ea2f12f25'],['src/render/sculpt-height-renderer.js','5f64cd273109d307ec14fc9ea469c06b0180cae1']]){
  const b=read(trial,owner+file);assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
 assert.match(read(trial,owner+'sculpt-lab.html').toString('utf8'),/id="object-immersion-details"/);
 assert.equal(fs.existsSync(path.join(trial,owner+'assets/exploration/actors/GenSRPG_6_marchands_face.zip')),false);
 const dir=owner+'assets/exploration/actors/merchants/';
 const files=Object.freeze({
  '01_marchand_generaliste_face.png':'4ef8efdd8a01c159f327a715eb234efd9a2735f6',
  '02_herboriste_face.png':'5100f2ba198d1c3b6a6ff6796af679c0373ac6d6',
  '03_forgeron_face.png':'811829a3831f2c0c6f05c666003df86dfc133827',
  '04_marchande_textile_face.png':'cc052564e2a1e7651f7c68510171cf2469165253',
  '05_marchand_itinerant_face.png':'58a2a12bd4f664b50cf157070b687ac71751c24c',
  '06_marchande_magique_face.png':'32731e8e51ac120f7a50a08300047b6e31fa5dd8',
  'catalog.json':'75167b0d47bc62460dab915e2759c1fbbbb6eec9'
 });
 for(const [file,expected] of Object.entries(files)){
  const b=read(trial,dir+file);assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,file);
 }
 assert.deepEqual(json(trial,dir+'catalog.json').merchants.map(m=>m.file),Object.keys(files).filter(f=>f.endsWith('.png')));
});


test('Unified PWA carries Carglasse authored creature with all five skills and combined idle',()=>{
 const dir='vendor/combat-lab/data/capture/showcase/';
 const transfer=json(trial,dir+'carglasse.capture-creature-transfer-v1.json');
 assert.equal(transfer.draft.id,'carglasse');
 assert.deepEqual(transfer.draft.skillIds,['carglasse-eclat-givre','carglasse-brume-cristalline','carglasse-carapace-polaire','carglasse-fracture-thermique','carglasse-hiver-absolu']);
 assert.equal(transfer.draft.presentation.visual.idle.mode,'both');
 for(const id of transfer.draft.skillIds)required(trial,dir+id+'.capture-skill-transfer-v1.json');
});
test('Unified PWA carries ten approved champion portraits with native dimensions',()=>{
 const dir='vendor/exploration-lab/assets/exploration/actors/champions/';
 const cat=json(trial,dir+'catalog.json');
 assert.equal(cat.champions.length,10);
 for(const art of cat.champions){const png=read(trial,dir+art.file);assert.equal(png.readUInt32BE(16),art.width);assert.equal(png.readUInt32BE(20),art.height);assert.equal(png[25],6);}
});


test('Unified PWA carries all 50 certified aquatic PNGs and excludes author archives',()=>{
 const owner='vendor/exploration-lab/';
 const manifestText=read(trial,owner+'src/assets/aquatic-object-pack-v1.js').toString('utf8');
 const pack=JSON.parse(manifestText.split('export const AQUATIC_PACK = Object.freeze(')[1].split(');\n')[0]);
 assert.equal(pack.files.length,50);
 assert.equal(new Set(pack.files.map(entry=>entry.source)).size,50);
 for(const entry of pack.files){
  const png=read(trial,owner+'assets/exploration/objects/aquatic/'+entry.source);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),entry.w);
  assert.equal(png.readUInt32BE(20),entry.h);
  assert.equal(png[25],6);
 }
 for(const file of [pack.source,'assets/exploration/actors/Champions_Arenes_Hero_Arts.zip','assets/exploration/actors/Grille de personnages marchands fantastiques.png'])
  assert.equal(fs.existsSync(path.join(trial,owner+file)),false,file);
});
test('Unified PWA carries both exact optional Ronso listening copies',()=>{
 const owner='vendor/exploration-lab/';
 for(const [file,size,digest] of [
  ['exploration-12.mp3',3053420,'6370f7f3be3f22e4d99860649afaede556d030afa9a083c894c3b8581dc08786'],
  ['exploration-13.mp3',3051692,'f00e3cf6e230ff52924e40140cac167aaa0ef249071dc450cead192e623323bd']
 ]){
  const bytes=read(trial,owner+'assets/runtime/audio/exploration-v1/'+file);
  assert.equal(bytes.length,size,file);
  assert.equal(sha256(bytes),digest,file);
 }
});


test('PWA ships exact native rounded immersion, PNJ positioning and game-window presentation bridge',()=>{
 for(const [rel,expected] of [
 ['vendor/exploration-lab/src/actors/map-actor-npc-settings-v1.js','f2ee5439d7ccc4feff8e81b33f6232615968d9d4'],
 ['vendor/exploration-lab/src/render/sculpt-npc-screen-ui-position-v1.js','2e864ff521d88b67ea4e2f4afe7d3e2f8047d58d'],
 ['vendor/exploration-lab/src/ui/sculpt-game-window-theme-v1.js','32da6856c523d72849de533875aee0c7553e2659'],
 ['assets/gensrpg/capture-v2/capture-exploration-window-theme-v1.mjs','0170771e6b3b891fd8350c94b5124c612843e2f2']
 ]){
  const b=read(trial,rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 // The publisher relocates exactly six editor URLs to the complete native
 // Combat audio graph. Prove the source blob and every staged byte rather
 // than treating the deliberate relocation as an integrity regression.
 const rel='assets/gensrpg/capture-v2/shell-entry-v1.js';
 const original=read(path.join(root,'capture-v2-source'),rel);
 assert.equal(crypto.createHash('sha1').update('blob '+original.length+String.fromCharCode(0)).update(original).digest('hex'),'66b1cfd39a8891b8f9cb6675e1dce55b7c30f559');
 const source=original.toString('utf8'),from='path:"vendor/combat-lab/examples/dom-demo/',to='path:"vendor/exploration-lab/combat-preview/examples/dom-demo/';
 assert.equal(source.split(from).length,7);
 assert.ok(!source.includes(to));
 assert.deepEqual(read(trial,rel),Buffer.from(source.split(from).join(to),'utf8'),'only the six certified editor routes may differ');
 const bridge=read(trial,'assets/gensrpg/capture-v2/capture-exploration-window-theme-v1.mjs').toString('utf8');
 const native=read(trial,'vendor/exploration-lab/src/ui/sculpt-game-window-theme-v1.js').toString('utf8');
 assert.match(bridge,/gensrpg\.exploration\.game-window-theme\.v1/);
 assert.match(native,/gensrpg\.exploration\.game-window-theme\.v1/);
});


// Authoring metadata stays in the source library; the Pages staging contract uses runtime PNGs and the canonical catalog.
test('PWA stages all fifteen approved humanoid PNGs byte-identically through canonical catalog',()=>{
 const library='vendor/exploration-lab/capture-assets/';
 const catalog=json(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 assert.equal(catalog.counts.portraits,34);
 assert.equal(catalog.counts.portraits,catalog.assets.filter(a=>a.assetType==='portrait').length);
 const fixtures=[
  [
    "lupacier",
    "5666ab71eb91fb14d80e7c7593c19488bca201c2",
    "532490b1d92b4fdf5f7566fcd6f7858dcc40b119",
    "c1445fb1f80b8d5bbfdaee301e9bf8e86c66f98f"
  ],
  [
    "manteor",
    "a32b6686f98ffaddd209edf0ab7dc1fd15a6c29b",
    "0085c029d1abac48d837a75d0aa5f7a0fd5a1f37",
    "ae9010d13ce94a112ce8c6b43c6fe35c452b5471"
  ],
  [
    "feralune",
    "66c53c6d9c3fdbed25c78f65722efb67854612e3",
    "4c3269649c47e13a73106806956edf383de05e9f",
    "4c567c593572e324089b3be717986366e788dc79"
  ],
  [
    "volkarion",
    "c78dc70bacc01daae44c994676976df45e62317f",
    "7279302078e6c86a3abcfc78dcb10e0393716088",
    "b05a4097a635ffe8145428fb387d83c6c7d1f86a"
  ],
  [
    "najakhan",
    "1eac9f4204097a2792deb9a013b236199d9cf019",
    "334d00cd83d43dbe343e5b6236255cd92a7a2ba0",
    "99e49f6aec853747a0445241444d37d19a313bd3"
  ]
];

 for(const [id,face,dos,icon] of fixtures){
  const root='assets/library/capture/creatures/'+id+'/';
  for(const [role,suffix,sha] of [['opponent','face',face],['player','dos',dos],['icon','icone',icon]]){
   const file='runtime/'+id+'_'+suffix+'.png';
   const matches=catalog.assets.filter(x=>x.id==='pack:capture:creature-'+id+'-'+role+'-01');
   assert.equal(matches.length,1);
   assert.equal('assets/library/'+matches[0].resource.file,root+file);
   assert.equal(matches[0].assetType,role==='icon'?'portrait':'sprite');
   assert.equal(matches[0].resource.mime,'image/png');
   const b=read(trial,library+root+file);
   assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),sha);
   assert.equal(b.readUInt32BE(16),512);assert.equal(b.readUInt32BE(20),512);assert.equal(b[25],6);
  }
 }
});


test('Carglasse V2 travels byte-for-byte in both native Combat consumers; author ZIPs remain source-only',()=>{
 const owners=['vendor/combat-lab/','vendor/exploration-lab/combat-preview/'];
 const files={
 'carglasse-brume-cristalline':'6b25dbaaa211f890953fedeac378829b8e0d16c7',
 'carglasse-carapace-polaire':'a4476bc19f7ec58a72a7ebeb972d24e467f9212b',
 'carglasse-hiver-absolu':'34cb8136f8d0e125e55c061f987ad7cf4c79f416'};
 for(const owner of owners){
  const dir=owner+'data/capture/showcase/';
  for(const [id,blob] of Object.entries(files)){
   const b=read(trial,dir+id+'.capture-skill-transfer-v1.json');
   assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),blob,id);
  }
  const get=id=>json(trial,dir+'carglasse-'+id+'.capture-skill-transfer-v1.json').draft.definition;
  const dot=get('brume-cristalline').effects.find(e=>e.status?.kind==='damage_over_time').status;
  assert.equal(dot.activationCondition,'moving');assert.equal(dot.amount,3);assert.equal(dot.tickIntervalMs,500);assert.equal(dot.durationMs,8000);
  const shell=get('carapace-polaire');assert.equal(shell.energyCost,4);assert.equal(shell.cooldownMs,3000);
  assert.equal(shell.effects.find(e=>e.status?.kind==='immunity').status.durationMs,750);
  assert.ok(!shell.effects.some(e=>e.status?.kind==='silence'),'attacks remain allowed during immunity');
  const ult=get('hiver-absolu');assert.equal(ult.effects.find(e=>e.kind==='consume_marker').effects[0].amount,30);
  for(const kind of ['stun','immobilize'])assert.equal(ult.effects.find(e=>e.status?.kind===kind).status.durationMs,5000);
  for(const name of ['GenSrpG_humanoides_face_dos.zip','GenSrpG_humanoides_icons.zip','GenSrpG_humanoides_icons_corrigees.zip'])assert.equal(fs.existsSync(path.join(trial,dir+name)),false,name);
 }
});

test('the certified solo arena promotion ships its title owner and native guardian path without shared arena authority',()=>{
 const base='assets/gensrpg/capture-v2/';
 // All later promotions must preserve this solo feature rather than silently drop it.
 for(const file of ['adventure-arena-v1.mjs','adventure-arena-panel-v1.mjs','adventure-combat-commit-v1.mjs','adventure-combat-host-v1.mjs','adventure.html','adventure-app-v1.mjs'])required(trial,base+file);
 const owner=read(trial,base+'adventure-arena-v1.mjs').toString('utf8');
 const commit=read(trial,base+'adventure-combat-commit-v1.mjs').toString('utf8');
 const app=read(trial,base+'adventure-app-v1.mjs').toString('utf8');
 const html=read(trial,base+'adventure.html').toString('utf8');
 assert.match(owner,/recordArenaVictory/);
 assert.match(owner,/guardianId/);
 assert.match(commit,/store\.save\(recordArenaVictory\(result\.session,world,envelope\)\)/);
 assert.match(app,/world:onlineContext\?null:world/);
 assert.match(html,/id="adventure-open-arenas"/);
 required(trial,'vendor/exploration-lab/src/world/champion-arena.js');
 required(trial,'vendor/exploration-lab/src/ui/champion-arena-controls.js');
 assert.equal(fs.existsSync(path.join(trial,'assets/gensrpg/capture-v2/arena-excerpt.html')),false);
});


test('PWA ships the certified quest authoring, owner and atomic reward integration without a second runtime',()=>{
 for(const [rel,expected] of [
  [
    "vendor/exploration-lab/quest-lab.html",
    "a2b5df9f3e0976fefd97cc34d79afa172c680a43"
  ],
  [
    "vendor/exploration-lab/src/play/quest-lab-main-v1.js",
    "cf0aeb9dc41babfa688920ed706ac0f6bc55e8f1"
  ],
  [
    "vendor/exploration-lab/src/play/adventure-quest-owner-adapter-v1.js",
    "b0c128d2dde5dfe765003c7f085e41b0735fd68a"
  ],
  [
    "vendor/exploration-lab/src/world/quest-progression-v1.js",
    "2e9d1972906d18451a3c633254168cd60f6ab922"
  ],
  [
    "vendor/exploration-lab/src/world/world-quest-progression-v1.js",
    "0045545af7159fd394f75ec252f489018051a6cb"
  ],
  [
    "vendor/exploration-lab/src/builder/world-quick-quest-ui-v1.js",
    "e3566ee7ac836d8d5fd2fd4546cc893873e4ef6e"
  ],
  [
    "vendor/exploration-lab/src/builder/world-quick-quest-v1.js",
    "c5382570128a6bd9d7d25060a692cd7e6162c6a3"
  ],
  [
    "vendor/exploration-lab/src/world/quest-journal-v1.js",
    "5ea16ed76f0c9bdd283e849c45dc472c01223b08"
  ],
  [
    "vendor/exploration-lab/src/play/quest-progression-client-v1.js",
    "c4513b0e2055690ee65febb4c74112e9991bb4b6"
  ],
  [
    "vendor/exploration-lab/src/play/world-quest-progression-runtime-v1.js",
    "7e9e3e973bc46e6936e293b53f37a373aa4830a7"
  ],
  [
    "assets/gensrpg/capture-v2/adventure-quest-bridge-v1.mjs",
    "31312d8955bfad6048d97e579a55461786a2c581"
  ],
  [
    "assets/gensrpg/capture-v2/adventure-combat-commit-v1.mjs",
    "fc66a021df141dd6c761fd5da7eb9c3246b0ffc1"
  ],
  [
    "assets/gensrpg/capture-v2/adventure-combat-host-v1.mjs",
    "24544d99de44ae13cb694dd454d34415cd953936"
  ]
]){
  const b=read(trial,rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const app=read(trial,'assets/gensrpg/capture-v2/adventure-app-v1.mjs').toString('utf8');
 const commit=read(trial,'assets/gensrpg/capture-v2/adventure-combat-commit-v1.mjs').toString('utf8');
 assert.match(app,/prepareAdventureQuestOwnerV1/);
 assert.match(commit,/composeQuestResult/);
 assert.match(commit,/store\.save\(recordArenaVictory\(result\.session,world,envelope\)\)/);
});

test('certified sheep catalog adds 40 exact sprites without replacing the 46 approved chicken frames',()=>{
 const root='vendor/exploration-lab/';
 const catalog=json(trial,root+'assets/exploration/actors/animals/catalog.json');
 const chicken=catalog.animals.find(a=>a.slug==='poule'),sheep=catalog.animals.find(a=>a.slug==='mouton');
 assert.equal(Object.values(chicken.directions).flat().length,46);
 assert.equal(Object.keys(sheep.directions).length,8);
 const frames=Object.values(sheep.directions).flat();
 assert.equal(frames.length,40);
 assert.equal(new Set(frames).size,40);
 assert.equal(Object.keys(sheep.hashes).length,40);
 for(const direction of Object.values(sheep.directions))assert.equal(direction.length,5);
 for(const rel of frames){
  const b=read(trial,root+rel);
  assert.equal(sha256(b),sheep.hashes[rel],rel);
  assert.equal(b.readUInt32BE(16),512,rel);
  assert.equal(b.readUInt32BE(20),512,rel);
 }
});

test('certified arena pack preserves the five original backgrounds and ships all 25 new exact files',()=>{
 const library='vendor/exploration-lab/capture-assets/';
 const catalog=json(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 const rawCatalog=read(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 assert.equal(crypto.createHash('sha1').update('blob '+rawCatalog.length+String.fromCharCode(0)).update(rawCatalog).digest('hex'),'91eb6ff3ac271e52b7dc6045fe8bb03fe4f8e0de','exact certified catalog preserves prior arena assets, Veldra, reviewed Dracendre/Moussados and Polocendre V8 media');
 const backgrounds=catalog.assets.filter(a=>a.resource?.file?.startsWith('core/arenas/'));
 assert.equal(backgrounds.length,30);
 assert.equal(catalog.counts.backgrounds,30);
 for(const entry of [
  {
    "id": "core:arena-cave-02",
    "file": "core/arenas/cave/arena_cave_02.webp",
    "bytes": 566530,
    "blobSha": "1e7b6cab7ca4e0c91d2d47eed171ccf2fe17df9a"
  },
  {
    "id": "core:arena-champion-air-01",
    "file": "core/arenas/champion/air/arena_champion_air_01.webp",
    "bytes": 446206,
    "blobSha": "35e6eb09d50e6538052fdec391f5378310a31814"
  },
  {
    "id": "core:arena-champion-arcane-01",
    "file": "core/arenas/champion/arcane/arena_champion_arcane_01.webp",
    "bytes": 540052,
    "blobSha": "5da784f89e98cb23910cf061edece7d68cbdb176"
  },
  {
    "id": "core:arena-champion-eau-01",
    "file": "core/arenas/champion/eau/arena_champion_eau_01.webp",
    "bytes": 574672,
    "blobSha": "c516a330224efbbb250af8ecb5d472586e8e70de"
  },
  {
    "id": "core:arena-champion-feu-01",
    "file": "core/arenas/champion/feu/arena_champion_feu_01.webp",
    "bytes": 534580,
    "blobSha": "fff73cb60d0c26daf5133c78e3459aea20423d63"
  },
  {
    "id": "core:arena-champion-foudre-01",
    "file": "core/arenas/champion/foudre/arena_champion_foudre_01.webp",
    "bytes": 595076,
    "blobSha": "342048b2e23265372474c440f4f885b2210c8f6d"
  },
  {
    "id": "core:arena-champion-glace-01",
    "file": "core/arenas/champion/glace/arena_champion_glace_01.webp",
    "bytes": 569714,
    "blobSha": "133ceb75c45743066f6caf2cb7953b82cd39d034"
  },
  {
    "id": "core:arena-champion-lumiere-01",
    "file": "core/arenas/champion/lumiere/arena_champion_lumiere_01.webp",
    "bytes": 574840,
    "blobSha": "efb0f226114108baa8d5e3a33a4a363f1aeaead2"
  },
  {
    "id": "core:arena-champion-nature-01",
    "file": "core/arenas/champion/nature/arena_champion_nature_01.webp",
    "bytes": 678300,
    "blobSha": "00c929de536aefb73ff397c8cc5748777d4b191d"
  },
  {
    "id": "core:arena-champion-tenebres-01",
    "file": "core/arenas/champion/tenebres/arena_champion_tenebres_01.webp",
    "bytes": 490142,
    "blobSha": "8be5920e8cdfd1447ae2a6fb3b8d4b76dd0f6d22"
  },
  {
    "id": "core:arena-champion-terre-01",
    "file": "core/arenas/champion/terre/arena_champion_terre_01.webp",
    "bytes": 715964,
    "blobSha": "debd93e2ed6944752d21b8558c936607a5b5a896"
  },
  {
    "id": "core:arena-city-02",
    "file": "core/arenas/city/arena_city_02.webp",
    "bytes": 644122,
    "blobSha": "584de89f315c3603f06cdcb87d8adc71695c6006"
  },
  {
    "id": "core:arena-desert-01",
    "file": "core/arenas/desert/arena_desert_01.webp",
    "bytes": 475892,
    "blobSha": "3b2e26c89b38e92e9286d43d97acbec353e9532a"
  },
  {
    "id": "core:arena-forest-02",
    "file": "core/arenas/forest/arena_forest_02.webp",
    "bytes": 676880,
    "blobSha": "8f0896006f2e42fb2c05b59a42072cc4991110ad"
  },
  {
    "id": "core:arena-forest-03",
    "file": "core/arenas/forest/arena_forest_03.webp",
    "bytes": 650498,
    "blobSha": "33f6825dc5b63d7c67e9de110455fd18d68b92b8"
  },
  {
    "id": "core:arena-lava-02",
    "file": "core/arenas/lava/arena_lava_02.webp",
    "bytes": 515124,
    "blobSha": "b43811086a7bb8a7f8efda3aea0b8aca73822840"
  },
  {
    "id": "core:arena-lava-03",
    "file": "core/arenas/lava/arena_lava_03.webp",
    "bytes": 377274,
    "blobSha": "4fad44aaa04ce3aa3107bc90321fda4ab1fe57c5"
  },
  {
    "id": "core:arena-mountain-01",
    "file": "core/arenas/mountain/arena_mountain_01.webp",
    "bytes": 657264,
    "blobSha": "f18482b4e2cc98e4c6a4f9587fe04cdc4d13aa90"
  },
  {
    "id": "core:arena-mountain-03",
    "file": "core/arenas/mountain/arena_mountain_03.webp",
    "bytes": 607230,
    "blobSha": "90ee61e98be0f4ab120f384a04d6e0c35d28b061"
  },
  {
    "id": "core:arena-plain-01",
    "file": "core/arenas/plain/arena_plain_01.webp",
    "bytes": 568892,
    "blobSha": "7a9d8d3422f34a4aced5ce9ccd9ab78c99c5d1de"
  },
  {
    "id": "core:arena-plain-03",
    "file": "core/arenas/plain/arena_plain_03.webp",
    "bytes": 564782,
    "blobSha": "3328e180f6b13acd63782095a6e936c7c67000dc"
  },
  {
    "id": "core:arena-sea-01",
    "file": "core/arenas/sea/arena_sea_01.webp",
    "bytes": 563878,
    "blobSha": "cb27e308e1fbba23e3220d9532e015c4a5e1c7a0"
  },
  {
    "id": "core:arena-sea-03",
    "file": "core/arenas/sea/arena_sea_03.webp",
    "bytes": 483118,
    "blobSha": "1f6743e75c8268e3f092d040b573543e161d717e"
  },
  {
    "id": "core:arena-snow-02",
    "file": "core/arenas/snow/arena_snow_02.webp",
    "bytes": 550384,
    "blobSha": "e4e3a690e0ea74619949aec979b87923ae40bd33"
  },
  {
    "id": "core:arena-snow-03",
    "file": "core/arenas/snow/arena_snow_03.webp",
    "bytes": 459516,
    "blobSha": "35b5073726af3110cb857d9479ce0030a74b9f2b"
  }
]){
  const asset=catalog.assets.find(a=>a.id===entry.id);
  assert.equal(asset.resource.file,entry.file);
  const bytes=read(trial,library+'assets/library/'+entry.file);
  assert.equal(bytes.length,entry.bytes);
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),entry.blobSha);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
 const pools=read(trial,'vendor/exploration-lab/src/world/terrain-combat-arena-pools-v1.js');
 assert.equal(crypto.createHash('sha1').update('blob '+pools.length+String.fromCharCode(0)).update(pools).digest('hex'),'4336f20de57127cfe7285c3d2b7a07ef7b52283a');
 const anchors=read(trial,'vendor/exploration-lab/src/objects/object-definition-catalog.js');
 assert.equal(crypto.createHash('sha1').update('blob '+anchors.length+String.fromCharCode(0)).update(anchors).digest('hex'),'08c1201b8aa4dbecba3c64e5d17284fe2a8a0c53');
});

test('arena resolver redirects only arena image URLs to the one certified local catalog',()=>{
 const rel='src/assets/global-visual-library.js';
 const original=read(trial,'vendor/combat-lab/'+rel).toString('utf8');
 const published=read(trial,'vendor/exploration-lab/combat-preview/'+rel).toString('utf8');
 const before='  const url = new URL(relativePath, GLOBAL_VISUAL_LIBRARY.baseUrl);';
 const after='  const url = new URL(relativePath, relativePath.startsWith("core/arenas/") ? new URL("../../../capture-assets/assets/library/", import.meta.url) : GLOBAL_VISUAL_LIBRARY.baseUrl);';
 assert.equal(original.split(before).length,2);
 assert.equal(published,original.replace(before,after));
});


test('Lupacier uses the certified native six combat animations and all ten author files ship byte-identically',()=>{
 const library='vendor/exploration-lab/capture-assets/';
 const catalog=json(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 const creature=json(trial,'vendor/combat-lab/data/capture/showcase/lupacier.capture-creature-transfer-v1.json').draft;
 const v=creature.presentation.visual;
 assert.equal(v.idle.frontAssetId,'pack:capture:creature-lupacier-idle-opponent-gif-v1');
 assert.equal(v.idle.backAssetId,'pack:capture:creature-lupacier-idle-player-gif-v1');
 assert.equal(v.movement.assetId,'pack:capture:creature-lupacier-movement-opponent-gif-v1');
 assert.equal(v.movementBack.assetId,'pack:capture:creature-lupacier-movement-player-gif-v1');
 assert.equal(v.rangedAttack.assetId,'pack:capture:creature-lupacier-attack-opponent-strip-v1');
 assert.equal(v.rangedAttackBack.assetId,'pack:capture:creature-lupacier-attack-player-strip-v1');
 assert.equal(v.rangedAttack.frameCount,21);assert.equal(v.rangedAttackBack.frameCount,25);
 assert.equal(creature.skillIds.length,5);
 for(const a of [
  {
    "id": "pack:capture:creature-lupacier-attack-player-gif-v1",
    "file": "capture/creatures/lupacier/animations/attack/player/lupacier_attaque_dos.gif",
    "sha": "c7189052f9fef1fa94081e8a6d99a5ee402c70c4",
    "size": 1649555
  },
  {
    "id": "pack:capture:creature-lupacier-attack-opponent-gif-v1",
    "file": "capture/creatures/lupacier/animations/attack/opponent/lupacier_attaque_face.gif",
    "sha": "4ab52934f59d4f3a565b8200ca264841f0995326",
    "size": 1581609
  },
  {
    "id": "pack:capture:creature-lupacier-idle-player-gif-v1",
    "file": "capture/creatures/lupacier/animations/idle/player/lupacier_idle_dos.gif",
    "sha": "dfaf95fe0f954ef7cffe9d738c5785ca5eb9ecc5",
    "size": 1666761
  },
  {
    "id": "pack:capture:creature-lupacier-idle-opponent-gif-v1",
    "file": "capture/creatures/lupacier/animations/idle/opponent/lupacier_idle_face.gif",
    "sha": "d84d30e0d272eb0fb76da3fdb4a0f90db31d410b",
    "size": 2478181
  },
  {
    "id": "pack:capture:creature-lupacier-ko-player-gif-v1",
    "file": "capture/creatures/lupacier/animations/ko/player/lupacier_ko_dos.gif",
    "sha": "49a71451596b55848cc693e1d989e456e177ba35",
    "size": 508621
  },
  {
    "id": "pack:capture:creature-lupacier-ko-opponent-gif-v1",
    "file": "capture/creatures/lupacier/animations/ko/opponent/lupacier_ko_face.gif",
    "sha": "d14a6723cea6188b06b5ee4b6830a0250e869578",
    "size": 508425
  },
  {
    "id": "pack:capture:creature-lupacier-movement-player-gif-v1",
    "file": "capture/creatures/lupacier/animations/movement/player/lupacier_mouvement_dos.gif",
    "sha": "5683c080e1f89ceb2f8f0a3e9a7d13920b62b80e",
    "size": 2466075
  },
  {
    "id": "pack:capture:creature-lupacier-movement-opponent-gif-v1",
    "file": "capture/creatures/lupacier/animations/movement/opponent/lupacier_mouvement_face.gif",
    "sha": "8be5db36a592549c3dc00fcee2c50d54d7c86db3",
    "size": 1978726
  },
  {
    "id": "pack:capture:creature-lupacier-attack-player-strip-v1",
    "file": "capture/creatures/lupacier/animations/attack/player/lupacier-attack-player-strip.png",
    "sha": "2386537730224f1997016388db9cb78614218d03",
    "size": 2195360
  },
  {
    "id": "pack:capture:creature-lupacier-attack-opponent-strip-v1",
    "file": "capture/creatures/lupacier/animations/attack/opponent/lupacier-attack-opponent-strip.png",
    "sha": "37baf5360f6217254b6099a1cbee8738c610baa3",
    "size": 1519507
  }
]){
  const matches=catalog.assets.filter(x=>x.id===a.id);assert.equal(matches.length,1,a.id);
  assert.equal(matches[0].resource.file,a.file);
  const b=read(trial,library+'assets/library/'+a.file);assert.equal(b.length,a.size,a.file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),a.sha,a.file);
 }
});

test('PWA ships exact certified arena placement and champion identity owners',()=>{
 const owners=[
 ['vendor/combat-lab/src/assets/official-arena-pack-20261208.js','9c55345c7bb0b2794547415a4c2f4eb00e82be59'],
 ['vendor/exploration-lab/src/world/champion-arena.js','07350dc9e3933b01f134300e267885178c7f0e59'],
 ['vendor/exploration-lab/src/sculpt-lab-main.js','f62f5dd681a8225113e19b032153f376a9033777'],
 ['vendor/exploration-lab/sculpt-lab.html','1120c6e6b7ffe0022b73f9adf3b744c1527809ee']
 ];
 for(const [rel,expected] of owners){
  const b=read(trial,rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const arena=read(trial,owners[0][0]).toString('utf8');
 assert.match(arena,/"nearY": 71,\s*"farY": 29/);
 const main=read(trial,owners[2][0]).toString('utf8');
 assert.match(main,/Défier le champion/);
 assert.match(main,/Entrer dans l’arène/);
});

test('Carglasse six native slots and eight certified files ship without losing Lupacier calibration',()=>{
 const lib='vendor/exploration-lab/capture-assets/';
 const cat=json(trial,lib+'data/assets/catalog/global-visual-assets.v1.json');
 const p=json(trial,'vendor/combat-lab/data/capture/showcase/carglasse.capture-creature-transfer-v1.json').draft.presentation;
 const v=p.visual;
 const expected=[
  {
    "id": "pack:capture:creature-carglasse-attack-player-strip-v1",
    "file": "capture/creatures/carglasse/animations/attack/player/carglasse-attack-player.png",
    "sha": "d8a127cfed2c1c2bfae0b309b3386d3f2def97d7",
    "frameCount": 36,
    "runtime": true,
    "frameMs": 63
  },
  {
    "id": "pack:capture:creature-carglasse-attack-opponent-strip-v1",
    "file": "capture/creatures/carglasse/animations/attack/opponent/carglasse-attack-opponent.png",
    "sha": "316d2cdb2229d4104789c1df858a01bd696f1573",
    "frameCount": 36,
    "runtime": true,
    "frameMs": 116
  },
  {
    "id": "pack:capture:creature-carglasse-idle-player-strip-v1",
    "file": "capture/creatures/carglasse/animations/idle/player/carglasse-idle-player.png",
    "sha": "97534be804c7c45562de727bcfad6e6bb3785a54",
    "frameCount": 36,
    "runtime": true,
    "frameMs": 69
  },
  {
    "id": "pack:capture:creature-carglasse-idle-opponent-strip-v1",
    "file": "capture/creatures/carglasse/animations/idle/opponent/carglasse-idle-opponent.png",
    "sha": "c13d7bbc88fac1d03b5753996f43740e2c7d8684",
    "frameCount": 36,
    "runtime": true,
    "frameMs": 59
  },
  {
    "id": "pack:capture:creature-carglasse-ko-player-webp-v1",
    "file": "capture/creatures/carglasse/animations/ko/player/carglasse-ko-player.webp",
    "sha": "3ec4f2cf78ca7c45125e5df80f1597a29521a001",
    "frameCount": 8,
    "runtime": false,
    "frameMs": 180
  },
  {
    "id": "pack:capture:creature-carglasse-ko-opponent-webp-v1",
    "file": "capture/creatures/carglasse/animations/ko/opponent/carglasse-ko-opponent.webp",
    "sha": "65b36d822dce5a2a275ce81f21a15120aaaf740e",
    "frameCount": 7,
    "runtime": false,
    "frameMs": 70
  },
  {
    "id": "pack:capture:creature-carglasse-movement-player-strip-v1",
    "file": "capture/creatures/carglasse/animations/movement/player/carglasse-movement-player.png",
    "sha": "2e1a4d3d47c896d877c7bc32e1a8f818ba71ba3e",
    "frameCount": 36,
    "runtime": true,
    "frameMs": 59
  },
  {
    "id": "pack:capture:creature-carglasse-movement-opponent-strip-v1",
    "file": "capture/creatures/carglasse/animations/movement/opponent/carglasse-movement-opponent.png",
    "sha": "e41ada3bc0abdce000b7409169c1e945c35f206b",
    "frameCount": 36,
    "runtime": true,
    "frameMs": 116
  }
];
 assert.equal(v.idle.mode,'both');
 for(const [role,id] of [['movement','movement-opponent'],['movementBack','movement-player'],['rangedAttack','attack-opponent'],['rangedAttackBack','attack-player']]){
  assert.equal(v[role].assetId,'pack:capture:creature-carglasse-'+id+'-strip-v1');
  assert.equal(v[role].frameCount,36);
 }
 assert.equal(v.idle.frontAssetId,'pack:capture:creature-carglasse-idle-opponent-strip-v1');
 assert.equal(v.idle.backAssetId,'pack:capture:creature-carglasse-idle-player-strip-v1');
 for(const e of expected){
  const matches=cat.assets.filter(a=>a.id===e.id);assert.equal(matches.length,1,e.id);
  const a=matches[0];assert.equal(a.resource.file,e.file);
  const b=read(trial,lib+'assets/library/'+e.file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),e.sha,e.file);
  if(e.runtime){assert.equal(a.resource.frameCount,36);assert.equal(a.resource.frameMs,e.frameMs);assert.equal(b.readUInt32BE(16),13824);assert.equal(b.readUInt32BE(20),384);}
  else{assert.ok(!a.compatibility.uses.includes('combat'));}
 }
 const l=json(trial,'vendor/combat-lab/data/capture/showcase/lupacier.capture-creature-transfer-v1.json').draft.presentation.visual;
 assert.equal(l.idle.front.displayScale,0.907);assert.equal(l.idle.back.displayScale,0.933);
 assert.deepEqual(l.movementScaleByView,{player:1.098,opponent:0.87});
 assert.deepEqual(l.rangedAttackScaleByView,{player:1.238,opponent:1.359});
});

test('Champion map model and independent portrait are delivered by the exact native Exploration editor',()=>{
 const root='vendor/exploration-lab/';
 for(const [rel,expected] of [
  ['npc-editor.html','e6efccd9b3b07408dd96d717875a062de3fccc17'],
  ['src/actors/npc-editor-v1.js','f5f9987a491cdfaf6244bbd9bcedae5235b8407c'],
  ['src/actors/npc-visual-library-v1.js','1e1804ffd400f7f64882f362319c705a612f441c']
 ]){
  const b=read(trial,root+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const editor=read(trial,root+'src/actors/npc-editor-v1.js').toString('utf8');
 assert.match(editor,/if\(source.kind==='champion'\)\{[^}]*chosenLibraryPortrait=file;[^}]*updatePortrait\(\);\s*\}/);
 assert.match(editor,/chosenLibraryImage=file;chosenLibraryDirections=loadedDirections;/);
 assert.doesNotMatch(editor,/if\(source.kind==='champion'\)\{[^}]*return;/);
 assert.match(read(trial,root+'src/actors/npc-visual-library-v1.js').toString('utf8'),/Utiliser comme modèle et portrait/);
});

test('native interior envelope, moved doors and relief materials are transported without a second owner',()=>{
 const root='vendor/exploration-lab/';
 for(const [rel,expected] of [
  ['src/render/sculpt-interior-walls.js','97f6105b4c98cb8cc9ea1203207f80d4411fd454'],
  ['src/builder/sculpt-world-interior-floors-v1.js','fa8785b8070047d54f79d839df5bd012d0ba4fc7'],
  ['src/world/world-area-model.js','bd536a043b4edf8d806ef2d5258a4c645bdf0c0e'],
  ['src/world/world-area-geometry.js','709f6cd48495cb4baed667b18c7ca738e137d1d0'],
  ['src/actors/world-actor-placement-model.js','b90046c39df28d509d4a2e7ea86967cc6debe736'],
  ['src/world/sculpt-interior-area-link.js','85091000745dc81684b7005429835a7d79fda371'],
  ['src/world/portal-model.js','fe1778874ebeacc85476c88a3f5b7481733d7f2b'],
  ['src/builder/sculpt-world-area-link.js','071209764405ab07f5a5b746b3cbd94e5c508a89']
 ]){
  const b=read(trial,root+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const html=read(trial,root+'sculpt-lab.html').toString('utf8');
 for(const id of ['wall-levels','room-exits','room-door-warning','room-top','room-flank','interior-door-south','object-mount-wall','object-wall-size','object-wall-size-value','actor-shadow-details','actor-shadow-enabled','actor-shadow-width','actor-shadow-height','actor-shadow-x','actor-shadow-y','actor-shadow-opacity','actor-shadow-reset','room-verify','sculpt-round-column','sculpt-round-cave'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(read(trial,root+'src/builder/sculpt-world-interior-floors-v1.js').toString('utf8'),/export function worldInteriorHouseDoors/);
});


test('Vipfer and Krakenor: all sixteen exact author media, twelve combat slots and four sounds travel from certified owners',()=>{
 const lib='vendor/exploration-lab/capture-assets/';
 const cat=json(trial,lib+'data/assets/catalog/global-visual-assets.v1.json');
 const entries=[
  {
    "id": "pack:capture:creature-vipfer-attack-opponent-strip-v1",
    "file": "capture/creatures/vipfer/animations/attack/opponent/vipfer-attack-opponent.png",
    "blob": "2ee1bc602221c9ede554026e0ba687e3853adfa6",
    "count": 25,
    "ms": 70,
    "ko": false
  },
  {
    "id": "pack:capture:creature-vipfer-idle-opponent-strip-v1",
    "file": "capture/creatures/vipfer/animations/idle/opponent/vipfer-idle-opponent.png",
    "blob": "ea9a879ded0ca61f4ca3df1d714d30b102c8bf81",
    "count": 25,
    "ms": 100,
    "ko": false
  },
  {
    "id": "pack:capture:creature-vipfer-ko-opponent-webp-v1",
    "file": "capture/creatures/vipfer/animations/ko/opponent/vipfer-ko-opponent.webp",
    "blob": "36c54206970dda80aa5606bf006691e8705e824d",
    "count": 1,
    "ms": null,
    "ko": true
  },
  {
    "id": "pack:capture:creature-vipfer-movement-opponent-strip-v1",
    "file": "capture/creatures/vipfer/animations/movement/opponent/vipfer-movement-opponent.png",
    "blob": "871968f512cb0ab81bbbbbd9377a2d767bf73260",
    "count": 24,
    "ms": 60,
    "ko": false
  },
  {
    "id": "pack:capture:creature-vipfer-attack-player-strip-v1",
    "file": "capture/creatures/vipfer/animations/attack/player/vipfer-attack-player.png",
    "blob": "befbee4607291b7dde7991725d7d63f9e8384aab",
    "count": 25,
    "ms": 70,
    "ko": false
  },
  {
    "id": "pack:capture:creature-vipfer-idle-player-strip-v1",
    "file": "capture/creatures/vipfer/animations/idle/player/vipfer-idle-player.png",
    "blob": "2b53e56d3cc95d5963b346efd9a5c350b160afca",
    "count": 25,
    "ms": 100,
    "ko": false
  },
  {
    "id": "pack:capture:creature-vipfer-ko-player-webp-v1",
    "file": "capture/creatures/vipfer/animations/ko/player/vipfer-ko-player.webp",
    "blob": "8a67212600190eaf9be7eaf90c561e4f654b3253",
    "count": 1,
    "ms": null,
    "ko": true
  },
  {
    "id": "pack:capture:creature-vipfer-movement-player-strip-v1",
    "file": "capture/creatures/vipfer/animations/movement/player/vipfer-movement-player.png",
    "blob": "c7c06fd2d1536f241970290d519fecfa8ae4945a",
    "count": 24,
    "ms": 60,
    "ko": false
  },
  {
    "id": "pack:capture:creature-pieuvre-attack-opponent-strip-v1",
    "file": "capture/creatures/pieuvre/animations/attack/opponent/pieuvre-attack-opponent.png",
    "blob": "4cfc60ee550fbafd4dca7b807c762972b54fa162",
    "count": 25,
    "ms": 50,
    "ko": false
  },
  {
    "id": "pack:capture:creature-pieuvre-idle-opponent-strip-v1",
    "file": "capture/creatures/pieuvre/animations/idle/opponent/pieuvre-idle-opponent.png",
    "blob": "4a2ab5a66ca8c39236e7d92866fac8e43651dda5",
    "count": 25,
    "ms": 100,
    "ko": false
  },
  {
    "id": "pack:capture:creature-pieuvre-ko-opponent-webp-v1",
    "file": "capture/creatures/pieuvre/animations/ko/opponent/pieuvre-ko-opponent.webp",
    "blob": "c7a4cb3eabbfb6b7bc3c821f3042ab675d45fdc7",
    "count": 1,
    "ms": null,
    "ko": true
  },
  {
    "id": "pack:capture:creature-pieuvre-movement-opponent-strip-v1",
    "file": "capture/creatures/pieuvre/animations/movement/opponent/pieuvre-movement-opponent.png",
    "blob": "afee1977c6e0c7ef32a56d44cd65687227f503db",
    "count": 24,
    "ms": 60,
    "ko": false
  },
  {
    "id": "pack:capture:creature-pieuvre-attack-player-strip-v1",
    "file": "capture/creatures/pieuvre/animations/attack/player/pieuvre-attack-player.png",
    "blob": "bdf6675be18ca556f62c991a567ffb98e2a24855",
    "count": 25,
    "ms": 50,
    "ko": false
  },
  {
    "id": "pack:capture:creature-pieuvre-idle-player-strip-v1",
    "file": "capture/creatures/pieuvre/animations/idle/player/pieuvre-idle-player.png",
    "blob": "4b1934612211dea9b51a86d1ac24a07c968e4460",
    "count": 25,
    "ms": 100,
    "ko": false
  },
  {
    "id": "pack:capture:creature-pieuvre-ko-player-webp-v1",
    "file": "capture/creatures/pieuvre/animations/ko/player/pieuvre-ko-player.webp",
    "blob": "58e3b5143a7f176f9a36f2a3d11e076f15aa6e0b",
    "count": 1,
    "ms": null,
    "ko": true
  },
  {
    "id": "pack:capture:creature-pieuvre-movement-player-strip-v1",
    "file": "capture/creatures/pieuvre/animations/movement/player/pieuvre-movement-player.png",
    "blob": "af00325172faa10c89fc8dfd55ab4e995078a277",
    "count": 24,
    "ms": 60,
    "ko": false
  }
];
 for(const e of entries){
  const matches=cat.assets.filter(a=>a.id===e.id);assert.equal(matches.length,1,e.id);
  const a=matches[0];assert.equal(a.resource.file,e.file);assert.equal(a.resource.frameCount,e.count);
  const b=read(trial,lib+'assets/library/'+e.file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),e.blob,e.id);
  if(e.ko)assert.ok(!a.compatibility.uses.includes('combat'));else{assert.ok(a.compatibility.uses.includes('combat'));assert.equal(a.resource.frameMs,e.ms);assert.equal(b.readUInt32BE(16),512*e.count);assert.equal(b.readUInt32BE(20),512);}
 }
 for(const owner of ['vendor/combat-lab/','vendor/exploration-lab/combat-preview/']){
  for(const [id,slug,sound] of [['Vipfer','vipfer','vipfer-a399c85e'],['crea_mer_3','pieuvre','pieuvre-b720d9b2']]){
   const p=json(trial,owner+'data/capture/showcase/'+id+'.capture-creature-transfer-v1.json').draft.presentation;
   const v=p.visual;assert.equal(v.idle.mode,'both');
   assert.equal(v.idle.frontAssetId,'pack:capture:creature-'+slug+'-idle-opponent-strip-v1');
   assert.equal(v.idle.backAssetId,'pack:capture:creature-'+slug+'-idle-player-strip-v1');
   for(const [role,kind,side,count] of [['movement','movement','opponent',24],['movementBack','movement','player',24],['rangedAttack','attack','opponent',25],['rangedAttackBack','attack','player',25]]){
    assert.equal(v[role].assetId,'pack:capture:creature-'+slug+'-'+kind+'-'+side+'-strip-v1');assert.equal(v[role].frameCount,count);
   }
   assert.equal(p.audio.attack.assetId,'gensrpg:sound:'+sound);
  }
 }
 const bank='vendor/exploration-lab/combat-preview/';
 const meta=json(trial,bank+'data/presentation/audio/private-audio-runtime.v1.json');assert.equal(meta.count,213);
 for(const [id,digest] of [["vipfer-a399c85e","673420d96ea1e9c833da0ba019f3c24c6842895b9782bfe3a2100496779b9bab"],["vipfer-4988316e","8dcef4f6fb433e53f9dae8a663499839a3c492b85acd44b7a26758207e5439a5"],["pieuvre-b720d9b2","6c2fe348dba4f90c830ecf55d16d60b41a0a1350396534988f3a2a6e490b5e39"],["pieuvre-1214f712","066d1b26270c632579c5f6ba324e621067fe32dd742d12f9595eaef71b249868"]]){
  assert.ok(meta.entries.some(x=>x.assetId==='gensrpg:sound:'+id));assert.equal(sha256(read(trial,bank+'assets/runtime/audio/private-v1/'+id+'.mp3')),digest,id);
 }
});


test('author creature ZIPs are not published in either native Combat transport',()=>{
 for(const root of ['vendor/combat-lab/','vendor/exploration-lab/combat-preview/']){
  for(const name of ["Carglasse_Animations_WebP_renommees.zip","vipfer_monster_capture.zip","veuve_jaune_monster_capture_corrige.zip","veldra_monster_capture_valide.zip","ephemus_monster_capture_VALIDE.zip","carglasse_monster_capture_valide.zip","raiiven_monster_capture_valide.zip"]){
   assert.equal(fs.existsSync(path.join(trial,root+'data/capture/showcase/'+name)),false,name);
  }
 }
});


test('all removed author archives retain exact provenance; no live image, audio or engine is changed',()=>{
 const report=json(trial,'capture-author-archives-excluded.v1.json');
 assert.equal(report.schema,'capture-author-archives-excluded-v1');
 assert.equal(report.removedBytes,report.files.reduce((n,x)=>n+x.bytes,0));
 assert.ok(report.removedBytes>=36224834,'both known Carglasse source copies alone exceed the former budget deficit');
 const loose=[
  [
    "Carglasse_KO_preview_V3.webp",
    1348060,
    "65b36d822dce5a2a275ce81f21a15120aaaf740e"
  ],
  [
    "sprite-max-px-frames-36-rows-6-cols-6.gif",
    5001336,
    "b456f2c31d00a8d5a9f5239743c907447a4bb964"
  ],
  [
    "sprite-max-px-frames-36-rows-6-cols-6.wav",
    800374,
    "8b6d949600ad6a5624d41d5cd969bf221a2f9921"
  ],
  [
    "sprite-max-px-frames-36-rows-6-cols-6_mouv.gif",
    3895048,
    "7373ec88ddc1553d1a19559b2f5d51d065a4bb39"
  ]
];
 for(const row of report.files){
  assert.match(row.gitBlob,/^[0-9a-f]{40}$/);
  assert.match(row.path,/^vendor\/(combat-lab|exploration-lab\/combat-preview)\/data\/capture\/showcase\/[^/]+$/);
  const name=path.basename(row.path);
  assert.ok(name.endsWith('.zip')||loose.some(x=>x[0]===name),'only exact source-only loose files may be omitted');
  assert.equal(fs.existsSync(path.join(trial,row.path)),false);
 }
 for(const [name,bytes,gitBlob] of loose){
  for(const owner of ['vendor/combat-lab/','vendor/exploration-lab/combat-preview/']){
   const expected=owner+'data/capture/showcase/'+name;
   assert.deepEqual(report.files.find(x=>x.path===expected),{path:expected,bytes,gitBlob});
  }
 }
 assert.equal(loose.reduce((n,x)=>n+2*x[1],0),22089636);
 // The canonical KO remains in the single visual library; only the two author previews are omitted.
 const runtimeKO='vendor/exploration-lab/capture-assets/assets/library/capture/creatures/carglasse/animations/ko/opponent/carglasse-ko-opponent.webp';
 const ko=read(trial,runtimeKO);
 assert.equal(ko.length,1348060);
 assert.equal(crypto.createHash('sha1').update('blob '+ko.length+String.fromCharCode(0)).update(ko).digest('hex'),'65b36d822dce5a2a275ce81f21a15120aaaf740e');
 assert.equal(json(trial,'release-provenance.v1.json').excludedAuthorArchiveBytes,report.removedBytes);
});


test('native built-in underground attack atlases are served from the exact Combat main transport',()=>{
 const library='assets/library/capture/sprites/skills/burrow_terrain/';
 const owner='vendor/exploration-lab/combat-preview/';
 const manifest=json(trial,'bridge-transport-manifest.v1.json');
 const expected={start:'2fbfdc394b75bd3f2d923e520a33400dc9f1746d',travel:'61c7a734a32e2bbb45701cd97708f582192a63b9',impact:'5aede465d484640e1bdcf98830d94869e4f7f9cb'};
 for(const [stage,blob] of Object.entries(expected)){
  const rel=library+stage+'/sprite_burrow_'+stage+'_atlas.webp';
  const data=read(trial,owner+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+data.length+String.fromCharCode(0)).update(data).digest('hex'),blob);
  assert.equal(manifest.files.find(f=>f.path===owner+rel)?.sha256,sha256(data));
  assert.equal(fs.existsSync(path.join(trial,owner+library+stage,'frames')),false);
  assert.equal(fs.existsSync(path.join(trial,'vendor/combat-lab/',rel)),false);
 }
});

 test('latest native interior has only contextual wall controls and exact Carglasse calibrated idle',()=>{
 const html=read(trial,'vendor/exploration-lab/sculpt-lab.html').toString('utf8');
 assert.ok(!html.includes('id="room-art-selected"'));assert.ok(html.includes('id="object-wall-size"'));
 const card=json(trial,'vendor/combat-lab/data/capture/showcase/carglasse.capture-creature-transfer-v1.json').draft;
 assert.equal(card.presentation.visual.idle.front.displayScale,0.8);assert.equal(card.presentation.visual.idle.back.displayScale,0.75);
 });


test('Feralune ships one mythic shadow creature, five skills, six native animation slots and ten byte-exact canonical media; KO remains editor-only',()=>{
 const owner='vendor/exploration-lab/combat-preview/';
 const library='vendor/exploration-lab/capture-assets/';
 const rel='data/capture/showcase/feralune.capture-creature-transfer-v1.json';
 const card=json(trial,owner+rel),p=card.draft.presentation,v=p.visual;
 assert.deepEqual(card.draft.elements,['shadow']);assert.equal(card.draft.capture.rarity,'mythic');
 const ids=['feralune-griffes-croissant','feralune-hurlement-nocturne','feralune-pacte-penombre','feralune-traque-minuit','feralune-eclipse-sauvage'];
 assert.deepEqual(card.draft.skillIds,ids);assert.deepEqual(card.loadout.slots.map(s=>s.skillId),ids);
 assert.deepEqual(read(trial,owner+rel),read(trial,'vendor/combat-lab/'+rel));
 const get=id=>json(trial,owner+'data/capture/showcase/'+id+'.capture-skill-transfer-v1.json').draft;
 for(const id of ids)assert.equal(get(id).id,id);
 assert.equal(get(ids[4]).definition.effects[0].amount,80);
 assert.equal(get(ids[3]).definition.effects[0].status.durationMs,20000);
 assert.equal(v.idle.mode,'both');assert.equal(v.idle.front.displayScale,.816);assert.equal(v.idle.back.displayScale,.827);
 assert.deepEqual(v.movementScaleByView,{opponent:.811,player:1});assert.deepEqual(v.rangedAttackScaleByView,{opponent:.842,player:1});
 const active=[v.idle.frontAssetId,v.idle.backAssetId,v.movement.assetId,v.movementBack.assetId,v.rangedAttack.assetId,v.rangedAttackBack.assetId];
 const expected=[
  {
    "id": "pack:capture:creature-feralune-idle-opponent-gif-v1",
    "file": "capture/creatures/feralune/animations/idle/opponent/feralune-idle-opponent.gif",
    "gitBlob": "8ea0355775b8d3e9f9fcf0a802d33a4076d85cae",
    "bytes": 568088,
    "uses": [
      "combat",
      "capture",
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/idle/opponent/feralune-idle-opponent.gif",
      "format": "animated-image",
      "mime": "image/gif",
      "frameCount": 1,
      "playbackMode": "loop"
    },
    "sha256": "8d98621c17d70ee7d027dbb31f567914b491858cebdb098ece14b7f8183233cb"
  },
  {
    "id": "pack:capture:creature-feralune-idle-player-gif-v1",
    "file": "capture/creatures/feralune/animations/idle/player/feralune-idle-player.gif",
    "gitBlob": "29c222be9da1a10a3047750c711659c8de396fd5",
    "bytes": 504798,
    "uses": [
      "combat",
      "capture",
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/idle/player/feralune-idle-player.gif",
      "format": "animated-image",
      "mime": "image/gif",
      "frameCount": 1,
      "playbackMode": "loop"
    },
    "sha256": "758977b9733ef78076561fa382a478d8f54e504aca6227e5c68abeea71fcd1f1"
  },
  {
    "id": "pack:capture:creature-feralune-movement-opponent-gif-v1",
    "file": "capture/creatures/feralune/animations/movement/opponent/feralune-movement-opponent.gif",
    "gitBlob": "f73984de52e566e4876aa334a02ba75c78b59f06",
    "bytes": 420065,
    "uses": [
      "combat",
      "capture",
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/movement/opponent/feralune-movement-opponent.gif",
      "format": "animated-image",
      "mime": "image/gif",
      "frameCount": 1,
      "playbackMode": "loop"
    },
    "sha256": "7c0e0024139e9fa5f31d5278d0c1b59c8f90683d390f7844e011097f7bd545f7"
  },
  {
    "id": "pack:capture:creature-feralune-movement-player-webp-v1",
    "file": "capture/creatures/feralune/animations/movement/player/feralune-movement-player.webp",
    "gitBlob": "cfe135525cb1382af858b06a46dd92e24b0deada",
    "bytes": 552516,
    "uses": [
      "combat",
      "capture",
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/movement/player/feralune-movement-player.webp",
      "format": "animated-image",
      "mime": "image/webp",
      "frameCount": 1,
      "playbackMode": "loop"
    },
    "sha256": "d3ff86562a4e52f87d47e847d1aa7b14819765e4e66aaee9e849c72b39c4ba3c"
  },
  {
    "id": "pack:capture:creature-feralune-attack-opponent-webp-v1",
    "file": "capture/creatures/feralune/animations/attack/opponent/feralune-attack-opponent.webp",
    "gitBlob": "6c13e7b6eb5e126dd54e082036ec0a7358dfaec4",
    "bytes": 323136,
    "uses": [
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/attack/opponent/feralune-attack-opponent.webp",
      "format": "animated-image",
      "mime": "image/webp",
      "frameCount": 1,
      "playbackMode": "once"
    },
    "sha256": "33c771467c873df5c70d90195c35e2b475d08ec3add45ac2c5b30f4816d66e8c"
  },
  {
    "id": "pack:capture:creature-feralune-attack-opponent-strip-v1",
    "file": "capture/creatures/feralune/animations/attack/opponent/feralune-attack-opponent-strip.png",
    "gitBlob": "36fe0e330287869f47dadb0432bc9980c44e9b45",
    "bytes": 961866,
    "uses": [
      "combat",
      "capture",
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/attack/opponent/feralune-attack-opponent-strip.png",
      "format": "sprite-strip",
      "mime": "image/png",
      "frameCount": 7,
      "playbackMode": "once",
      "frameMs": 110
    }
  },
  {
    "id": "pack:capture:creature-feralune-attack-player-webp-v1",
    "file": "capture/creatures/feralune/animations/attack/player/feralune-attack-player.webp",
    "gitBlob": "840d6187d341d5d475e60ba54b821609eef10d8c",
    "bytes": 1548814,
    "uses": [
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/attack/player/feralune-attack-player.webp",
      "format": "animated-image",
      "mime": "image/webp",
      "frameCount": 1,
      "playbackMode": "once"
    },
    "sha256": "a39b925af34beff40c9be271be2849130f179dfb80918d4fe5e639db6f187019"
  },
  {
    "id": "pack:capture:creature-feralune-attack-player-strip-v1",
    "file": "capture/creatures/feralune/animations/attack/player/feralune-attack-player-strip.png",
    "gitBlob": "f1924f7b15f5e18bca412265e993d6fa40858b42",
    "bytes": 2498478,
    "uses": [
      "combat",
      "capture",
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/attack/player/feralune-attack-player-strip.png",
      "format": "sprite-strip",
      "mime": "image/png",
      "frameCount": 13,
      "playbackMode": "once",
      "frameMs": 80
    }
  },
  {
    "id": "pack:capture:creature-feralune-ko-opponent-gif-v1",
    "file": "capture/creatures/feralune/animations/ko/opponent/feralune-ko-opponent.gif",
    "gitBlob": "c7fa88b5ba3918db49c64370e24720fab014762b",
    "bytes": 506090,
    "uses": [
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/ko/opponent/feralune-ko-opponent.gif",
      "format": "animated-image",
      "mime": "image/gif",
      "frameCount": 1,
      "playbackMode": "once"
    },
    "sha256": "018c46a96df48038ac53e60120d8b7d2ccd771ca57a7011f86179e6a1a5b18e0"
  },
  {
    "id": "pack:capture:creature-feralune-ko-player-gif-v1",
    "file": "capture/creatures/feralune/animations/ko/player/feralune-ko-player.gif",
    "gitBlob": "a89527515d892534d2a0d0848ea5d3ad016aada2",
    "bytes": 410070,
    "uses": [
      "editor"
    ],
    "resource": {
      "file": "capture/creatures/feralune/animations/ko/player/feralune-ko-player.gif",
      "format": "animated-image",
      "mime": "image/gif",
      "frameCount": 1,
      "playbackMode": "once"
    },
    "sha256": "abf31477a659a422cda1c42759c3317a72a1ded2985f28390f816cd72c286071"
  }
];
 const cat=json(trial,library+'data/assets/catalog/global-visual-assets.v1.json');
 assert.equal(cat.assets.filter(a=>a.resource?.file?.startsWith('capture/creatures/feralune/animations/')).length,10);
 for(const e of expected){
  const rows=cat.assets.filter(a=>a.id===e.id);assert.equal(rows.length,1,e.id);assert.deepEqual(rows[0].resource,e.resource);assert.deepEqual(rows[0].compatibility.uses,e.uses);
  const bytes=read(trial,library+'assets/library/'+e.file);assert.equal(bytes.length,e.bytes);assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),e.gitBlob);
  if(e.sha256)assert.equal(sha256(bytes),e.sha256);
  assert.equal(active.includes(e.id),e.uses.includes('combat'),e.id);
  assert.equal(fs.existsSync(path.join(trial,owner+'assets/library/'+e.file)),false,'no duplicate author media');
 }
 const d=json(trial,'assets/gensrpg/capture-v2/delivery-manifest.json');
 const bundle=json(trial,d.combatEncounterBundle.path);
 assert.equal(bundle.creatureTransfers.filter(x=>x.draft.id==='feralune').length,1);
 for(const root of ['vendor/combat-lab/','vendor/exploration-lab/combat-preview/'])assert.equal(fs.existsSync(path.join(trial,root+'Feralune_animations_originales.zip')),false);
});


test('PWA transports exact official hero refresh owner with twelve official models and no duplicated hero sprites',()=>{
 const root='vendor/exploration-lab/';
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 assert.equal(pins.exploration.certifiedCiRun,51590236699);
 const gitBlob=bytes=>crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 for(const [rel,expected] of Object.entries({
  'src/actors/hero-editor-v1.js':'c58ddb77c24181016f249e1fa18734a3c065a0ea',
  'src/actors/official-hero-presets-v1.js':'55aa4e2a88552b48f3b5af60896434f04ae76eaa',
  'src/actors/official-hero-sprite-history-v1.js':'75f5e78631b02ee1c8b1a90c96f11f8ae88d0094',
  'src/render/sculpt-altitude-visual.js':'f86294651fe40a5d78ff35fd40ff78e810c89bff',
  'src/storage/user-hero-store-v1.js':'b87683c8042962b337f3331e95c840d113c75ead',
  'assets/exploration/actors/official/catalog.json':'c2c23ea02cf423f8853e708fb619f19c9afee152'
 }))assert.equal(gitBlob(read(trial,root+rel)),expected,rel);
 const cat=json(trial,root+'assets/exploration/actors/official/catalog.json');
 assert.equal(cat.heroes.length,12);
 const paths=cat.heroes.flatMap(hero=>Object.values(hero.directions).flat());
 assert.equal(paths.length,576);assert.equal(new Set(paths).size,576);
 for(const rel of paths)assert.ok(read(trial,root+rel).length>0,rel);
 const historyText=read(trial,root+'src/actors/official-hero-sprite-history-v1.js').toString('utf8');
 const history=JSON.parse(historyText.split('export const OFFICIAL_HERO_SPRITE_HISTORY_V1=')[1].trim().replace(/;$/,''));
 const blue=cat.heroes.find(h=>h.id==='hero.official.01_heros_bleu');
 const bluePaths=['N','NE','E','SE','S','SW','W','NW'].flatMap(d=>blue.directions[d]);
 assert.equal(bluePaths.length,48);
 assert.deepEqual(bluePaths.map(rel=>{const b=read(trial,root+rel);return [b.length,gitBlob(b)];}),history[blue.id].current);
 assert.ok(history[blue.id].legacy.some(frames=>frames[0][1]==='e8bdd8260e7a6653b5487e31fa9d1469e66fe876'));
 assert.match(read(trial,root+'src/render/sculpt-altitude-visual.js').toString('utf8'),/SCULPT_MAP_HERO_BASE_SCALE=1;/);
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(previewPin.officialVisuals.sha,'089ad3255e6902ed54e9c76f388b9382c47dc9ee');
});


test('native world manager ships exact search, sort and per-world export from Exploration',()=>{
 const dir='vendor/exploration-lab/';
 const b=read(trial,dir+'src/builder/world-library-view-v1.js');
 assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),'34b6f6a93de558d498cf25a61650a3a95ef8c0b0');
 const html=read(trial,dir+'world-assembler.html').toString('utf8');
 for(const id of ['world-library-search','world-library-sort','world-library-export','world-library-delete'])assert.ok(html.includes('id="'+id+'"'));
 assert.ok(html.includes('Gérer mes mondes'));
});


test('PWA ships exact native swept decor contact and hero alpha owners without changing occlusion',()=>{
 const dir='vendor/exploration-lab/';
 for(const [rel,expected] of Object.entries({
  "src/actors/map-actor-image-analysis.js": "df07d741c0327bf1454548c37227cdb6897f52b8",
  "src/core/collision.js": "2d652317431c13de146188ecbeeeb861bc52d72e",
  "src/core/movement.js": "817d8102592f25e8a6c21cebea9131e5c4aabd34",
  "src/core/world-object-contact-mask-v1.js": "633ed293a4af1b798268f9a252940434375bdebb",
  "src/render/sculpt-local-hero-occlusion-v1.js": "ad6c0b7cb66c5c44be27dae283e1681853b1cad9"
})){
  const b=read(trial,dir+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 assert.equal(pins.exploration.certifiedCiRun,51590236699);
});


test('PWA carries the certified Carglasse balance and single active sprite size/shadow owners',()=>{
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(pins.combat.certifiedCiRun,51457576012);
 assert.equal(pins.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 const root='vendor/combat-lab/';
 for(const [rel,expected] of Object.entries({
  'src/ui/capture-editor-human-v2.js':'33394e962ee1a5840325884be78fd7745b77fb24',
  'src/ui/demo-app.js':'5ae94756e8ba3d5137da2c810a3ca83c773e2ebb',
  'src/adapters/renderer/dom-ground-shadow-v2.js':'1b7c291f1b98b10b6070bf504c3dece031957b84',
  'src/adapters/renderer/dom-creature-movement-visual-v1.js':'b3a5bb862c34c9805686130819d6c8f5d0951eaa',
  'src/assets/creature-idle-preview-v1.js':'192db3c052d3841395d55e8fb8852efa9f91be86'
 })){
  const b=read(trial,root+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const brume=json(trial,root+'data/capture/showcase/carglasse-brume-cristalline.capture-skill-transfer-v1.json').draft;
 assert.match(brume.description,/uniquement si elle se déplace/);
 assert.equal(brume.presentation.visual.icon.assetId,'pack:capture:icon-skill-brouillard-givrant-01');
 assert.equal(brume.presentation.visual.cast.assetId,'pack:capture:sprite-boule-de-neige-cast-01');
});


test('PWA ships native automatic decor shadow anchor with opt-in lighting and original manual profiles',()=>{
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 assert.equal(pins.exploration.certifiedCiRun,51590236699);
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 const dir='vendor/exploration-lab/';
 for(const [rel,expected] of Object.entries({
  'sculpt-lab.html':'1120c6e6b7ffe0022b73f9adf3b744c1527809ee',
  'src/sculpt-lab-main.js':'f62f5dd681a8225113e19b032153f376a9033777',
  'src/render/sculpt-static-visual-bounds-v1.js':'ff7a49e599e8263ad34b89c9a1bba8dfb58c0a14',
  'src/render/world-object-renderer.js':'fc55c19d5d81c7250f1162adac7eecdada3cd0bb',
  'src/render/world-object-shadow-silhouette-v1.js':'ce13f8bb9bddea4e1447904dce4fa1cc30cb7643',
  'src/world/world-lighting-v1.js':'f85053f689bdc4e9478f6ed61980e77fb16768a2'
 })){
  const b=read(trial,dir+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const html=read(trial,dir+'sculpt-lab.html').toString('utf8');
 assert.ok(html.includes('id="world-light-autoShadowAnchor"'));
 const lighting=read(trial,dir+'src/world/world-lighting-v1.js').toString('utf8');
 assert.ok(lighting.includes('autoShadowAnchor:false'));
 assert.ok(lighting.includes('raw.autoShadowAnchor===true'));
});


test('PWA ships exact native solid contact depth renderer without replacing collision authority',()=>{
 const dir='vendor/exploration-lab/';
 for(const [rel,expected] of Object.entries({
  'src/render/sculpt-solid-contact-depth-v1.js':'2f9721ba9d9e4d90715e183c0848e56c15df2cb1',
  'src/sculpt-lab-main.js':'f62f5dd681a8225113e19b032153f376a9033777',
  'src/core/collision.js':'2d652317431c13de146188ecbeeeb861bc52d72e',
  'src/core/world-object-contact-mask-v1.js':'633ed293a4af1b798268f9a252940434375bdebb'
 })){
  const b=read(trial,dir+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 assert.equal(pins.exploration.certifiedCiRun,51590236699);
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
});

test('PWA ships exact certified portable world and PNJ dependency owners',()=>{
 const root='vendor/exploration-lab/';
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.exploration.sha,'69c7faf3d59bceca22d5f3ec77703596b0a76dba');
 assert.equal(pins.exploration.certifiedCiRun,51590236699);
 for(const [rel,expected] of Object.entries({
  'src/builder/world-assembler-main.js':'907f1540fb6799d5ee1161d6b6e3590743ab3b38',
  'src/storage/user-npc-store-v1.js':'21047e9d7b85d57e2bebc016752492fe06cc8175',
  'src/actors/user-npc-definition-v1.js':'52b76b10c0dd9e1746044470536afa450cc04726',
  'src/builder/world-arena-portable-export-v1.js':'493d67ccd787e72227b985c0d3dd4544064f068f',
  'src/builder/exploration-universe-world-projects-v1.js':'2e47266aae36c4f81d5429f973ad4e06b0eabe69',
  'src/storage/world-document-authoring-access-v1.js':'650e7e990e1c5ac597b26b4f6ad28d220e3ed09d'
 })){
  const bytes=read(trial,root+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),expected,rel);
 }
});


test('PWA stages the exclusive idle owner and static model only as fallback',()=>{
 const pins=json(trial,'assets/gensrpg/capture-v2/source-pins-v1.json');
 assert.equal(pins.combat.sha,'e12c68b89c8aa821f843f346a4d0fd0bf2475449');
 assert.equal(pins.combat.certifiedCiRun,51457576012);
 const helper=read(trial,'vendor/combat-lab/src/assets/creature-idle-preview-v1.js').toString('utf8');
 const renderer=read(trial,'vendor/combat-lab/src/adapters/renderer/dom-creature-movement-visual-v1.js').toString('utf8');
 const editor=read(trial,'vendor/combat-lab/src/ui/capture-editor-human-v2.js').toString('utf8');
 assert.match(helper,/export function creatureIdleAssetIdForViewV1/);
 assert.match(renderer,/image\.style\.visibility\s*=\s*"hidden"/);
 assert.match(renderer,/image\.style\.visibility\s*=\s*originalVisibility/);
 assert.match(editor,/fixed\.disabled=active/);
 assert.match(editor,/creatureIdleAssetIdForViewV1/);
});

 test('Polocendre V8 uses the two original stable IDs and exact native Release bytes',()=>{
 const lib='vendor/exploration-lab/capture-assets/';
 const cat=json(trial,lib+'data/assets/catalog/global-visual-assets.v1.json');
 const descriptorBytes=read(root,'release-packs/polocendre-v8-512.json');
 const descriptor=JSON.parse(descriptorBytes);
 const pin=previewPin.releaseMediaPacks.find(x=>x.id==='polocendre-v8-512');
 assert.equal(pin.sha256,sha256(descriptorBytes));
 const proof=json(trial,'bridge-transport-manifest.v1.json').assets.releaseMediaPacks.find(x=>x.id===pin.id);
 assert.equal(proof.sha256,pin.sha256);assert.equal(proof.media.length,2);
 const prefix='capture/creatures/cheval-de-feu/release-v8/';
 assert.equal(cat.assets.filter(a=>a.resource?.file?.startsWith(prefix)).length,2);
 for(const row of descriptor.media){
  const matches=cat.assets.filter(a=>a.id===row.id);assert.equal(matches.length,1);
  const file=prefix+'idle-'+row.view+'.webp';assert.equal(matches[0].resource.file,file);
  assert.equal(matches[0].resource.format,'animated-image');
  const raw=read(trial,lib+'assets/library/'+file);assert.equal(raw.length,row.bytes);assert.equal(sha256(raw),row.sha256);
  assert.equal(proof.media.find(x=>x.assetId===row.id)?.sha256,row.sha256);
 }
 for(const old of ['capture/creatures/cheval-de-feu/animations/idle/opponent/polocendre_idle_face.gif','capture/creatures/cheval-de-feu/animations/idle/player/polocendre_idle_dos.gif'])assert.ok(!cat.assets.some(a=>a.resource?.file===old));
 });


test('Manteor V1 ships eight exact Release-backed animations (with flight) with new stable IDs and no binary in Git',()=>{
 const lib='vendor/exploration-lab/capture-assets/';
 const cat=json(trial,lib+'data/assets/catalog/global-visual-assets.v1.json');
 const descriptorBytes=read(root,'release-packs/manteor-v1.json');
 const descriptor=JSON.parse(descriptorBytes);
 const pin=previewPin.releaseMediaPacks.find(x=>x.id==='manteor-v1');
 assert.equal(pin.sha256,sha256(descriptorBytes));
 const proof=json(trial,'bridge-transport-manifest.v1.json').assets.releaseMediaPacks.find(x=>x.id===pin.id);
 assert.equal(proof.sha256,pin.sha256);assert.equal(proof.media.length,8);
 const prefix='capture/creatures/manteor/release-v1/';
 assert.equal(cat.assets.filter(a=>a.resource?.file?.startsWith(prefix)).length,8);
 for(const row of descriptor.media){
  const matches=cat.assets.filter(a=>a.id===row.id);assert.equal(matches.length,1);
  assert.ok(matches[0].resource.file.startsWith(prefix));
  assert.equal(proof.media.find(x=>x.assetId===row.id)?.file,matches[0].resource.file);
  assert.equal(sha256(read(trial,lib+'assets/library/'+matches[0].resource.file)),proof.media.find(x=>x.assetId===row.id).sha256);
 }
 assert.deepEqual(descriptor.sources.map(x=>x.tag),['human_insect']);
});


test('combined Pages shares the byte-identical Dungeon creature art with the root instead of shipping a second copy',()=>{
 const rootCreatures=path.join(trial,'../../assets/dungeon/creatures');
 if(!fs.existsSync(rootCreatures))return;
 assert.equal(fs.existsSync(path.join(trial,'assets/dungeon/creatures')),false,'duplicate preview Dungeon art');
 const report=json(trial,'shared-root-dungeon-creatures.v1.json');
 assert.equal(report.schema,'shared-root-dungeon-creatures-v1');
 assert.ok(report.files>0&&report.bytes>0);
 assert.ok(fs.readdirSync(rootCreatures).length>=report.files,'every shared file must exist at the root');
 const index=read(trial,'index.html').toString('utf8');
 assert.ok(index.includes('../../assets/dungeon/creatures/'));
 assert.equal(index.replaceAll('../../assets/dungeon/creatures/','').includes('assets/dungeon/creatures/'),false);
 for(const rel of report.consumers)assert.equal(read(trial,rel).toString('utf8').replaceAll('../../assets/dungeon/creatures/','').includes('assets/dungeon/creatures/'),false,rel);
});


test('PWA ships the certified native KO editor and independent face/back controls',()=>{
 const html=read(trial,'vendor/combat-lab/examples/dom-demo/capture-editor-v2.html').toString('utf8');
 for(const side of ['front','back'])for(const field of ['visual','scale','speed','play','preview'])assert.ok(html.includes('data-creature-ko-'+side+'-'+field));
 for(const [rel,expected] of Object.entries({
  'src/contracts/creature-ko-visual-v1.js':'691bd8988de59df40c4725644ca4c5aae09c2347',
  'src/assets/creature-ko-visual-v1.js':'2d0ee62d9c44d0a90349ce78ade3f1ac96f650fe'
 })){
  const b=read(trial,'vendor/combat-lab/'+rel);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex'),expected,rel);
 }
});


test('PWA authors quests on the native map and transports exact placement groups without another world editor',()=>{
 const dir='vendor/exploration-lab/';
 const map=read(trial,dir+'sculpt-lab.html').toString('utf8');
 const world=read(trial,dir+'world-assembler.html').toString('utf8');
 const runtime=read(trial,dir+'src/world/quest-progression-v1.js').toString('utf8');
 assert.match(map,/id="mode-quests"/);assert.match(map,/id="map-quick-quest"/);
 assert.match(map,/data-quest="target-area"/);assert.match(map,/data-quest="target-group"/);
 assert.doesNotMatch(world,/id="world-quick-quest"/);
 assert.match(runtime,/pickupGroup/);assert.match(runtime,/pickupProgress/);
 const owner=read(trial,dir+'src/sculpt-lab-main.js').toString('utf8');
 assert.match(owner,/mountWorldQuickQuestV1/);assert.match(owner,/sculptWorldPersistence\.transition/);
});


test('PWA ships the certified global skill FX preview and native asset resolver',()=>{
 const dir='vendor/combat-lab/src/ui/';
 const preview=read(trial,dir+'capture-fx-library-preview-v1.js');
 assert.equal(crypto.createHash('sha1').update('blob '+preview.length+String.fromCharCode(0)).update(preview).digest('hex'),'b057885da83e982a5806e9fa5868055168b41e2c');
 assert.match(preview.toString('utf8'),/assets\.filter\(a => available\.has\(a\.id\)\)/);
 assert.match(read(trial,dir+'capture-editor-human-v2.js').toString('utf8'),/installReleaseFX\(root, assets, previewUrl\)/);
});
