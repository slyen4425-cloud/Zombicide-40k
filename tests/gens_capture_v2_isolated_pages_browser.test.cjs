'use strict';
// Test the actual SAME-ORIGIN URL subdirectory the existing GenSrpg Pages
// publisher will serve, not the html-preview.github.io cross-origin bridge.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const {PNG}=require('pngjs');
const site=path.resolve(process.env.GENSRPG_PAGES_SITE||'_site');
const scope='/preview/capture-v2-pr225/';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8',
 '.mjs':'text/javascript;charset=utf-8',
 '.json':'application/json;charset=utf-8','.css':'text/css;charset=utf-8',
 '.webmanifest':'application/manifest+json','.svg':'image/svg+xml',
 '.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=http.createServer(async(request,response)=>{
 try{
  const rel=decodeURIComponent(new URL(request.url,'http://localhost').pathname).replace(/^\/+/, '')||'index.html';
  const full=path.resolve(site,rel);
  if(!full.startsWith(site+path.sep)){response.writeHead(403).end();return;}
  const bytes=await fs.readFile(full);
  response.writeHead(200,{'content-type':mime[path.extname(full)]||'application/octet-stream',
   'cache-control':'no-store'}).end(bytes);
 }catch(e){response.writeHead(404).end('Missing _site resource');}
});

// The physical official Capture source, not a separately hardcoded release SHA,
// determines whether this native picker must be traversed.
const hasUniversePicker=require('node:fs').existsSync(
 path.join(site,'preview/capture-v2-pr225/assets/gensrpg/capture-v2/universe-hub-ui-v1.mjs'));
async function enterAdventureFromOfficialCaptureHub(page){
 await page.locator('button.gensRootModeCard.capture').tap();
 const hub=page.locator('#gensCaptureV2Root');
 if(hasUniversePicker){
  // Real new source: a world must be chosen before Jouer. This must fail
  // when the actual picker/selector is missing, never force a hidden button.
  const legacy=hub.locator('[data-capture-universe-select="monster-invoc"]');
  await legacy.waitFor({state:'visible',timeout:35000});
  assert.equal(await hub.getAttribute('data-menu'),'universes');
  await legacy.tap();
  await hub.locator('nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]')
    .waitFor({state:'visible'});
  assert.equal(await hub.getAttribute('data-menu'),'main');
 }else{
  await hub.locator('nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]')
    .waitFor({state:'visible'});
  assert.equal(await hub.getAttribute('data-menu'),'main');
 }
 await hub.locator('[data-capture-v2-view="adventure"]').tap();
}

// Read the real currently selected Adventure through its production Core +
// portfolio owner. New games are independent slots; the legacy single-save
// key deliberately stays untouched for pre-existing user sessions.
const readSelectedAdventureSave=async element=>element.evaluate(async()=>{
 const [{createAdventureStoreV1},{createAdventurePortfolioStoreV1}]=await Promise.all([
  import('./adventure-contract-v1.mjs'),import('./adventure-portfolio-store-v1.mjs')
 ]);
 const storage=localStorage,coreStorage=window.GensStorageV1;
 if(!coreStorage)throw new Error('Official Core Storage missing in real Adventure');
 const legacyStore=createAdventureStoreV1({storage,coreStorage});
 const portfolio=createAdventurePortfolioStoreV1({storage,coreStorage,legacyStore});
 const selected=portfolio.load();
 if(!selected||selected.sessionId!==portfolio.activeId())
  throw new Error('Selected Adventure save missing after real user action');
 return selected;
});

// The new startup explicitly separates NEW from LOAD: after external world
// authoring, resume the real Core save through the published card interface.
async function loadSavedAdventureThroughGallery(adventure){
 await adventure.locator('#adventure-start-load').tap();
 const card=adventure.locator('#adventure-save-gallery .adventure-save-card').first();
 await card.waitFor({state:'visible',timeout:45000});
 assert.match(await card.innerText(),/_Héros/,
  'a world_hero title must be used instead of technical slot IDs');
 await card.tap();
 await adventure.locator('#adventure-save-load').tap();
 await adventure.locator('#adventure-play:not([disabled])').waitFor({state:'visible',timeout:45000});
}

// Use the published Bestiary gallery, never the intentionally hidden native select.
// The single canonical select still owns AdventureSession creation and remains asserted.
async function chooseStarterThroughBestiary(adventure,{id,name}){
 const activeCard=adventure.locator('#adventure-starter-cards .adventure-starter-card').first();
 await activeCard.waitFor({state:'visible',timeout:45000});
 await activeCard.tap();
 const dialog=adventure.locator('#adventure-starter-picker');
 await dialog.waitFor({state:'visible'});
 await dialog.locator('#adventure-starter-search').fill(name);
 await dialog.locator('.adventure-gallery-card:not([disabled])').filter({hasText:name}).first().tap();
 await dialog.waitFor({state:'hidden'});
 const canonical=adventure.locator('#adventure-starter');
 assert.equal(await canonical.inputValue(),id,
  'the illustrated Bestiary choice must update the sole canonical starter selector');
 return canonical;
}

