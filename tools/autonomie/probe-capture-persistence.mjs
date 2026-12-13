// Monster Capture module: native Exploration storage owners, disposable profile; Monster Invoc reference fixture only.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=resolve(process.argv[2]||'_site');
const report=resolve(process.argv[3]||'offline-capture-persistence.json');
const profile=await mkdtemp(join(tmpdir(),'gensrpg-capture-offline-'));
let restoreProfile,uiImportProfile,performanceProfile;
const placementModule=join(root,'preview/capture-v2-pr225/vendor/exploration-lab/src/world/world-object-placement-model.js');
let originalPlacementModule;
const candidateSource="\n// Disposable A/B candidate only. No second placement authority.\n// Cache only plain deeply frozen inputs, keyed by both object identities.\n// A catalog may be replaced or change the definition returned by get().\nconst immutablePlacementInputs=new WeakSet();\nfunction isImmutablePlacementInput(value){\n if(value===null||typeof value!=='object')return typeof value!=='function';\n if(immutablePlacementInputs.has(value))return true;\n const proto=Object.getPrototypeOf(value);\n if((proto!==Object.prototype&&proto!==Array.prototype&&proto!==null)||!Object.isFrozen(value))return false;\n for(const d of Object.values(Object.getOwnPropertyDescriptors(value))){\n  if(!('value' in d)||!isImmutablePlacementInput(d.value))return false;\n }\n immutablePlacementInputs.add(value);return true;\n}\nconst placementResults=new WeakMap();\nlet placementCacheHits=0,placementCacheMisses=0;\nexport function __offlinePlacementCacheStats(){return {hits:placementCacheHits,misses:placementCacheMisses};}\nexport function resolveWorldObjectPlacement(placement,catalog=objectDefinitionCatalogV1){\n const definition=placement&&catalog?.get?.(placement.objectDefinitionId);\n if(!definition||!isImmutablePlacementInput(placement)||!isImmutablePlacementInput(definition))\n  return __offlineResolveUncached(placement,catalog);\n const prior=placementResults.get(placement);\n if(prior?.definition===definition){placementCacheHits++;return prior.value;}\n placementCacheMisses++;\n const value=__offlineResolveUncached(placement,catalog);\n placementResults.set(placement,{definition,value});\n return value;\n}\n";
async function installPlacementExperiment(){
 const original=await readFile(placementModule,'utf8');
 const anchor='export function resolveWorldObjectPlacement(';
 assert.equal(original.split(anchor).length,2,'Unexpected placement resolver source');
 originalPlacementModule=original;
 await writeFile(placementModule,original.replace(anchor,'export function __offlineResolveUncached(')+candidateSource);
}