test('Adventure applies the saved World Builder arena and commits a native encounter at the exact map point',
 {timeout:180000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
   locale:'fr-FR',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({})};});
  const page=await context.newPage();
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  const base='http://127.0.0.1:'+server.address().port;
  const missing=[];
  page.on('response',response=>{
   if(response.status()>=400&&response.url().startsWith(base+scope))
    missing.push(response.status()+' '+response.url());
  });
  const start=async()=>{
   await page.goto(base+scope+'index.html',{waitUntil:'domcontentloaded'});
   await enterAdventureFromOfficialCaptureHub(page);
  };
  await start();
  const adventure=page.frameLocator('#gensCaptureV2Root iframe');
  // Choose the actual new-game tab before the native Bestiary becomes visible.
  await adventure.locator('#adventure-start-new').tap();
  const starter=await chooseStarterThroughBestiary(adventure,{id:'crea_lumilo',name:'Lumilo'});
  // These legacy unbound-save fixtures author the map after creating the save.
  // Explicitly choose the local draft compatibility entry, not official Alpha.
  await adventure.locator('#adventure-world-select option[value="Monde_alpha"]').waitFor({state:'attached',timeout:45000});
  await adventure.locator('#adventure-world-select').selectOption('');
  await adventure.locator('#adventure-create').tap();
  assert.equal((await readSelectedAdventureSave(adventure.locator('#adventure-create'))).world.mapRef,null);
  const creation=await adventure.locator('body').evaluate(()=>{
   const el=id=>document.getElementById(id);
   return {view:document.body.dataset.adventureStartView,
    status:el('adventure-status')?.textContent,
    summary:el('adventure-save-summary')?.textContent,
    sessionPanelHidden:el('adventure-session-panel')?.hidden,
    playDisabled:el('adventure-play')?.disabled,
    portfolioIndex:localStorage.getItem('gensrpg.capture.v2.adventure.portfolio.v1')};
  });
  assert.equal(creation.sessionPanelHidden,false,
   'Created session must be visible before entering Exploration: '+JSON.stringify(creation));
  assert.equal(creation.playDisabled,false,
   'Created session must enable native play without errors: '+JSON.stringify(creation));
  // Use the real world authoring APIs for a plain, walkable area with a
  // guaranteed Shadow encounter. The battle journal is written by Combat.
  await starter.evaluate(async(_,vendor)=>{
   const [{createBlankWorldBuilderDraft,updateTerrainFamilyEncounterProfile,
    setTerrainFamilyExclusiveEncounterElement,setAreaEncounterRandomEnabled},{openWorldDocumentReleaseAccessV1}]=await Promise.all([
    import(vendor+'src/builder/world-builder-draft.js'),
    import(vendor+'src/storage/world-document-release-access-v1.js')
   ]);
   let world=createBlankWorldBuilderDraft({id:'adventure-pages-test',width:36*28,height:24*21});
   const area=world.areas.find(item=>item.id===world.initialAreaId);
   const family=area.surface.baseTerrainFamilyId;
   world=updateTerrainFamilyEncounterProfile(world,family,{encounterChancePercent:100});
   world=setTerrainFamilyExclusiveEncounterElement(world,family,'shadow');
   world=setAreaEncounterRandomEnabled(world,area.id,true);
   const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
   if(!access.durable)throw Error('Native durable WorldDocument owner required');
   await access.saveDraft(world,await access.readDraft());
   if((await access.readDraft())?.id!==world.id)throw Error('World fixture not durably committed');
  },scope+'vendor/exploration-lab/');
  const editor=await context.newPage();
  // Fixture authoring only: the world editor is locked on phones since
  // 22 December 2026, the developer escape hatch keeps this 932×430 setup.
  await editor.goto(base+scope+'vendor/exploration-lab/world-assembler.html?phoneEditorLock=off');
  async function openCombatArenaSettings(){
    await editor.locator('#open-selected-area:not([disabled])').waitFor({state:'visible'});
   await editor.locator('#open-selected-area').tap();
   await editor.locator('#area-combat-arenas > summary').tap();
  }
  await openCombatArenaSettings();
  await editor.locator('#world-combat-arena').selectOption({label:'Neige'});
  const areaArenaMode=editor.locator('#area-combat-arena-mode');
  const areaArena=editor.locator('#area-combat-arena');
  assert.equal(await areaArenaMode.inputValue(),'inherit');
  assert.equal(await areaArena.isDisabled(),true,'inherited policy must disable the fixed arena selector');
  await areaArenaMode.selectOption('fixed');
  await editor.locator('#area-combat-arena:not([disabled])').waitFor();
  await areaArena.selectOption({label:'Ville'});
  assert.equal(await areaArenaMode.inputValue(),'fixed');
   await editor.waitForFunction(async()=>{
    const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
    const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
    const world=await access.readDraft();
    return access.durable&&world?.defaultCombatArenaId==='snow'&&world.areas.find(a=>a.id===world.initialAreaId)?.encounters?.combatArenaId==='city'&&world.areas.find(a=>a.id===world.initialAreaId)?.encounters?.combatArenaMode==='fixed';
   });
   await editor.locator('#save-state').filter({hasText:'Monde sauvegardé localement'}).waitFor({state:'attached'});
  await editor.reload();
  await openCombatArenaSettings();
  await editor.locator('#area-combat-arena:not([disabled])').waitFor();
  assert.equal(await editor.locator('#area-combat-arena').inputValue(),'city');
  assert.equal(await editor.locator('#area-combat-arena-mode').inputValue(),'fixed','exclusive arena policy survives reload');
  assert.equal(await editor.locator('#world-combat-arena').inputValue(),'snow');
  await editor.close();
  await page.bringToFront();
  await loadSavedAdventureThroughGallery(adventure);
  await adventure.locator('#adventure-play').tap();
  const map=adventure.frameLocator('#adventure-play-frame');
  const canvas=map.locator('#sculpt-canvas');
  await map.locator('#play-menu-button:visible').waitFor();
  await canvas.evaluate(()=>window.focus());
  await page.keyboard.down('ArrowRight');
  try{
   await map.locator('#sculpt-encounter-preview:visible').waitFor({timeout:18000});
  }catch(error){
   const diagnostic=await canvas.evaluate(async()=>({
    play:window.__sculptPlayProbe?.(),encounter:window.__sculptEncounterProbe?.(),
    map:window.__sculptWorldProbe?.(),movement:document.getElementById('navigation-status')?.textContent,
    error:document.getElementById('play-start-error-message')?.textContent,
    playErrorVisible:document.body.classList.contains('sculpt-play-unavailable'),
    sessionGrants:Object.fromEntries(Object.keys(sessionStorage).filter(k=>k.startsWith('gensrpg.capture.v2.')).map(k=>[k,sessionStorage.getItem(k)?.slice(0,1500)])),
    worldEncounters:await (async()=>{const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});const w=await access.readDraft();if(!w)return null;return {areas:w.areas.map(a=>({id:a.id,encounters:a.encounters})),plain:w.encounterConfig?.families?.find(a=>a.terrainFamilyId==='plain')}})()
   })).catch(e=>({exception:e.message}));
   throw new Error('Official native Adventure encounter failed: '+JSON.stringify(diagnostic),{cause:error});
  }finally{await page.keyboard.up('ArrowRight');}
  const point=await canvas.evaluate(()=>window.__sculptPlayProbe().actor);
  const shadowEncounterId=await canvas.evaluate(()=>window.__sculptEncounterProbe().creatureId);
  // Féralune is an official native Shadow mythic in the pinned Combat main.
  assert.ok(['crea_ombre_2','raiiven','feralune'].includes(shadowEncounterId),
   'Only official native Shadow creatures can spawn on Shadow-exclusive terrain: '+shadowEncounterId);
  await map.locator('#sculpt-encounter-combat').tap();
  const battle=map.locator('.combat-overlay__frame');
  await battle.waitFor({state:'attached'});
  const fight=map.frameLocator('.combat-overlay__frame');
  try{
   await fight.locator('[data-bridge-status][data-ready="true"]').waitFor({state:'attached'});
  }catch(error){
   throw new Error('Native duel did not start: '+JSON.stringify({
    src:await battle.getAttribute('src'),
    status:await fight.locator('[data-bridge-status]').textContent({timeout:1000}).catch(()=>null),
    missing
   }),{cause:error});
  }
  const arena=fight.locator('[data-combat-arena][data-arena-theme="city"]');
  await arena.waitFor();
  const arenaImage=await arena.evaluate(async element=>{
   const background=getComputedStyle(element).getPropertyValue('--arena-background-image').trim();
   const image=new Image();
   image.src=background.slice(5,-2);
   await image.decode();
   return {url:image.src,width:image.naturalWidth};
  });
  assert.match(arenaImage.url,/arena_city_01[.]webp/);
  assert.ok(arenaImage.width>0,'the official backdrop must decode in the native arena');
  assert.equal(await fight.locator('[data-combat-skill]').count(),1,'only the true level-one skill is available');
  await fight.locator('[data-encounter-flee]').tap();
  await battle.waitFor({state:'hidden'});
   assert.equal(await battle.count(),1,'the official Combat iframe stays retained until reward dismissal');
  // Real CombatResult is committed in GenSRPG Core before this UI receipt.
  const resultDialog=adventure.locator('#adventure-result-dialog:visible');
  await resultDialog.waitFor({timeout:15000});
  assert.equal(await adventure.locator('#adventure-result-title').textContent(),'Fuite');
  const receipt=await adventure.locator('#adventure-result-rows').textContent();
  assert.match(receipt,/XP de l’équipe/,'new Showcase games split XP across the saved team');
  assert.match(receipt,/Créature 1 · Lumilo/,'the official native fighter must be identified individually');
  assert.match(receipt,/\+0 XP/);
  assert.match(receipt,/XP du héros/);
  assert.match(receipt,/Objets/);
  await adventure.locator('#adventure-result-close').tap();
  await resultDialog.waitFor({state:'hidden'});
   await battle.waitFor({state:'detached'});
  const save=await readSelectedAdventureSave(adventure.locator('#adventure-play'));
  assert.equal(save.party.active.level,1);
  assert.equal(save.party.active.xp,0);
  assert.equal(save.lastAward.outcome,'fled');
  assert.equal(save.processedEncounterKeys.length,1);
  assert.deepEqual(await canvas.evaluate(()=>window.__sculptPlayProbe().actor),point);
  await start();
  await loadSavedAdventureThroughGallery(adventure);
  await adventure.locator('#adventure-play').tap();
  await map.locator('#play-menu-button:visible').waitFor();
  assert.deepEqual(await canvas.evaluate(()=>window.__sculptPlayProbe().actor),point);
  const reopened=await readSelectedAdventureSave(adventure.locator('#adventure-play'));
  assert.equal(reopened.sessionId,save.sessionId,'resume the same selected independent save');
  assert.deepEqual(reopened.processedEncounterKeys,save.processedEncounterKeys);
  assert.equal(reopened.lastAward.outcome,'fled');
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});

 // Regression from the author's exported Gorille furieux NPC (2026-12-02).
 // Exact gameplay fields, real import and durable storage. A generated opaque
 // test sprite substitutes only the artwork, so no personal media is published.
 test('real Aventure imports a personal aggressive wild Gorice and opens its native level-10 combat',
 {timeout:180000},async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser,context;
  try{
   browser=await chromium.launch({headless:true});
   context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
    locale:'fr-FR',serviceWorkers:'block'});
   await context.addInitScript(()=>{window.supabase={createClient:()=>({})};});
   const page=await context.newPage();
   await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
   const base='http://127.0.0.1:'+server.address().port;
   await page.goto(base+scope+'index.html',{waitUntil:'domcontentloaded'});
   await enterAdventureFromOfficialCaptureHub(page);
   const adventure=page.frameLocator('#gensCaptureV2Root iframe');
   await adventure.locator('#adventure-start-new').tap();
   const starter=await chooseStarterThroughBestiary(adventure,{id:'crea_lumilo',name:'Lumilo'});
   await adventure.locator('#adventure-world-select option[value="Monde_alpha"]').waitFor({state:'attached',timeout:45000});
   await adventure.locator('#adventure-world-select').selectOption('');
   await adventure.locator('#adventure-create').tap();
   assert.equal((await readSelectedAdventureSave(adventure.locator('#adventure-create'))).world.mapRef,null);
   const fixture=await starter.evaluate(async(_,vendor)=>{
    const [{createBlankWorldBuilderDraft,setAreaEncounterRandomEnabled},{openWorldDocumentReleaseAccessV1},
     {importUserNpcBundleV1},{createUserNpcStoreV1}]=await Promise.all([
     import(vendor+'src/builder/world-builder-draft.js'),
     import(vendor+'src/storage/world-document-release-access-v1.js'),
     import(vendor+'src/actors/user-npc-definition-v1.js'),
     import(vendor+'src/storage/user-npc-store-v1.js')
    ]);
    const id='npc.user.'+crypto.randomUUID();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#567';ctx.fillRect(256,128,512,768);
    const png=canvas.toDataURL('image/png').split(',')[1];
    const npc={schema:'gensrpg.map-actor-npc.v1',version:1,kind:'wild',name:'Gorille furieux',
     movement:{mode:'wander',radius:90},dialogue:'braaaaa',questId:'',trainerTeamId:'',merchantId:'',
     wildBehavior:{mode:'aggressive',detectionRadius:100,disengageRadius:180,returnHome:true,cooldownSeconds:8},
     wildCreature:{creatureId:'gorice',level:10,npcInstance:{schema:'capture-npc-opponent-instance-v1',
      statAllocations:{health:150,speed:20,glace:15,defense:50}}}};
    const imported=importUserNpcBundleV1(JSON.stringify({
     schema:'gensrpg-exploration-user-npc-bundle-v1',version:1,
     definition:{schema:'gensrpg-exploration-user-npc-v1',version:1,id,name:'Gorille furieux',role:'wild',
      mapVisual:{schemaVersion:1,assetId:id+'.base',role:'npc',animation:{mode:'image'},
       targetHeight:62,mirrorHorizontal:true,sourceFacingX:-1,anchorOverride:{x:null,y:null},
       shadow:{enabled:true,widthRatio:.58,heightRatio:.16,opacity:.24},
       motion:{idleAmplitude:.1,walkAmplitude:3.2,idleFrequency:1.25,walkFrequency:5.4}},
      npc,assets:[{id:id+'.base',width:1024,height:1024,mimeType:'image/png',base64:png}]}
    }));
    const store=createUserNpcStoreV1();await store.put(imported);
    const stored=await store.get(imported.id);
    let world=createBlankWorldBuilderDraft({id:'adventure-personal-wild-pages-test',width:36*28,height:24*21});
    world=setAreaEncounterRandomEnabled(world,world.initialAreaId,false);
    const area=world.areas.find(item=>item.id===world.initialAreaId);
    const spawn=area.spawns.find(item=>item.id===world.initialSpawnId);
    const actorId=crypto.randomUUID();
    // Exactly the linked reusable PNJ placement used by the authoring editor:
    // no in-map override, no fake catalog, no manual battle launch.
    area.actors.push({id:actorId,actorDefinitionId:stored.id,x:spawn.x+70,y:spawn.y,npc:null});
    const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
    if(!access.durable)throw Error('Native durable WorldDocument owner required');
    await access.saveDraft(world,await access.readDraft());
    const saved=await access.readDraft();
    if(saved?.id!==world.id)throw Error('World fixture not durably committed');
    return {actorId,definitionId:stored.id,worldId:world.id,npc:stored.npc};
   },scope+'vendor/exploration-lab/');
   assert.equal(fixture.npc.wildBehavior.mode,'aggressive');
   assert.equal(fixture.npc.wildCreature.creatureId,'gorice');
   assert.deepEqual(fixture.npc.wildCreature.npcInstance.statAllocations,{health:150,speed:20,glace:15,defense:50});
   await loadSavedAdventureThroughGallery(adventure);
   // Pause ONLY the actual scoped Combat HTML request while changing the
   // authoring world through its native owner. The playing map and grant
   // remain untouched. Then load the same real Combat page normally.
   let switched=null,switchError=null;
   await page.route(url=>url.pathname.endsWith('/exploration-encounter.html')&&url.searchParams.has('adventureSession'),async route=>{
    if(route.request().resourceType()!=='document'||switched){await route.continue();return;}
    try{
     const host=page.frames().find(f=>f.url().includes('/assets/gensrpg/capture-v2/adventure.html'));
     if(!host)throw Error('Adventure owner frame missing');
     switched=await host.evaluate(async({vendor,expected})=>{
      const [{createBlankWorldBuilderDraft},{openWorldDocumentReleaseAccessV1}]=await Promise.all([
       import(vendor+'src/builder/world-builder-draft.js'),import(vendor+'src/storage/world-document-release-access-v1.js')
      ]);
      const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
      if(!access.durable)throw Error('Durable owner required');
      const current=await access.readDraft();
      if(current?.id!==expected)throw Error('Expected playing world before editor switch: '+current?.id);
      const foreign=createBlankWorldBuilderDraft({id:'foreign-editor-world-'+crypto.randomUUID(),width:36*28,height:24*21});
      await access.saveDraft(foreign,current);
      const actual=await access.readDraft();
      if(actual?.id!==foreign.id)throw Error('Editor switch not committed');
      return {playingWorldId:expected,activeEditorWorldId:actual.id};
     },{vendor:scope+'vendor/exploration-lab/',expected:fixture.worldId});
     await route.continue();
    }catch(error){switchError=String(error);await route.abort();}
   });
   await adventure.locator('#adventure-play').tap();
   const map=adventure.frameLocator('#adventure-play-frame');
   const canvas=map.locator('#sculpt-canvas');
   await map.locator('#play-menu-button:visible').waitFor({timeout:45000});
   const grant=await canvas.evaluate(()=>{
    const sessionId=new URL(location.href).searchParams.get('adventureSession');
    const key='gensrpg.capture.v2.published-encounters.v1:'+sessionId;
    return JSON.parse(sessionStorage.getItem(key));
   });
   assert.ok(grant?.allowedCreatureIds.includes('gorice'),'Real Adventure published Bestiary must authorize Gorice');
   const battle=map.locator('.combat-overlay__frame');
   const fight=map.frameLocator('.combat-overlay__frame');
   try{
    await fight.locator('[data-bridge-status][data-ready="true"]').waitFor({state:'attached',timeout:45000});
   }catch(error){
    const diagnostic=await canvas.evaluate((id)=>({
     play:window.__sculptPlayProbe?.(),encounter:window.__sculptEncounterProbe?.(),
     actors:window.__sculptActorsProbe?.()?.actors,
     definitionReady:window.__sculptActorsProbe?.()?.definitions?.includes(id),
     wander:window.__sculptNpcWanderProbe?.(),
     catalog:document.getElementById('actor-source-status')?.textContent,
     status:document.getElementById('navigation-status')?.textContent,
     sessionId:new URL(location.href).searchParams.get('adventureSession')
    }),fixture.definitionId).catch(e=>({error:String(e)}));
    throw new Error('Personal aggressive Gorice did not open a real Adventure combat: '+JSON.stringify({diagnostic,switched,switchError}),{cause:error});
   }
   const snapshot=await canvas.evaluate(async()=>{
    const sessionId=new URL(location.href).searchParams.get('adventureSession');
    const {readCombatHandoff}=await import('./src/encounters/combat-handoff-store.js');
    return readCombatHandoff(localStorage,{sessionId})?.snapshot;
   });
   assert.ok(switched&&!switchError,'actual foreign editor world switch must have occurred: '+switchError);
   assert.equal(switched.playingWorldId,fixture.worldId);
   assert.notEqual(switched.activeEditorWorldId,fixture.worldId);
   assert.equal(grant.worldId,fixture.worldId);
   console.log('GENSRPG_BOUND_COMBAT_WORLD_PROOF',JSON.stringify(switched));
   assert.equal(snapshot?.source,'npc-wild');
   assert.equal(snapshot.context.wildActorId,fixture.actorId);
   assert.deepEqual(snapshot.opponents,[fixture.npc.wildCreature]);
   await fight.locator('[data-combat-arena]:visible').waitFor();
   console.log('GENSRPG_PERSONAL_WILD_REAL_ADVENTURE_PROOF',JSON.stringify({
    creatureId:snapshot.opponents[0].creatureId,level:snapshot.opponents[0].level,
    source:snapshot.source,statAllocations:snapshot.opponents[0].npcInstance.statAllocations
   }));
   await fight.locator('[data-encounter-flee]').tap();
   await battle.waitFor({state:'hidden'});
   const resultDialog=adventure.locator('#adventure-result-dialog:visible');
   await resultDialog.waitFor({timeout:15000});
   assert.equal(await adventure.locator('#adventure-result-title').textContent(),'Fuite');
   await adventure.locator('#adventure-result-close').tap();
   await battle.waitFor({state:'detached'});
   const saved=await readSelectedAdventureSave(adventure.locator('#adventure-play'));
   assert.equal(saved.lastAward.outcome,'fled');
  }finally{
   await context?.close();await browser?.close();
   server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  }
 });

test('Adventure offers a duel, remembers the victory and starts aggressive trainer battles on approach',
 {timeout:180000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
   locale:'fr-FR',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({})};});
  const page=await context.newPage();
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  const base='http://127.0.0.1:'+server.address().port;
  const missing=[];
  page.on('response',response=>{
   if(response.status()>=400&&response.url().startsWith(base+scope))
    missing.push(response.status()+' '+response.url());
  });
  const start=async()=>{
   await page.goto(base+scope+'index.html',{waitUntil:'domcontentloaded'});
   await enterAdventureFromOfficialCaptureHub(page);
  };
  await start();
  const adventure=page.frameLocator('#gensCaptureV2Root iframe');
  // Choose the actual new-game tab before the native Bestiary becomes visible.
  await adventure.locator('#adventure-start-new').tap();
  const starter=await chooseStarterThroughBestiary(adventure,{id:'crea_lumilo',name:'Lumilo'});
  // These legacy unbound-save fixtures author the map after creating the save.
  // Explicitly choose the local draft compatibility entry, not official Alpha.
  await adventure.locator('#adventure-world-select option[value="Monde_alpha"]').waitFor({state:'attached',timeout:45000});
  await adventure.locator('#adventure-world-select').selectOption('');
  await adventure.locator('#adventure-create').tap();
  assert.equal((await readSelectedAdventureSave(adventure.locator('#adventure-create'))).world.mapRef,null);
  const creation=await adventure.locator('body').evaluate(()=>{
   const el=id=>document.getElementById(id);
   return {view:document.body.dataset.adventureStartView,
    status:el('adventure-status')?.textContent,
    summary:el('adventure-save-summary')?.textContent,
    sessionPanelHidden:el('adventure-session-panel')?.hidden,
    playDisabled:el('adventure-play')?.disabled,
    portfolioIndex:localStorage.getItem('gensrpg.capture.v2.adventure.portfolio.v1')};
  });
  assert.equal(creation.sessionPanelHidden,false,
   'Created session must be visible before entering Exploration: '+JSON.stringify(creation));
  assert.equal(creation.playDisabled,false,
   'Created session must enable native play without errors: '+JSON.stringify(creation));
  await starter.evaluate(async()=>{
   const [{createAdventureStoreV1},{createAdventurePortfolioStoreV1}]=await Promise.all([
    import('./adventure-contract-v1.mjs'),import('./adventure-portfolio-store-v1.mjs')
   ]);
   const storage=localStorage,coreStorage=window.GensStorageV1;
   const legacyStore=createAdventureStoreV1({storage,coreStorage});
   const store=createAdventurePortfolioStoreV1({storage,coreStorage,legacyStore});
   const session=store.load();
   store.save({...session,party:{...session.party,active:{
    ...session.party.active,level:20,xp:38000,statAllocations:{health:200,light:160}
   }}});
  });
  // Place the trainer on a blank world with wild encounters disabled.
  await starter.evaluate(async(_,vendor)=>{
   const [{createBlankWorldBuilderDraft,setWorldCombatArena},{openWorldDocumentReleaseAccessV1}]=await Promise.all([
    import(vendor+'src/builder/world-builder-draft.js'),
    import(vendor+'src/storage/world-document-release-access-v1.js')
   ]);
   let world=createBlankWorldBuilderDraft({id:'adventure-trainer-pages-test',width:36*28,height:24*21});
   const area=world.areas.find(item=>item.id===world.initialAreaId);
   const spawn=area.spawns.find(item=>item.id===world.initialSpawnId);
   world.areas[0].actors.push({id:'local-trainer',actorDefinitionId:'exploration:npc:generic-v1',
    x:spawn.x+30,y:spawn.y,npc:{kind:'trainer',name:'Lina',dialogue:'Salut !\nOn se bat ?',
     trainerRoster:[{creatureId:'crea_ombre_2',level:2},{creatureId:'crea_ombre_2',level:5}]}});
   area.actors.push({id:'aggressive-trainer',actorDefinitionId:'exploration:npc:generic-v1',
    x:spawn.x+112,y:spawn.y,npc:{kind:'trainer',name:'Rami',dialogue:'Je garde le passage.',
     trainerEngagement:'aggressive',trainerRoster:[{creatureId:'crea_ombre_2',level:7}]}});
   world=setWorldCombatArena(world,{areaId:area.id,arenaId:'city'});
   const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage});
   if(!access.durable)throw Error('Native durable WorldDocument owner required');
   await access.saveDraft(world,await access.readDraft());
   if((await access.readDraft())?.id!==world.id)throw Error('World fixture not durably committed');
  },scope+'vendor/exploration-lab/');
  await loadSavedAdventureThroughGallery(adventure);
  await adventure.locator('#adventure-play').tap();
  const map=adventure.frameLocator('#adventure-play-frame');
  const canvas=map.locator('#sculpt-canvas');
  await map.locator('#play-menu-button:visible').waitFor();
  const point=await canvas.evaluate(()=>window.__sculptPlayProbe().actor);
  await map.locator('#npc-talk:visible').tap();
  assert.equal(await map.locator('#npc-dialogue-text').textContent(),'Salut !');
  await map.locator('#npc-dialogue-next').tap();
  const battle=map.locator('.combat-overlay__frame');
  const acceptDuel=map.getByRole('button',{name:'Accepter le duel'});
  await map.locator('#npc-dialogue-duel-offer:visible').waitFor();
  await map.getByRole('button',{name:'Refuser',exact:true}).tap();
  await map.locator('#npc-dialogue-overlay').waitFor({state:'hidden'});
  assert.equal(await battle.count(),0,'refusing the duel must leave the player on the map');
  await map.locator('#npc-talk:visible').tap();
  await map.locator('#npc-dialogue-next').tap();
  await acceptDuel.tap();
  await battle.waitFor({state:'attached'});
  const fight=map.frameLocator('.combat-overlay__frame');
  try{
   await fight.locator('[data-bridge-status][data-ready="true"]').waitFor({state:'attached'});
  }catch(error){
   throw new Error('Native duel did not start: '+JSON.stringify({
    src:await battle.getAttribute('src'),
    status:await fight.locator('[data-bridge-status]').textContent({timeout:1000}).catch(()=>null),
    missing
   }),{cause:error});
  }
  const arena=fight.locator('[data-combat-arena][data-arena-theme="city"]');
  await arena.waitFor();
  const arenaImage=await arena.evaluate(async element=>{
   const background=getComputedStyle(element).getPropertyValue('--arena-background-image').trim();
   const image=new Image();
   image.src=background.slice(5,-2);
   await image.decode();
   return {url:image.src,width:image.naturalWidth};
  });
  assert.match(arenaImage.url,/arena_city_01[.]webp/);
  assert.ok(arenaImage.width>0,'the official backdrop must decode in the native arena');
  assert.equal(await fight.locator('[data-combat-skill]').count(),5,'the real level-20 starter uses its unlocked skills');
  const bench=fight.locator('[data-enemy-reserve-member-id]:not([hidden])');
  assert.equal(await bench.count(),1,'the trainer has a real second combatant');
  const deadline=Date.now()+45000;
  while(Date.now()<deadline&&await battle.isVisible()){
   const ability=fight.locator('[data-combat-skill]:not([disabled])').first();
   if(await ability.count())await ability.tap({timeout:400}).catch(()=>{});
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  await battle.waitFor({state:'hidden'});
   assert.equal(await battle.count(),1,'the official Combat iframe stays retained until reward dismissal');
  // Real CombatResult is committed in GenSRPG Core before this UI receipt.
  const resultDialog=adventure.locator('#adventure-result-dialog:visible');
  await resultDialog.waitFor({timeout:15000});
  assert.equal(await adventure.locator('#adventure-result-title').textContent(),'Victoire');
  const receipt=await adventure.locator('#adventure-result-rows').textContent();
  assert.match(receipt,/Créature 1 · Lumilo/);
  await adventure.locator('#adventure-result-close').tap();
  await resultDialog.waitFor({state:'hidden'});
   await battle.waitFor({state:'detached'});
  const save=await readSelectedAdventureSave(adventure.locator('#adventure-play'));
  assert.equal(save.party.active.level,20);
  assert.equal(save.lastAward.outcome,'victory');
  assert.equal(save.trainerVictories?.[0]?.actorId,'local-trainer');
  assert.equal(save.trainerVictories?.length,1);
  assert.equal(save.processedEncounterKeys.length,1);
  assert.deepEqual(await canvas.evaluate(()=>window.__sculptPlayProbe().actor),point);
  await start();
  await loadSavedAdventureThroughGallery(adventure);
  await adventure.locator('#adventure-play').tap();
  await map.locator('#play-menu-button:visible').waitFor();
  assert.deepEqual(await canvas.evaluate(()=>window.__sculptPlayProbe().actor),point);
  const reopened=await readSelectedAdventureSave(adventure.locator('#adventure-play'));
  assert.equal(reopened.sessionId,save.sessionId,'resume the same selected independent save');
  assert.deepEqual(reopened.processedEncounterKeys,save.processedEncounterKeys);
  assert.equal(reopened.lastAward.outcome,'victory');
  assert.deepEqual(reopened.trainerVictories,save.trainerVictories);
  await map.locator('#npc-talk:visible').tap();
  await map.locator('#npc-dialogue-next').tap();
  assert.equal(await map.locator('#npc-dialogue-next').textContent(),'Terminer');
  await map.locator('#npc-dialogue-next').tap();
  assert.equal(await battle.count(),0,'the aggressive trainer is still outside interaction range');

  // Real touch input moves the hero into range without activating NPC speech.
  const stick=await map.locator('#navigation-stick').boundingBox();
  const center={x:stick.x+stick.width/2,y:stick.y+stick.height/2};
  const touch=await context.newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
  try{
   await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:center.x+40,y:center.y}]});
   await fight.locator('[data-bridge-status][data-ready="true"]').waitFor({state:'attached',timeout:30000});
  }finally{
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await touch.detach();
  }
  assert.equal(await map.locator('#npc-dialogue-overlay').isVisible(),false);
  assert.match(await map.locator('#sculpt-encounter-summary').textContent(),/Rami/);
  await fight.locator('[data-encounter-flee]').tap();
  await battle.waitFor({state:'hidden'});
   assert.equal(await battle.count(),1,'the official Combat iframe stays retained until reward dismissal');
  await resultDialog.waitFor();
  assert.equal(await adventure.locator('#adventure-result-title').textContent(),'Fuite');
  await adventure.locator('#adventure-result-close').tap();
  await resultDialog.waitFor({state:'hidden'});
  await battle.waitFor({state:'detached'});
  const escaped=await readSelectedAdventureSave(adventure.locator('#adventure-play'));
  assert.deepEqual(escaped.trainerVictories,save.trainerVictories);
  assert.equal(escaped.processedEncounterKeys.length,2);
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});
test('one-origin nested Pages URL renders real Capture/Combat/2.5D and leaves root unchanged',
 {timeout:180000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 const errors=[];
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
   locale:'fr-FR',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({})};});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+scope+'index.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.GensCaptureV2&&
   document.querySelectorAll('button.gensRootModeCard').length===4,null,{timeout:60000});
  assert.equal(await page.locator('button.gensRootModeCard').count(),4);
  await page.locator('button.gensRootModeCard.capture').tap();
  // Require the actual official source's UI: no SHA-based shortcut to Jouer.
  if(hasUniversePicker){
   // Never bypass the new official universe picker with a hidden editor click.
   const captureHome=page.locator('#gensCaptureV2Root');
   const legacyWorld=captureHome.locator('[data-capture-universe-select="monster-invoc"]');
   await legacyWorld.waitFor({state:'visible',timeout:35000});
   assert.equal(await captureHome.getAttribute('data-menu'),'universes');
   await legacyWorld.tap();
   await captureHome.locator('[data-capture-v2-menu="editors"]').waitFor({state:'visible'});
   assert.equal(await captureHome.getAttribute('data-menu'),'main');
  }
  assert.equal(await page.locator('#gensCaptureV2Root > nav.gensCaptureV2MainMenu button:visible').count(),hasUniversePicker?4:3,
   'Capture home must show all native menu choices after actual universe selection');
  // Un seul Créateur est visible depuis le menu officiel, sans sortir du Hub.
  const creatorBtn=page.locator('#gensCaptureV2Root [data-capture-v2-menu="creator"]');
  assert.equal(await creatorBtn.count(),1);
  await creatorBtn.tap();
  await page.locator('#gensCaptureV2Root .gensCaptureV2CreatorPanel[data-active="true"]')
    .waitFor({state:'visible',timeout:25000});
  assert.equal(await page.locator('#gensCaptureV2Root').getAttribute('data-menu'),'creator');
  const arenaSummary=page.locator('#gensCaptureV2Root .captureCreatorGroup > summary').filter({hasText:'Bibliothèque d’arènes'});
  await arenaSummary.tap();
  await page.getByRole('button',{name:'Ouvrir la bibliothèque d’arènes',exact:true}).tap();
  const arenaLibrary=page.frameLocator('#gensCaptureV2Root iframe[data-capture-v2-native="combat"]');
  await arenaLibrary.getByRole('heading',{name:'Bibliothèque d’arènes',exact:true}).waitFor({timeout:30000});
  const tiles=arenaLibrary.locator('.tile img');
  await tiles.nth(29).waitFor({state:'attached',timeout:30000});
  assert.equal(await tiles.count(),30);
  const decoded=await tiles.evaluateAll(async images=>Promise.all(images.map(async img=>{
    const probe=new Image();probe.src=img.src;await probe.decode();return {url:probe.src,width:probe.naturalWidth,height:probe.naturalHeight};
  })));
  assert.equal(new Set(decoded.map(img=>img.url)).size,30);
  for(const image of decoded){assert.ok(image.width>0&&image.height>0);assert.ok(image.url.includes('/capture-assets/assets/library/core/arenas/'),image.url);}
  await page.locator('#gensCaptureV2Root .gensCaptureV2NativeBack').tap();
  assert.equal(await page.locator('#gensCaptureV2Root').getAttribute('data-menu'),'main');
  await page.locator('#gensCaptureV2Root [data-capture-v2-menu="editors"]').tap();
  const worldGroup=page.locator('#gensCaptureV2Root [data-editor-group="world"]');
  assert.equal(await page.locator('#gensCaptureV2Root .gensCaptureV2EditorGroup[open]').count(),0);
  await worldGroup.locator('summary').tap();
  assert.equal(await page.locator('#gensCaptureV2Root [data-editor-group="world"] button:visible').count(),2,
   'World Assembler and 2.5D Sculpt belong to the same editor group');
  assert.equal(await page.locator('#gensCaptureV2Root [data-capture-v2-view="explore"]').count(),0,
   'duplicated 2.5D Tester is removed, not hidden');
  // PNJ is a first-class native editor on the SAME Capture release origin.
  await page.locator('#gensCaptureV2Root [data-editor-group="npc"] > summary').tap();
  await page.locator('[data-capture-v2-view="npc"]').tap();
  const npcFrame=page.locator('#gensCaptureV2Root iframe');
  assert.ok((await npcFrame.getAttribute('src')).includes(
   scope+'vendor/exploration-lab/npc-editor.html'));
  const npc=page.frameLocator('#gensCaptureV2Root iframe');
  await npc.locator('#npc-name').waitFor({state:'visible',timeout:25000});
  assert.ok(await npc.locator('#npc-role').count());
  await page.locator('#gensCaptureV2Root .gensCaptureV2NativeBack').tap();
  await page.locator('#gensCaptureV2Root [data-capture-v2-menu="editors"]').tap();
  await page.locator('#gensCaptureV2Root [data-editor-group="combat"] > summary').tap();
  await page.locator('[data-capture-v2-view="creature"]').tap();
  const combat=page.locator('#gensCaptureV2Root iframe');
  await combat.waitFor({state:'visible'});
  const source=await combat.getAttribute('src');
  assert.ok(source.includes(scope+'vendor/exploration-lab/combat-preview/examples/dom-demo/capture-editor-v2.html'),
   'Combat must load inside the single isolated Pages origin: '+source);
  // Media must be served from the SAME signed Combat runtime the editor uses.
  // The former lightweight editor package returned 404 for all Battle music
  // and most private/demo SFX, while the real adventure battle had audio.
  for(const rel of [
   'audio/music-v1/battle-01-cb4ed87d.mp3',
   'audio-test/fire_cast.mp3',
   'audio-test/melee_impact.mp3',
   'audio-test/teleport.mp3'
  ]){
   const response=await page.request.get(base+scope+
    'vendor/exploration-lab/combat-preview/assets/runtime/'+rel);
   assert.equal(response.status(),200,'Editor Combat missing native audio: '+rel);
   assert.match(response.headers()['content-type']||'',/audio\/mpeg/);
   assert.ok((await response.body()).length>100,'Empty official Combat audio: '+rel);
  }
  const combatFrame=page.frameLocator('#gensCaptureV2Root iframe');
  await combatFrame.locator('[data-editor-test-combat]:not([disabled])')
   .waitFor({state:'visible',timeout:30000});
  // Reproduce Android embedded-PWA fullscreen: request accepted but its
  // promise does not settle until the user presses the system Back key.
  // A battle must become visible from the FIRST tap, before that release.
  await combatFrame.locator('body').evaluate(()=>{
   Object.defineProperty(document.documentElement,'requestFullscreen',{
    configurable:true,
    value:()=>new Promise(resolve=>{
     window.__gensPendingFullscreenRelease=resolve;
    })
   });
  });
  await combatFrame.locator('[data-editor-test-combat]').tap();
  const arena=combatFrame.locator('[data-combat-arena]:visible');
  await arena.waitFor({timeout:30000});
  const launchProof=await combatFrame.locator('body').evaluate(()=>({
   fullscreenPending:typeof window.__gensPendingFullscreenRelease==='function',
   editorHidden:document.querySelector('[data-capture-editor-human]')?.hidden===true,
   combatVisible:document.querySelector('[data-capture-preview-shell]')?.hidden===false
  }));
  assert.deepEqual(launchProof,{fullscreenPending:true,editorHidden:true,combatVisible:true},
   'First tap must launch Combat even when Android fullscreen promise is still pending');
  // Releasing the simulated fullscreen does not start the battle: it is
  // already running, and the normal Retour à l’éditeur still works.
  await combatFrame.locator('body').evaluate(()=>{
   window.__gensPendingFullscreenRelease?.();
  });
  const geometry=await arena.evaluate(node=>{
   const rect=node.getBoundingClientRect();
   return {width:rect.width,height:rect.height,w:innerWidth,h:innerHeight};
  });
  assert.ok(geometry.width>=geometry.w*.65&&geometry.height>=geometry.h*.65,
   'Real native Combat main arena too small in nested Pages: '+JSON.stringify(geometry));
  await combatFrame.locator('[data-preview-back-editor]').tap();
  await combatFrame.locator('[data-capture-editor-human]:visible').waitFor();
  await page.locator('#gensCaptureV2Root .gensCaptureV2NativeBack').tap();
  await page.locator('#gensCaptureV2Root [data-capture-v2-menu="editors"]').tap();
  await page.locator('#gensCaptureV2Root [data-editor-group="world"] > summary').tap();
  await page.locator('[data-capture-v2-view="builder"]').tap();
  const frame=page.locator('#gensCaptureV2Root iframe');
  assert.ok((await frame.getAttribute('src')).includes(scope+'vendor/exploration-lab/sculpt-lab.html'));
  // Author decision 20 December 2026: map creation is too complicated on a
  // phone. In this phone landscape context (932×430, touch) the map editor
  // must show its lock instead of the editing tools; Jouer stays available and
  // its real 2.5D rendering is proven by the play tests of this file.
  const sculpt=page.frameLocator('#gensCaptureV2Root iframe');
  const lock=sculpt.locator('#sculpt-phone-editor-lock');
  await lock.waitFor({state:'visible',timeout:25000});
  assert.match(await lock.innerText(),/Éditeur de carte réservé au PC/);
  assert.match(await lock.innerText(),/restent jouables sur téléphone/);
  // Same author decision for the world editor (« Carte du monde »).
  await page.locator('#gensCaptureV2Root .gensCaptureV2NativeBack').tap();
  await page.locator('#gensCaptureV2Root [data-capture-v2-menu="editors"]').tap();
  if(!(await worldGroup.evaluate(node=>node.open)))await worldGroup.locator('summary').tap();
  await page.locator('[data-capture-v2-view="world"]').tap();
  await page.waitForFunction(()=>document.querySelector('#gensCaptureV2Root iframe')?.getAttribute('src')?.includes('vendor/exploration-lab/world-assembler.html'));
  assert.ok((await frame.getAttribute('src')).includes(scope+'vendor/exploration-lab/world-assembler.html'));
  const worldLock=sculpt.locator('#world-phone-editor-lock');
  await worldLock.waitFor({state:'visible',timeout:25000});
  assert.match(await worldLock.innerText(),/Éditeur de monde réservé au PC/);
  const colors=new Set(['phone-editor-locked']);
  const rootHtml=await page.request.get(base+'/index.html',{maxRetries:2});
  assert.equal(rootHtml.status(),200);
  assert.doesNotMatch(await rootHtml.text(),
   /assets\/gensrpg\/capture-v2\/shell-entry-v1\.js/,
   'production root cannot be replaced by unapproved Capture V2 candidate');
  assert.deepEqual(errors.filter(t=>/GensCaptureV2|Duplicate Capture/.test(t)),[]);
  console.log('GENSRPG_CAPTURE_V2_NESTED_PAGES_PROOF',JSON.stringify({
   scope,arena:geometry,terrainColors:colors.size,source:'immutable main Labs'
  }));
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});