const origin='http://127.0.0.1:18766';
const base='/preview/capture-v2-pr225/vendor/exploration-lab/';
const server=spawn(process.execPath,[fileURLToPath(new URL('./serve-local.mjs',import.meta.url)),root,'18766'],{stdio:['ignore','pipe','inherit']});
const result={scope:'Monster Capture; native world and NPC image storage; separate JSON and NPC bundle restore with fixture-only relink; plus native world assembler UI rename/export/import; not full universe backup, full editor coverage, gameplay or cloud sync',blocked:{},pageErrors:[],checks:{},passed:false};
let context;
const bump=k=>result.blocked[k]=(result.blocked[k]||0)+1;
async function launch(profileDir=profile){
 context=await chromium.launchPersistentContext(profileDir,{headless:true,serviceWorkers:'block',viewport:{width:1280,height:720}});
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(/^https?:$/.test(u.protocol)&&u.origin!==origin){bump(u.origin);return route.abort('internetdisconnected');}
  return route.continue();
 });
 await context.routeWebSocket('**/*',ws=>{bump(new URL(ws.url()).origin);ws.close();});
 const page=context.pages()[0]||await context.newPage();
 page.on('pageerror',e=>result.pageErrors.push(e.message));
 const response=await page.goto(origin+base+'world-assembler.html',{waitUntil:'domcontentloaded',timeout:45000});
 assert.equal(response?.status(),200);
 return page;
}
try{
 await new Promise((ok,fail)=>{
  const t=setTimeout(()=>fail(Error('Local server startup timeout')),10000);
  server.once('error',e=>{clearTimeout(t);fail(e);});
  server.once('exit',c=>{clearTimeout(t);fail(Error('Local server exited '+c));});
  server.stdout.on('data',d=>{if(String(d).includes('Local release only:')){clearTimeout(t);ok();}});
 });
 let page=await launch();
 const fixture=await page.evaluate(async()=>{
  const [{createBlankWorldBuilderDraft},{openWorldDocumentReleaseAccessV1},
   {importUserNpcBundleV1,exportUserNpcBundleV1},{createUserNpcStoreV1}]=await Promise.all([
   import('./src/builder/world-builder-draft.js'),import('./src/storage/world-document-release-access-v1.js'),
   import('./src/actors/user-npc-definition-v1.js'),import('./src/storage/user-npc-store-v1.js')]);
  const id='npc.user.'+crypto.randomUUID();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#567';ctx.fillRect(256,128,512,768);
  const png=canvas.toDataURL('image/png').split(',')[1];
  const npc={schema:'gensrpg.map-actor-npc.v1',version:1,kind:'wild',name:'Offline test',
   movement:{mode:'wander',radius:90},dialogue:'Offline',questId:'',trainerTeamId:'',merchantId:'',
   wildBehavior:{mode:'aggressive',detectionRadius:100,disengageRadius:180,returnHome:true,cooldownSeconds:8},
   wildCreature:{creatureId:'gorice',level:10,npcInstance:{schema:'capture-npc-opponent-instance-v1',statAllocations:{health:150,speed:20,glace:15,defense:50}}}};
  const imported=importUserNpcBundleV1(JSON.stringify({
   schema:'gensrpg-exploration-user-npc-bundle-v1',version:1,
   definition:{schema:'gensrpg-exploration-user-npc-v1',version:1,id,name:'Offline test',role:'wild',
    mapVisual:{schemaVersion:1,assetId:id+'.base',role:'npc',animation:{mode:'image'},
     targetHeight:62,mirrorHorizontal:true,sourceFacingX:-1,anchorOverride:{x:null,y:null},
     shadow:{enabled:true,widthRatio:.58,heightRatio:.16,opacity:.24},
     motion:{idleAmplitude:.1,walkAmplitude:3.2,idleFrequency:1.25,walkFrequency:5.4}},
    npc,assets:[{id:id+'.base',width:1024,height:1024,mimeType:'image/png',base64:png}]}
  }));
  const store=createUserNpcStoreV1();await store.put(imported);
  const stored=await store.get(imported.id);
  if(!stored)throw Error('NPC not stored for canonical imported ID: '+imported.id);
  const world=createBlankWorldBuilderDraft({id:'offline-world-'+crypto.randomUUID(),width:36*28,height:24*21});
  const area=world.areas.find(a=>a.id===world.initialAreaId);
  const spawn=area.spawns.find(s=>s.id===world.initialSpawnId);
  const actorId=crypto.randomUUID();
  area.actors.push({id:actorId,actorDefinitionId:stored.id,x:spawn.x+70,y:spawn.y,npc:null});
  const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
  if(!access.durable)throw Error('Durable WorldDocument owner unavailable');
  await access.saveDraft(world,await access.readDraft());
  if((await access.readDraft())?.id!==world.id)throw Error('World not committed');
  const exported=JSON.parse(await exportUserNpcBundleV1(stored)).definition;
  return {id:stored.id,worldId:world.id,actorId,png,stored:exported};
 });
 assert.ok(fixture.stored.assets?.some(a=>a.id===fixture.stored.mapVisual.assetId&&a.base64===fixture.png),'image bytes not present in native NPC store');
 result.checks.nativeWorldAndImageCommitted=true;
 await context.close();context=null;
 page=await launch();
 const reopened=await page.evaluate(async({id,actorId})=>{
  const [{openWorldDocumentReleaseAccessV1},{createUserNpcStoreV1},{exportUserNpcBundleV1}]=await Promise.all([
   import('./src/storage/world-document-release-access-v1.js'),import('./src/storage/user-npc-store-v1.js'),import('./src/actors/user-npc-definition-v1.js')]);
  const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
  if(!access.durable)throw Error('Durable owner unavailable after restart');
  const world=await access.readDraft();
  const actor=world?.areas.flatMap(a=>a.actors||[]).find(a=>a.id===actorId);
  const stored=await createUserNpcStoreV1().get(id);
  if(!stored)throw Error('NPC not found after restart: '+id);
  return {worldId:world?.id,actorDefinitionId:actor?.actorDefinitionId,stored:JSON.parse(await exportUserNpcBundleV1(stored)).definition};
 },{id:fixture.id,actorId:fixture.actorId});
 assert.equal(reopened.worldId,fixture.worldId);
 assert.equal(reopened.actorDefinitionId,fixture.id);
 assert.deepEqual(reopened.stored,fixture.stored);
 assert.ok(reopened.stored.assets.some(a=>a.id===reopened.stored.mapVisual.assetId&&a.base64===fixture.png),'image bytes differ after restart');
 result.checks.worldPlacementAndImageSurviveBrowserRestart=true;
 // Native JSON world and NPC bundle are separate contracts. Never claim that
 // the world JSON alone carries the NPC media, or change the real user's data.
 const backup=await page.evaluate(async id=>{
  const [{serializeWorldBuilderDraft},{openWorldDocumentReleaseAccessV1},{createUserNpcStoreV1},{exportUserNpcBundleV1}]=await Promise.all([
   import('./src/builder/world-builder-draft.js'),import('./src/storage/world-document-release-access-v1.js'),
   import('./src/storage/user-npc-store-v1.js'),import('./src/actors/user-npc-definition-v1.js')]);
  const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
  return {worldJson:serializeWorldBuilderDraft(await access.readDraft()),
   npcJson:await exportUserNpcBundleV1(await createUserNpcStoreV1().get(id))};
 },fixture.id);
 await context.close();context=null;
 restoreProfile=await mkdtemp(join(tmpdir(),'gensrpg-capture-restore-'));
 page=await launch(restoreProfile);
 const restored=await page.evaluate(async({backup,actorId,oldId})=>{
  const [{importWorldBuilderDocument,serializeWorldBuilderDraft},{openWorldDocumentReleaseAccessV1},
   {createUserNpcStoreV1},{importUserNpcBundleV1,exportUserNpcBundleV1}]=await Promise.all([
   import('./src/builder/world-builder-draft.js'),import('./src/storage/world-document-release-access-v1.js'),
   import('./src/storage/user-npc-store-v1.js'),import('./src/actors/user-npc-definition-v1.js')]);
  const world=importWorldBuilderDocument(backup.worldJson);
  const store=createUserNpcStoreV1();
  const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
  if(!access.durable||await store.get(oldId))throw Error('Restore profile is not isolated');
  const npc=importUserNpcBundleV1(backup.npcJson);
  if(npc.id===oldId)throw Error('Native import must mint a new ID');
  const actor=world.areas.flatMap(a=>a.actors||[]).find(a=>a.id===actorId);
  if(!actor||actor.actorDefinitionId!==oldId)throw Error('World JSON lost original placement');
  // Explicit fixture-only relink: native NPC import mints a new identity.
  // This is not a production whole-universe restore implementation.
  actor.actorDefinitionId=npc.id;
  await store.put(npc);
  await access.saveDraft(world,await access.readDraft());
  const saved=await access.readDraft();
  return {worldId:saved.id,actor:saved.areas.flatMap(a=>a.actors||[]).find(a=>a.id===actorId),
   npcId:npc.id,worldJson:serializeWorldBuilderDraft(saved),
   npc:JSON.parse(await exportUserNpcBundleV1(await store.get(npc.id))).definition};
 },{backup,actorId:fixture.actorId,oldId:fixture.id});
 assert.equal(restored.worldId,fixture.worldId);
 assert.equal(restored.actor.actorDefinitionId,restored.npcId);
 assert.ok(restored.npc.assets.some(a=>a.id===restored.npc.mapVisual.assetId&&a.base64===fixture.png),'restored image bytes differ');
 const expectedWorld=JSON.parse(backup.worldJson);
 expectedWorld.areas.flatMap(a=>a.actors||[]).find(a=>a.id===fixture.actorId).actorDefinitionId=restored.npcId;
 assert.deepEqual(JSON.parse(restored.worldJson),expectedWorld);
 result.checks.nativeJsonAndNpcBundleRestoreWithExplicitRelink=true;
 // Exercise the actual UI (not just the storage API). Reopen the restored
 // profile so the assembler reads the document committed above.
 await context.close();context=null;
 page=await launch(restoreProfile);
 const uiName='offline-ui-'+fixture.worldId;
 await page.waitForFunction(id=>document.querySelector('#world-name')?.value===id,fixture.worldId,{timeout:20000});
 await page.locator('#world-name').fill(uiName);
 await page.locator('#world-name').press('Tab');
 await page.waitForFunction(()=>document.querySelector('#save-state')?.textContent.includes('Monde sauvegardé localement'),null,{timeout:20000});
 await context.close();context=null;
 page=await launch(restoreProfile);
 await page.waitForFunction(id=>document.querySelector('#world-name')?.value===id,uiName,{timeout:20000});
 result.checks.worldAssemblerUiRenameSurvivesRestart=true;
 await page.locator('details.world-file-actions > summary').click();
 const downloadPromise=page.waitForEvent('download',{timeout:20000});
 await page.locator('#export-world').click();
 const download=await downloadPromise;
 const exportPath=join(restoreProfile,'ui-export.world.json');
 await download.saveAs(exportPath);
 const uiExport=await readFile(exportPath,'utf8');
 assert.ok(uiExport.includes(uiName),'UI export did not contain edited world ID');
 result.checks.worldAssemblerUiExportDownload=true;
 await context.close();context=null;
 uiImportProfile=await mkdtemp(join(tmpdir(),'gensrpg-capture-ui-import-'));
 page=await launch(uiImportProfile);
 await page.waitForFunction(()=>!!document.querySelector('#world-name')?.value,null,{timeout:20000});
 await page.locator('#import-world').setInputFiles({name:'ui-export.world.json',mimeType:'application/json',buffer:Buffer.from(uiExport)});
 await page.waitForFunction(id=>document.querySelector('#world-name')?.value===id,uiName,{timeout:20000});
 await page.waitForFunction(()=>document.querySelector('#save-state')?.textContent.includes('Monde sauvegardé localement'),null,{timeout:20000});
 await context.close();context=null;
 page=await launch(uiImportProfile);
 await page.waitForFunction(id=>document.querySelector('#world-name')?.value===id,uiName,{timeout:20000});
 const importedWorld=await page.evaluate(async()=>{
  const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
  const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
  return await access.readDraft();
 });
 assert.equal(importedWorld.id,uiName);
 assert.ok(importedWorld.areas.flatMap(a=>a.actors||[]).some(a=>a.id===fixture.actorId),'UI roundtrip lost actor placement');
 // World JSON does not carry the separately stored NPC image bundle.
 result.checks.worldAssemblerUiImportSurvivesRestart=true;
 // Separate functional media/encounter fixtures from the movement baseline.
 // An aggressive NPC can legitimately pause navigation while a battle is open.
 // Use the canonical world owner and an independent blank world, no mock engine.
 // Factorial comparison: change one variable at a time (actor count or
 // renderer CPU budget), then compare the existing cache candidate.
 const scenarios=[
  ['empty','performance',0,1,'nativeExploration','Baseline'],
  ['author-forest','performanceDense',0,1,'nativeExplorationDense','Baseline'],
  ['author-forest-npc','performancePopulated',24,1,'nativeExplorationPopulated','Baseline'],
  ['author-forest-npc48','performance48',48,1,'nativeExploration48','Baseline'],
  ['author-forest-stress0','performanceStress0',0,4,'nativeExplorationStress0','Baseline'],
  ['author-forest-stress24','performanceStress24',24,4,'nativeExplorationStress24','Baseline'],
  ['author-forest-stress','performanceStress',48,4,'nativeExplorationStress','Baseline'],
  ['author-forest-cache','performanceDenseCandidate',0,1,'nativeExplorationCacheCandidate',''],
  ['author-forest-stress-cache','performanceStressCandidate',48,4,'nativeExplorationStressCacheCandidate','']
 ];
 for(const [scenario,perfKey,npcCount,cpuRate,checkPrefix,checkSuffix] of scenarios){
 const stress=cpuRate>1,candidate=scenario.endsWith('-cache');
 result[perfKey]={schema:'gensrpg-exploration-runtime-baseline-v1',scenario,
  scope:'headless CI, isolated native map, zero random encounters, optional peaceful wandering NPCs, idle and keyboard movement, native engine counters and sampled JS self-time; not GPU/device FPS, combat, or a performance acceptance threshold',
  environment:{platform:process.platform,arch:process.arch,viewport:{width:1280,height:720},cpuThrottleRate:cpuRate,throttleScope:'after native startup; Chromium renderer CPU only, not a physical mobile device'},status:'pending'};
 const perf=result[perfKey];
 await context.close();context=null;
 if(candidate&&originalPlacementModule===undefined)await installPlacementExperiment();
 if(performanceProfile)await rm(performanceProfile,{recursive:true,force:true});
 performanceProfile=await mkdtemp(join(tmpdir(),'gensrpg-capture-performance-'));
 page=await launch(performanceProfile);
 try{
  await page.waitForFunction(()=>!!window.__worldAssemblerProbe?.(),null,{timeout:20000});
  const fixtureInfo=await page.evaluate(async ({scenario,npcFixture,npcCount})=>{
   const [{createBlankWorldBuilderDraft},{openWorldDocumentReleaseAccessV1}]=await Promise.all([
    import('./src/builder/world-builder-draft.js'),import('./src/storage/world-document-release-access-v1.js')]);
   let world=createBlankWorldBuilderDraft({id:'offline-perf-'+crypto.randomUUID(),width:36*28,height:24*21});
   let presetInfo=null;
   if(scenario!=='empty'){
    const [{builtinSculptMapPresets},{createWorldAreaFromSculptMapPreset},{setWorldInitialArea,createWorldBuilderDraft}]=await Promise.all([
     import('./src/builder/sculpt-builtin-map-presets.js'),import('./src/builder/sculpt-map-preset-library.js'),import('./src/builder/world-builder-draft.js')]);
    const preset=builtinSculptMapPresets().find(p=>p.id==='map-preset-109');
    if(!preset)throw Error('Author forest preset not present in reviewed release');
    const before=new Set(world.areas.map(a=>a.id));
    world=createWorldAreaFromSculptMapPreset(world,preset,{name:'Performance forest',initializeEncounters:false});
    const area=world.areas.find(a=>!before.has(a.id)&&a.kind==='exterior');
    if(!area||!area.objects.length)throw Error('Forest preset is not populated');
    world=setWorldInitialArea(world,area.id);
    // Keep authored geometry, sprites, portals and collisions, but exclude
    // actors in this rendering baseline to avoid combat pauses. Test copy only.
    world=createWorldBuilderDraft({...world,areas:world.areas.map(a=>({...a,actors:[]}))});
    presetInfo={id:preset.id,name:preset.name};
   }
   if(npcCount){
    const [{importUserNpcBundleV1},{createUserNpcStoreV1},{createWorldBuilderDraft}]=await Promise.all([
     import('./src/actors/user-npc-definition-v1.js'),import('./src/storage/user-npc-store-v1.js'),import('./src/builder/world-builder-draft.js')]);
    const definition=structuredClone(npcFixture);
    definition.name='Performance peaceful NPC';
    definition.npc={...definition.npc,name:definition.name,wildBehavior:{...definition.npc.wildBehavior,mode:'pacific'},movement:{mode:'wander',radius:90,speed:38}};
    const npc=importUserNpcBundleV1(JSON.stringify({schema:'gensrpg-exploration-user-npc-bundle-v1',version:1,definition}));
    await createUserNpcStoreV1().put(npc);
    const area=world.areas.find(a=>a.id===world.initialAreaId);
    // A deterministic grid in the authored forest, leaving the entry clear.
    // Shared sprite tests many actors rather than texture diversity.
    const cols=npcCount===48?8:6,rows=Math.ceil(npcCount/cols);
    const actors=Array.from({length:npcCount},(_,i)=>({id:crypto.randomUUID(),actorDefinitionId:npc.id,
     x:area.width*(.22+.60*(i%cols)/(cols-1)),y:area.height*(.18+.57*Math.floor(i/cols)/(rows-1)),npc:null}));
    world=createWorldBuilderDraft({...world,areas:world.areas.map(a=>a.id===area.id?{...a,actors}:a)});
   }
   for(const area of world.areas){area.encounters={...area.encounters,randomEnabled:false};}
   const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
   if(!access.durable)throw Error('Performance fixture storage unavailable');
   await access.saveDraft(world,await access.readDraft());
   const saved=await access.readDraft();
   if(saved?.id!==world.id||saved.areas.some(a=>a.encounters?.randomEnabled!==false)||saved.areas.reduce((n,a)=>n+a.actors.length,0)!==npcCount)throw Error('Invalid performance fixture');
   const area=saved.areas.find(a=>a.id===saved.initialAreaId);
   return {id:saved.id,preset:presetInfo,area:{id:area.id,width:area.width,height:area.height,objects:area.objects.length,actors:area.actors.length},areas:saved.areas.length};
  },{scenario,npcCount,npcFixture:npcCount?fixture.stored:null});
  const perfWorldId=fixtureInfo.id;
  perf.fixture=fixtureInfo;
  await context.close();context=null;
  page=await launch(performanceProfile);
  await page.waitForFunction(id=>window.__worldAssemblerProbe?.().worldId===id,perfWorldId,{timeout:20000});
  if(candidate){
   perf.cacheParity=await page.evaluate(async()=>{
    const [m,{openWorldDocumentReleaseAccessV1},{objectDefinitionCatalogV1}]=await Promise.all([
     import('./src/world/world-object-placement-model.js'),import('./src/storage/world-document-release-access-v1.js'),
     import('./src/objects/object-definition-catalog.js')]);
    const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
    const world=await access.readDraft();
    const entries=world.areas.flatMap(a=>a.objects);
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    for(const entry of entries){
     const p=m.normalizeWorldObjectPlacement(entry,0,objectDefinitionCatalogV1);
     if(!p)throw Error('Missing native placement');
     const expected=m.__offlineResolveUncached(p,objectDefinitionCatalogV1);
     if(!same(expected,m.resolveWorldObjectPlacement(p,objectDefinitionCatalogV1))||
        !same(expected,m.resolveWorldObjectPlacement(p,objectDefinitionCatalogV1)))throw Error('Cached placement differs: '+p.id);
     const mutable=JSON.parse(JSON.stringify(p));
     mutable.transform.x+=17;
     if(!same(m.__offlineResolveUncached(mutable,objectDefinitionCatalogV1),m.resolveWorldObjectPlacement(mutable,objectDefinitionCatalogV1)))throw Error('Mutable placement differs');
     mutable.transform.x+=21;
     if(!same(m.__offlineResolveUncached(mutable,objectDefinitionCatalogV1),m.resolveWorldObjectPlacement(mutable,objectDefinitionCatalogV1)))throw Error('Edited mutable placement stale');
     const edited=m.normalizeWorldObjectPlacement(mutable,0,objectDefinitionCatalogV1);
     if(!same(m.__offlineResolveUncached(edited,objectDefinitionCatalogV1),m.resolveWorldObjectPlacement(edited,objectDefinitionCatalogV1)))throw Error('Edited immutable placement stale');
     const definition=objectDefinitionCatalogV1.get(p.objectDefinitionId);
     const alternate={get:()=>({...definition,baseSize:{width:123,height:234}})};
     if(!same(m.__offlineResolveUncached(p,alternate),m.resolveWorldObjectPlacement(p,alternate)))throw Error('Catalog replacement stale');
    }
    const stats=m.__offlinePlacementCacheStats();
    if(!stats.hits)throw Error('Candidate cache not exercised');
    return {checkedPlacements:entries.length,...stats};
   });
  }
  const started=Date.now();
  await Promise.all([page.waitForURL('**/play.html*',{timeout:30000}),page.locator('#world-play-open').click()]);
  await page.locator('#play-new').waitFor({state:'visible',timeout:20000});
  await page.waitForFunction(()=>!document.querySelector('#play-new')?.disabled,null,{timeout:20000});
  perf.playMenuReadyMs=Date.now()-started;
  const launchAt=Date.now();
  await Promise.all([page.waitForURL('**/sculpt-lab.html?play=1*',{timeout:30000}),page.locator('#play-new').click()]);
  await page.waitForFunction(id=>{
   const p=window.__sculptPlayProbe?.();
   const c=document.querySelector('#sculpt-canvas');
   return p?.active&&p.playing&&p.actor&&p.worldId===id&&p.heroVisualPrepared&&c?.width>0&&c?.height>0&&
    !document.documentElement.classList.contains('sculpt-play-booting')&&
    !document.body.classList.contains('sculpt-play-unavailable');
  },perfWorldId,{timeout:70000});
  perf.nativePlayReadyMs=Date.now()-launchAt;
  if(npcCount){
   await page.waitForFunction(n=>window.__sculptNpcWanderProbe?.().count===n,npcCount,{timeout:20000});
   perf.npcBefore=await page.evaluate(()=>window.__sculptNpcWanderProbe());
   assert.equal(perf.npcBefore.count,npcCount,'NPC runtime population mismatch');
  }
  if(stress){
   const throttle=await context.newCDPSession(page);
   await throttle.send('Emulation.setCPUThrottlingRate',{rate:cpuRate});
   // Keep the session attached until this isolated browser closes.
   await page.waitForTimeout(1000);
  }
  perf.encounterBefore=await page.evaluate(()=>window.__sculptEncounterProbe?.());
  assert.ok(!perf.encounterBefore?.pending,'Encounter already pending in performance fixture');
  perf.runtime=await page.evaluate(async()=>{
   const p=window.__sculptPlayProbe();
   const c=document.querySelector('#sculpt-canvas');
   const intervals=[];const longTasks=[];
   let observer;
   if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
    observer=new PerformanceObserver(list=>{for(const e of list.getEntries())longTasks.push(e.duration)});
    observer.observe({entryTypes:['longtask']});
   }
   const start=performance.now();
   await new Promise(resolve=>{
    let last=null,done=false;
    const finish=()=>{if(!done){done=true;resolve();}};
    const timer=setTimeout(finish,4500);
    function frame(t){
     if(done)return;
     if(last!==null)intervals.push(t-last);
     last=t;
     if(performance.now()-start>=3000){clearTimeout(timer);finish();}
     else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   });
   for(const e of observer?.takeRecords()??[])longTasks.push(e.duration);
   observer?.disconnect();
   const sorted=[...intervals].sort((a,b)=>a-b);
   const percentile=q=>sorted.length?Number(sorted[Math.floor((sorted.length-1)*q)].toFixed(2)):null;
   const resources=performance.getEntriesByType('resource');
   return {worldId:p.worldId,areaId:p.areaId,canvas:{width:c.width,height:c.height},
    frameIntervals:sorted.length,p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),
    over33Ms:intervals.filter(x=>x>33.33).length,longTasksSupported:!!observer,
    longTaskCount:observer?longTasks.length:null,longTaskTotalMs:observer?Math.round(longTasks.reduce((a,b)=>a+b,0)):null,
    resourceCount:resources.length,transferBytes:resources.reduce((a,e)=>a+(e.transferSize||0),0)};
  });
  assert.ok(perf.runtime.frameIntervals>=10,'Insufficient runtime frame samples');
  // Compare idle cadence with real keyboard movement, and sample the engine's
  // own simulation/render counters independently from browser RAF.
  // Focus the game surface without clicking a potentially interactive NPC.
  // The actual engine ignores keyboard input while a form control has focus.
  await page.bringToFront();
  perf.inputFocus=await page.evaluate(()=>{
   const initial=document.activeElement?.tagName;
   document.activeElement?.blur();
   const canvas=document.querySelector('#sculpt-canvas');
   if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=-1;
   canvas.focus({preventScroll:true});
   window.__offlineMovementKeyEvents=[];
   window.addEventListener('keydown',e=>window.__offlineMovementKeyEvents.push({
    key:e.key,accepted:e.defaultPrevented,focus:document.activeElement?.tagName, trusted:e.isTrusted
   }));
   return {initial,active:document.activeElement?.tagName,focused:document.hasFocus()};
  });
  // Try short, genuine inputs away from possible obstacles. This is a
  // discovery phase, not a bypass of collisions or a synthetic teleport.
  perf.directionProbes=[];
  let direction;
  for(const key of (scenario!=='empty'?['ArrowRight','ArrowDown','ArrowUp','ArrowLeft']:['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'])){
   const start=await page.evaluate(()=>window.__sculptNavProbe());
   assert.ok(start?.enabled&&start.player,'Native navigation unavailable');
   await page.keyboard.down(key);
   try{await page.waitForTimeout(600);}finally{await page.keyboard.up(key);}
   const end=await page.evaluate(()=>({nav:window.__sculptNavProbe(),keys:window.__offlineMovementKeyEvents.slice(-1),encounter:window.__sculptEncounterProbe?.(),dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id)}));
   const distance=Math.hypot(end.nav.player.x-start.player.x,end.nav.player.y-start.player.y);
   perf.directionProbes.push({key,distance,inputElapsedMs:end.nav.inputElapsedMs,blocked:end.nav.blocked,
    blockReason:end.nav.blockReason,activeFrames:end.nav.activeFrames,keys:end.keys,encounter:end.encounter,dialogs:end.dialogs});
   if(distance>5){direction=key;break;}
  }
  assert.ok(direction,'No traversable direction responded to keyboard; see directionProbes');
  const before=await page.evaluate(()=>window.__sculptNavProbe());
  const cdp=await context.newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval',{interval:1000});
  await cdp.send('Profiler.start');
  let movement,profile;
  try{
   await page.keyboard.down(direction);
   try{
    movement=await page.evaluate(async()=>{
     const before=window.__sculptNavProbe();
     const frames=[],engineSamples=[],longTasks=[];let last;
     let observer;
     if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
      observer=new PerformanceObserver(list=>{for(const e of list.getEntries())longTasks.push(e.duration)});
      observer.observe({entryTypes:['longtask']});
     }
     const start=performance.now();
     await new Promise(resolve=>{
      let done=false;
      const finish=()=>{if(!done){done=true;resolve();}};
      const timer=setTimeout(finish,4200);
      function tick(t){
       if(done)return;
       if(last!==undefined)frames.push(t-last);
       last=t;
       if(!engineSamples.length||t-engineSamples.at(-1).time>=250){
        const p=window.__sculptNavProbe();
        engineSamples.push({time:t,player:p.player,renderFps:p.renderFps,simulationFps:p.fps,actualSpeed:p.actualSpeed,blocked:p.blocked,blockReason:p.blockReason,inputElapsedMs:p.inputElapsedMs,actorMotion:p.actorMotion});
       }
       if(performance.now()-start>=3000){clearTimeout(timer);finish();}
       else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
     });
     const after=window.__sculptNavProbe();
     for(const e of observer?.takeRecords()??[])longTasks.push(e.duration);
     observer?.disconnect();
     const sorted=[...frames].sort((a,b)=>a-b);
     const q=n=>sorted.length?Number(sorted[Math.floor((sorted.length-1)*n)].toFixed(2)):null;
     return {before:before.player,after:after.player,frameIntervals:frames.length,p50Ms:q(.5),p95Ms:q(.95),p99Ms:q(.99),over33Ms:frames.filter(x=>x>33.33).length,longTasksSupported:!!observer,longTaskCount:observer?longTasks.length:null,longTaskTotalMs:observer?Math.round(longTasks.reduce((a,b)=>a+b,0)):null,engineSamples};
    });
   }finally{await page.keyboard.up(direction);}
  }finally{
   ({profile}=await cdp.send('Profiler.stop'));
   await cdp.send('Profiler.disable');
   await cdp.detach();
  }
  movement.direction=direction;
  movement.displacement=Math.hypot(movement.after.x-before.player.x,movement.after.y-before.player.y);
  movement.keyEvents=await page.evaluate(()=>window.__offlineMovementKeyEvents);
  perf.movement=movement;
  if(npcCount)perf.npcAfter=await page.evaluate(()=>window.__sculptNpcWanderProbe());
  perf.encounterAfter=await page.evaluate(()=>window.__sculptEncounterProbe?.());
  assert.ok(!perf.encounterAfter?.pending,'Encounter interrupted movement measurement');
  // Sampled JS self-time only, not GPU time or inclusive wall time.
  const nodes=new Map(profile.nodes.map(n=>[n.id,n.callFrame]));
  const hits=new Map();
  for(const id of profile.samples??[])hits.set(id,(hits.get(id)||0)+1);
  movement.cpuProfile={sampleCount:profile.samples?.length??0,
   topSelfSamples:[...hits].map(([id,count])=>({name:nodes.get(id)?.functionName||'(anonymous)',url:(nodes.get(id)?.url||'').replace(origin,'').split('?')[0],line:(nodes.get(id)?.lineNumber??-1)+1,count}))
   .filter(n=>n.url.startsWith('/preview/')).sort((a,b)=>b.count-a.count).slice(0,20)};
  assert.ok(movement.frameIntervals>=10,'Insufficient movement frame samples');
  assert.ok(movement.displacement>5,'Movement fixture did not actually move');
  result.checks[checkPrefix+'Movement'+checkSuffix]=true;
  perf.status='measured';
  result.checks[checkPrefix+'Runtime'+checkSuffix]=true;
 }catch(error){
  perf.status='failed';perf.error=String(error);throw error;
 }
 }
 result.passed=true;
}catch(e){result.error=String(e);process.exitCode=1;}
finally{
 if(context)await context.close();
 server.kill();
 if(originalPlacementModule!==undefined)await writeFile(placementModule,originalPlacementModule);
 await rm(profile,{recursive:true,force:true});
 if(restoreProfile)await rm(restoreProfile,{recursive:true,force:true});
 if(uiImportProfile)await rm(uiImportProfile,{recursive:true,force:true});
 if(performanceProfile)await rm(performanceProfile,{recursive:true,force:true});
 await writeFile(report,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
}