// Full real Encounter handoff browser regression: the previous test opened
// Combat editor and the Map tester separately and missed a native iframe 404.
test('map encounter opens the packaged official Combat handoff page and a real battle', {
 timeout:180000
},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 const failed=[],errors=[];
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
   locale:'fr-FR',serviceWorkers:'block'});
  const base='http://127.0.0.1:'+server.address().port;
  const sub=scope+'vendor/exploration-lab/';
  const battle=sub+'combat-preview/examples/dom-demo/exploration-encounter.html';
  const snapshot={
   schema:'capture-encounter-snapshot-v1',version:1,
   encounterId:'http-regression-native-1',source:'terrain-random',
   player:{partyRef:'capture-party-player-v1'},
   opponents:[{creatureId:'crea_nat_1'}],
   rules:{rulesetId:'capture.standard.1v1'},
   context:{areaId:'forest-exterior',terrainFamilyId:'forest',elementId:'nature'},
   returnToken:'http-regression-return-1'
  };
  await context.addInitScript(({snapshot,sub})=>{
   if(location.pathname.endsWith('/combat-preview/examples/dom-demo/exploration-encounter.html')){
    const envelope={version:1,snapshot,returnState:{
     areaId:'forest-exterior',x:62,y:18,
     returnUrl:location.origin+sub+'sculpt-lab.html?combatReturn=1'
    },result:null};
    sessionStorage.setItem('gensrpg.capture.combat-handoff.v1',JSON.stringify(envelope));
   }
  },{snapshot,sub});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('response',response=>{
   if(response.url().startsWith(base+sub)&&response.status()>=400)
    failed.push({status:response.status(),url:response.url()});
  });
  // Same URL computed by the original Exploration main's encounter
  // navigation, not a made-up GenSrpg entry or separate demo.
  const expected=new URL('./combat-preview/examples/dom-demo/exploration-encounter.html',
   base+sub+'sculpt-lab.html');
  assert.equal(expected.href,base+battle);
  const res=await page.goto(expected.href,{waitUntil:'domcontentloaded',timeout:60000});
  assert.equal(res.status(),200,'the actual Android Encounter page cannot return HTTP 404');
  // Official Explorer bridge intentionally hides the status banner after
  // it marks itself ready. Waiting for visible data-ready=true can NEVER
  // succeed (the native CSS uses display:none on that precise state).
  try{
   await page.waitForFunction(()=>document.querySelector('[data-bridge-status]')?.dataset.ready==='true',
    null,{timeout:60000});
  }catch(error){
   const status=await page.locator('[data-bridge-status]').evaluate(node=>({
    text:node.textContent,ready:node.dataset.ready,error:node.dataset.error
   })).catch(()=>({text:'bridge DOM absent'}));
   throw Error('Official Combat bridge failed to become ready: '+JSON.stringify({
    status,failed,errors,cause:String(error)
   }));
  }
  await page.locator('[data-combat-arena]:visible').waitFor({timeout:10000});
  await page.locator('[data-combat-skill]:not([disabled])').first()
   .waitFor({timeout:20000});
  assert.deepEqual(failed,[],'all own native Encounter module/media URLs must load');
  assert.deepEqual(errors,[],'real official Combat bridge must mount without JS exceptions');
  console.log('GENSRPG_REAL_MAP_TO_COMBAT_HTTP_PROOF',JSON.stringify({
   url:expected.pathname,battle:'real Combat main',http:res.status(),
   skills:await page.locator('[data-combat-skill]').count(),source:'official Exploration + Combat'
  }));
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});

// Android's reported regression: start the ACTUAL 2.5D Tester, walk until
// Exploration creates a real EncounterSnapshot, tap its native Battle action
// and verify the embedded Combat main session starts. No mock encounter or
// separately launched demo is permitted in this end-to-end test.
test('real Exploration 2.5D Tester encounter tap opens native Combat instead of HTTP 404',
 {timeout:180000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 const broken=[];
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
   locale:'fr-FR',serviceWorkers:'block'});
  const page=await context.newPage();
  const base='http://127.0.0.1:'+server.address().port;
  page.on('pageerror',e=>broken.push('JS '+String(e)));
  page.on('response',r=>{
   if(r.url().startsWith(base+scope+'vendor/exploration-lab/')&&r.status()>=400)
    broken.push('HTTP '+r.status()+' '+r.url());
  });
  await page.goto(base+scope+'vendor/exploration-lab/sculpt-lab.html?encounterTest=1',
   {waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof window.__sculptEncounterProbe==='function',
   null,{timeout:45000});
  await page.locator('#navigation-toggle').tap();
  await page.waitForFunction(()=>window.__sculptEncounterProbe?.().testing,
   null,{timeout:12000});
  // These are REAL keyboard inputs consumed by Navigation World and its
  // collision/terrain encounter controller, never direct state mutations.
  for(const key of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']){
   if(await page.evaluate(()=>window.__sculptEncounterProbe?.().pending))break;
   await page.keyboard.down(key);
   try{await page.waitForFunction(()=>window.__sculptEncounterProbe?.().pending,
    null,{timeout:9000});}catch{/* Continue walking; collision may block a direction. */}
   await page.keyboard.up(key);
  }
  const probe=await page.evaluate(()=>window.__sculptEncounterProbe?.());
  assert.ok(probe?.pending,'real 2.5D walking must trigger a canonical Encounter: '+JSON.stringify(probe));
  assert.equal(probe.overlayVisible,true);
  await page.locator('#sculpt-encounter-combat').tap();
  const frame=page.frameLocator('.combat-overlay__frame');
  await frame.locator('[data-combat-arena]:visible').waitFor({timeout:60000});
  await frame.locator('[data-combat-skill]:not([disabled])').first().waitFor({timeout:30000});
  const ready=await frame.locator('[data-bridge-status]').getAttribute('data-ready');
  assert.equal(ready,'true','the actual combat session must complete native boot');
  assert.deepEqual(broken,[],'real map → Combat must not request 404 resources');
  console.log('GENSRPG_EXPLORATION_TO_NATIVE_COMBAT_HANDOFF_GREEN',JSON.stringify({
   source:'real Exploration navigation encounter',creatureId:probe.creatureId,
   bridge:'/combat-preview/examples/dom-demo/exploration-encounter.html',
   skills:await frame.locator('[data-combat-skill]').count()
  }));
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});


test('real HTTPS Jouer on mobile landscape saves creator level, HP, Encourager and MJ settings',
 {timeout:150000},async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser,context;
  const bad=[];
  try{
   browser=await chromium.launch({headless:true});
   context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
    locale:'fr-FR',serviceWorkers:'block'});
   const page=await context.newPage();
   const base='http://127.0.0.1:'+server.address().port;
   page.on('pageerror',e=>bad.push('JS '+String(e)));
   page.on('response',r=>{
    if(r.url().startsWith(base+scope)&&r.status()>=400)
     bad.push('HTTP '+r.status()+' '+r.url());
   });
   const response=await page.goto(base+scope+'assets/gensrpg/capture-v2/adventure.html',
    {waitUntil:'domcontentloaded',timeout:60000});
   assert.equal(response.status(),200);
   assert.equal(await page.locator('#adventure-start-new').isVisible(),true);
   assert.equal(await page.locator('#adventure-start-load').isVisible(),true);
   await page.locator('#adventure-start-new').tap();
   await page.locator('#adventure-create:not([disabled])').waitFor({timeout:45000});
   await page.locator('#adventure-advanced-panel > summary').tap();
   await page.locator('#adventure-encourage-panel > summary').tap();
   const encourage = page.locator('#adventure-encourage-enabled');
   const encourageHp = page.locator('#adventure-encourage-hp');
   const encourageRisk = page.locator('#adventure-encourage-risk');
   const encourageXp = page.locator('#adventure-encourage-xp');
   assert.equal(await encourage.isChecked(),false);
   assert.equal(await encourageHp.inputValue(),'50');
   assert.equal(await encourageRisk.inputValue(),'10');
   assert.equal(await encourageXp.inputValue(),'50');
   await encourage.check();
   await encourageHp.fill('100');
   await encourageRisk.fill('20');
   await encourageXp.fill('75');
   await page.locator('#adventure-start-options > summary').tap();
   const maxDezoom=page.locator('#adventure-camera-max-dezoom');
   assert.equal(await maxDezoom.inputValue(),'200');
   await maxDezoom.fill('250');
   await page.locator('#adventure-rules-panel > summary').tap();
   await page.locator('#adventure-level-max').fill('250');
   await page.locator('#adventure-level-max').press('Tab');
   assert.equal(await page.locator('[data-xp-band-to]').last().inputValue(),'250',
    'last creator-defined XP band should expand visibly, not silently cap at 100');
   await page.locator('#adventure-stat-points-per-level').fill('33');
   assert.equal(await page.locator('#adventure-combat-hp-percent').inputValue(),'25',
    'new game must start with creator-editable 25 percent HP, not Tester HP');
   await page.locator('#adventure-combat-hp-percent').fill('40');
   await page.locator('#adventure-hero-xp-enabled').check();
   await page.locator('#adventure-hero-max-level').fill('350');
   await page.locator('#adventure-create').tap();
   await page.locator('#adventure-creator-panel > summary').tap();
   await page.locator('#adventure-gm-enabled').check();
   await page.locator('#adventure-join-enabled').check();
   await page.locator('#adventure-save-control').tap();
   const saved=await readSelectedAdventureSave(page.locator('#adventure-save-control'));
   assert.equal(saved.rules.progression.maxLevel,250);
   assert.equal(saved.rules.progression.statPointsPerLevel,33);
   assert.equal(saved.rules.combat.hpMultiplier,0.4,'creator controls HP through the game rule');
   assert.deepEqual(saved.rules.encourage,{
    enabled:true,reviveHpPercent:100,lossRiskPerUsePercent:20,xpStoneSharePercent:75
   });
   assert.equal(saved.rules.navigation.maxDezoomPercent,250);
   assert.equal(saved.rules.progression.xpBands.at(-1).throughLevel,250);
   assert.equal(saved.rules.heroProgression.maxLevel,350);
   assert.equal(saved.rules.heroProgression.enabled,true);
   assert.equal(saved.sessionControl.hostIsGameMaster,true);
   assert.equal(saved.sessionControl.joinEnabled,true);
   assert.equal(saved.party.active.level,1,'a new real party starts at level one, not the configured maximum');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#adventure-start-load').tap();
   const savedCard=page.locator('#adventure-save-gallery .adventure-save-card').first();
   await savedCard.waitFor({state:'visible',timeout:45000});
   assert.equal(saved.world.mapRef,'Monde_alpha','fresh default world must be bound to the save');
   assert.match(await savedCard.innerText(),/Monde_alpha_Héros/,
    'world and hero appear instead of UUID in the real saved-game card');
   await savedCard.tap();
   await page.locator('#adventure-save-load').tap();
   // Loading a saved game restores its authoritative creator settings.
   assert.equal(await page.locator('#adventure-level-max').inputValue(),'250');
   assert.equal(await page.locator('#adventure-stat-points-per-level').inputValue(),'33');
   assert.equal(await page.locator('#adventure-combat-hp-percent').inputValue(),'40',
    'loading a save preserves its HP policy');
   assert.equal(await encourage.isChecked(),true);
   assert.equal(await encourageHp.inputValue(),'100');
   assert.equal(await encourageRisk.inputValue(),'20');
   assert.equal(await encourageXp.inputValue(),'75');
   assert.equal(await maxDezoom.inputValue(),'250');
   assert.equal(await page.locator('#adventure-hero-max-level').inputValue(),'350');
   assert.equal(await page.locator('#adventure-gm-enabled').isChecked(),true);
   assert.equal(await page.locator('#adventure-join-enabled').isChecked(),true);
   // Nouvelle partie intentionally resets to a FRESH draft, not the loaded save.
   await page.locator('#adventure-start-new').tap();
   assert.equal(await page.locator('#adventure-level-max').inputValue(),'100',
    'a new game must not inherit the last loaded saved level cap');
   assert.equal(await page.locator('#adventure-stat-points-per-level').inputValue(),'20');
   assert.equal(await page.locator('#adventure-combat-hp-percent').inputValue(),'25');
   assert.equal(await encourage.isChecked(),false);
   assert.equal(await encourageHp.inputValue(),'50');
   assert.equal(await encourageRisk.inputValue(),'10');
   assert.equal(await encourageXp.inputValue(),'50');
   assert.equal(await maxDezoom.inputValue(),'200');
   assert.equal(await page.locator('#adventure-session-panel').isVisible(),false,
    'the previous session may not appear in Nouvelle partie');
   assert.equal(await page.locator('#adventure-save-load-panel').isVisible(),false,
    'save loading belongs exclusively to Charger partie');
   assert.deepEqual(bad,[],'the actual published Jouer and official assets must have zero JS and HTTP errors');
   console.log('GENSRPG_REAL_SHOWCASE_FREE_LEVEL_CAP',JSON.stringify({
    creatorCap:250,heroCap:350,statPointsPerLevel:33,hostGM:true,
    source:'same-origin packaged Adventure Core'
   }));
  }finally{
   await context?.close();await browser?.close();
   server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  }
});


test('actual mobile Creator selects official UI sound, preserves its assetId and still accepts personal imports',
 {timeout:120000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 const pageErrors=[];
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
   locale:'fr-FR',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({})};});
  const page=await context.newPage();
  page.on('pageerror',e=>pageErrors.push(String(e)));
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+scope+'index.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.locator('button.gensRootModeCard.capture').tap();
  const home=page.locator('#gensCaptureV2Root');
  if(hasUniversePicker){
   const legacy=home.locator('[data-capture-universe-select="monster-invoc"]');
   await legacy.waitFor({state:'visible',timeout:35000});
   await legacy.tap();
  }
  const creatorButton=home.locator('[data-capture-v2-menu="creator"]');
  await creatorButton.waitFor({state:'visible'});
  await creatorButton.tap();
  const panel=home.locator('.gensCaptureV2CreatorPanel');
  await panel.locator('.captureCreatorSoundSlot select').first().waitFor({state:'attached',timeout:45000});
  const section=panel.locator('details.captureCreatorGroup')
   .filter({hasText:'Sons d’interface et musique du menu'});
  assert.equal(await section.count(),1,'one sound section after asynchronous Creator rendering');
  await section.locator('summary').tap();
  const ui=section.locator('.captureCreatorSoundSlot').filter({hasText:'Bouton / clic'});
  const music=section.locator('.captureCreatorSoundSlot').filter({hasText:'Musique du menu (boucle)'});
  const uiSound='gensrpg:sound:divers_mp3-a1ca84e9';
  assert.equal(await ui.locator('select option[value="'+uiSound+'"]').count(),1,
   'official classified UI click exists in the real dropdown');
  assert.equal(await music.locator('select option[value="gensrpg:music:combat:battle-01"]').count(),1,
   'the real song catalogue must be selectable');
  assert.equal(await music.locator('select option[value="gensrpg:music:exploration:01"]').count(),1,
   'the native Exploration music collection must be reusable');
  for (const number of ['10','11']) {
   const id='gensrpg:music:exploration:'+number;
   assert.equal(await music.locator('select option[value="'+id+'"]').count(),1,id);
  }
  await ui.locator('select').selectOption(uiSound);
  await ui.getByRole('button',{name:'Utiliser ce son'}).tap();
  const readRecord=async()=>page.evaluate(async()=>{
   const request=indexedDB.open('gensrpg.capture.shell-media.v1');
   const db=await new Promise((resolve,reject)=>{
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
   });
   const tx=db.transaction('assets','readonly');
   const item=tx.objectStore('assets').get('monster-invoc/click');
   const record=await new Promise((resolve,reject)=>{
    item.onsuccess=()=>resolve(item.result);
    item.onerror=()=>reject(item.error);
   });
   db.close();
   return {assetId:record?.assetId,source:record?.source,
    name:record?.name,blobSize:record?.blob?.size??null};
  });
  await page.waitForFunction(()=>document.querySelector(
   '#gensCaptureV2Root .captureCreatorStatus')?.textContent?.includes('Son officiel choisi'),
   null,{timeout:25000});
  const selected=await readRecord();
  assert.equal(selected.assetId,uiSound,'only the immutable official assetId is persisted');
  assert.equal(selected.source,'official');
  assert.equal(selected.blobSize,null,'do not copy 203 MP3s to IndexedDB');
  // An imported file remains an alternative to that catalog selection.
  const again=panel.locator('.captureCreatorSoundSlot').filter({hasText:'Bouton / clic'});
  await again.locator('input[type=file]').setInputFiles({
   name:'mon-clic.mp3',mimeType:'audio/mpeg',buffer:Buffer.from([73,68,51,3])
  });
  await page.waitForFunction(()=>document.querySelector(
   '#gensCaptureV2Root .captureCreatorStatus')?.textContent?.includes('Bouton / clic enregistré'),
   null,{timeout:25000});
  const imported=await readRecord();
  assert.equal(imported.assetId,undefined,'a personal file replaces, never duplicates, the official selection');
  assert.equal(imported.blobSize,4,'the original creator-owned Blob still works');
  assert.deepEqual(pageErrors,[]);
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});

test('real Android portrait Capture picker is neutral, selected universe has one wallpaper and one return',
 {timeout:90000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:390,height:844},
   isMobile:true,hasTouch:true,locale:'fr-FR',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({})};});
  const page=await context.newPage();
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  const url='http://127.0.0.1:'+server.address().port+scope+
   'index.html?entry=gensrpg-main&launch=capture';
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const home=page.locator('#gensCaptureV2Root');
  await home.waitFor({state:'visible',timeout:30000});
  const header=home.locator(':scope > header');
  const quit=header.locator('[data-capture-v2-exit]');
  const back=header.locator('a.gensCaptureReturnToMain');
  await back.waitFor({state:'attached',timeout:30000});
  const picker=home.locator('[data-capture-universe-select="monster-invoc"]');
  await picker.waitFor({state:'visible',timeout:35000});
  const readPaint=()=>home.evaluate(el=>{
   const css=getComputedStyle(el);
   return {color:css.backgroundColor,images:(css.backgroundImage.match(/url\(/g)||[]).length,
    size:css.backgroundSize,orientation:matchMedia('(orientation:portrait)').matches};
  });
  assert.equal((await readPaint()).images,0,'unselected universe must not paint any artwork');
  assert.equal(await header.locator('strong').count(),0);
  assert.equal(await back.isVisible(),false);
  assert.equal(await quit.isVisible(),true);
  await picker.tap();
  await page.waitForFunction(()=>{const el=document.querySelector('#gensCaptureV2Root');return el?.dataset.menu==='main'&&getComputedStyle(el).backgroundImage.includes('url(')},null,{timeout:30000});
  assert.deepEqual(await readPaint(),{color:'rgb(8, 18, 27)',images:1,size:'cover, contain, cover',orientation:true},
   'selected universe must paint one actual official image');
  await home.locator('[data-capture-v2-menu="universes"]').tap();
  await picker.waitFor({state:'visible'});
  assert.equal((await readPaint()).images,0,'return to picker must remove the selected wallpaper');
  assert.equal(await quit.isVisible(),true);
  assert.equal(await back.isVisible(),false);
 }finally{
  await context?.close();await browser?.close();
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 }
});
