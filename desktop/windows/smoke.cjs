'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright');
const source = require('./release-source.json');
const target = source.origin + source.basePath;
const executablePath = path.resolve(process.argv[2]);

async function selectedSave(adventure) {
  return adventure.locator('#adventure-create').evaluate(async () => {
    const [{ createAdventureStoreV1 }, { createAdventurePortfolioStoreV1 }] = await Promise.all([
      import('./adventure-contract-v1.mjs'), import('./adventure-portfolio-store-v1.mjs')
    ]);
    const storage = localStorage, coreStorage = window.GensStorageV1;
    if (!coreStorage) throw Error('Official Core Storage absent');
    const legacyStore = createAdventureStoreV1({ storage, coreStorage });
    const portfolio = createAdventurePortfolioStoreV1({ storage, coreStorage, legacyStore });
    const selected = portfolio.load();
    if (!selected || selected.sessionId !== portfolio.activeId()) throw Error('No selected native save');
    return selected;
  });
}

async function enterAdventure(page) {
  await page.locator('button.gensRootModeCard.capture').click();
  const hub = page.locator('#gensCaptureV2Root');
  await hub.waitFor({ state: 'visible', timeout: 45000 });
  if (await hub.getAttribute('data-menu') === 'universes')
    await hub.locator('[data-capture-universe-select="monster-invoc"]').click();
  await hub.locator('nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]').click();
  const adventure = page.frameLocator('#gensCaptureV2Root iframe');
  await adventure.locator('#adventure-create').waitFor({ state: 'attached', timeout: 60000 });
  return adventure;
}

async function launch(profile, fullscreen) {
  // The DNS rule is present before the first renderer exists. No warmed cache,
  // route fixture or fabricated Supabase client can make this test pass.
  const instance = await _electron.launch({ executablePath,
    args: ['--user-data-dir=' + profile, '--host-resolver-rules=MAP * ~NOTFOUND'], timeout: 45000 });
  try {
    instance.on('console', message => console.log('Electron:', message.text()));
    const page = await instance.firstWindow({ timeout: 45000 });
    page.setDefaultTimeout(45000);
    const missing = [], errors = [], cancelledRequests = [];
    page.on('response', response => {
      if (response.url().startsWith(target) && response.status() >= 400)
        missing.push({ url: response.url(), status: response.status() });
    });
    page.on('requestfailed', request => {
      if (!request.url().startsWith(target) && !request.url().startsWith('https://cdn.jsdelivr.net/')) return;
      if (request.failure()?.errorText === 'net::ERR_ABORTED') cancelledRequests.push(request.url());
      else missing.push({ url: request.url(), error: request.failure()?.errorText });
    });
    page.on('pageerror', error => errors.push(String(error)));
    await page.waitForURL(target, { timeout: 60000 });
    await page.waitForLoadState('domcontentloaded');
    assert.match(await page.title(), /GenSrpG/i);
    const localHeader = await page.evaluate(async () =>
      (await fetch(location.href, { cache: 'no-store' })).headers.get('x-gensrpg-local'));
    assert.equal(localHeader, source.publisherCommit, 'entry must come from the packaged site');
    const state = await instance.evaluate(({ app, BrowserWindow, screen }) => {
      const window = BrowserWindow.getAllWindows()[0];
      return { profile: app.getPath('userData'), fullscreen: window.isFullScreen(),
        bounds: window.getBounds(), display: screen.getDisplayMatching(window.getBounds()).bounds };
    });
    assert.equal(state.profile, profile);
    assert.equal(state.fullscreen, fullscreen);
    if (fullscreen) assert.deepEqual(state.bounds, state.display);
    await assert.rejects(page.evaluate(async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try { return await fetch('https://example.com/gensrpg-network-must-be-unavailable', { signal: controller.signal, mode: 'no-cors' }); }
      finally { clearTimeout(timer); }
    }), /./, 'actual external networking must be unavailable during this test');
    return { instance, page, missing, errors, cancelledRequests };
  } catch (error) {
    await instance.close().catch(() => {});
    throw error;
  }
}

// Leaving a document cancels in-flight requests. Prove these resources are
// actually available through the installed app instead of treating cancellation
// as absence or silently ignoring it. HEAD bypasses the GET-only PWA cache.
async function verifyCancelledResources(running) {
  const failures = await running.page.evaluate(async ({ urls, commit }) => {
    const results = await Promise.all(urls.map(async url => {
      try {
        const response = await fetch(url, { method: 'HEAD', cache: 'no-store' });
        if (response.status === 200 && response.headers.get('x-gensrpg-local') === commit) return null;
        return { url, status: response.status, local: response.headers.get('x-gensrpg-local') };
      } catch (error) { return { url, error: String(error) }; }
    }));
    return results.filter(Boolean);
  }, { urls: [...new Set(running.cancelledRequests)], commit: source.publisherCommit });
  assert.deepEqual(failures, [], 'every cancelled resource must still resolve from the installed package');
}

async function loadThroughGallery(adventure) {
  await adventure.locator('#adventure-start-load:not([disabled])').click();
  await adventure.locator('#adventure-save-gallery .adventure-save-card').first().click();
  await adventure.locator('#adventure-save-load').click();
  await adventure.locator('#adventure-play:not([disabled])').waitFor({ state: 'visible' });
}

async function playAndReturn(page, adventure) {
  await adventure.locator('#adventure-play:not([disabled])').click();
  const map = adventure.frameLocator('#adventure-play-frame');
  await map.locator('#play-menu-button:visible').waitFor({ timeout: 90000 });
  const canvas = map.locator('#sculpt-canvas');
  await canvas.waitFor({ state: 'visible' });
  const scene = await canvas.evaluate(canvas => {
    const probe = window.__sculptPlayProbe?.();
    return { width: canvas.width, height: canvas.height, actor: probe?.actor };
  });
  assert.ok(scene.width > 0 && scene.height > 0 && scene.actor, 'native Exploration must be running');
  const images = await canvas.evaluate(() => [...document.images].filter(image => image.currentSrc)
    .map(image => ({ src: image.currentSrc, complete: image.complete, width: image.naturalWidth })));
  assert.deepEqual(images.filter(image => image.complete && image.width === 0), [], 'native scene images must decode');
  await map.locator('#play-menu-button').click();
  await adventure.locator('#adventure-menu-return-title').click();
  await page.locator('#gensCaptureV2Root nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]')
    .waitFor({ state: 'visible', timeout: 45000 });
  await page.locator('#gensCaptureV2Root nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]').click();
  return scene;
}

async function exportAndImportWorld(instance, page, profile) {
  // Saved games deliberately hide authoring tools. Use the actual Editors menu.
  await page.locator('.gensCaptureV2NativeBack').click();
  await page.locator('[data-capture-v2-menu="editors"]').click();
  await page.locator('details[data-editor-group="world"] > summary').click();
  await page.locator('[data-capture-v2-view="world"]').click();
  const editor = page.frameLocator('#gensCaptureV2Root iframe');
  await editor.locator('#export-world').waitFor({ state: 'attached', timeout: 60000 });
  await editor.locator('#world-name').evaluate(input => new Promise(resolve => {
    function ready() { if (input.value) resolve(input.value); else requestAnimationFrame(ready); }
    ready();
  }));
  const readDraft = () => editor.locator('#export-world').evaluate(async () => {
    const { openWorldDocumentReleaseAccessV1 } = await import('./src/storage/world-document-release-access-v1.js');
    const access = await openWorldDocumentReleaseAccessV1({ storage: localStorage, sessionStorage });
    return access.readDraft();
  });
  const before = await readDraft();
  assert.ok(before?.id && before.areas.length, 'native World Builder must load the actual local document');
  const exported = path.join(profile, 'Windows-hors-ligne.world.json');
  await instance.evaluate(({ session }, file) => {
    const { writeFileSync } = process.getBuiltinModule('fs');
    session.defaultSession.once('will-download', (event, item) => {
      item.setSavePath(file);
      item.once('done', (event, state) => writeFileSync(file + '.result', state));
    });
  }, exported);
  await editor.locator('summary[aria-label="Ouvrir les options d\'import et export"]').click();
  await editor.locator('#export-world').click();
  const deadline = Date.now() + 30000;
  let result;
  while (Date.now() < deadline) {
    result = await fs.readFile(exported + '.result', 'utf8').catch(() => null);
    if (result) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(result, 'completed', 'native JSON export must finish on disk');
  assert.ok((await fs.stat(exported)).size > 0);
  JSON.parse(await fs.readFile(exported, 'utf8'));
  await editor.locator('#import-world').setInputFiles(exported);
  await editor.locator('#status-toast').filter({ hasText: 'Monde importé et validé' }).waitFor({ state: 'visible' });
  assert.deepEqual(await readDraft(), before, 'JSON round-trip must preserve areas, portals and authored data');
  return { bytes: (await fs.stat(exported)).size, worldId: before.id, areas: before.areas.length };
}

async function combatRoundTrip() {
  // Isolate this author-created encounter from the Alpha import/export recipe.
  // Only World Builder creates the fixture; real movement, Combat and Core
  // produce the encounter, ability activation and durable combat receipt.
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'gensrpg-windows-combat-'));
  let running;
  try {
    running = await launch(profile, true);
    let adventure = await enterAdventure(running.page);
    await adventure.locator('#adventure-start-new:not([disabled])').click();
    await adventure.locator('#adventure-player-alias').fill('Combat Windows hors connexion');
    await adventure.locator('#adventure-starter-cards .adventure-starter-card').first().click();
    const picker = adventure.locator('#adventure-starter-picker');
    await picker.locator('#adventure-starter-search').fill('Lumilo');
    await picker.locator('.adventure-gallery-card:not([disabled])').filter({ hasText: 'Lumilo' }).first().click();
    await picker.waitFor({ state: 'hidden' });
    const starter = adventure.locator('#adventure-starter');
    assert.equal(await starter.inputValue(), 'crea_lumilo');
    await adventure.locator('#adventure-world-select option[value="Monde_alpha"]').waitFor({ state: 'attached' });
    await adventure.locator('#adventure-world-select').selectOption('');
    await adventure.locator('#adventure-create:not([disabled])').click();
    await adventure.locator('#adventure-play:not([disabled])').waitFor({ state: 'visible' });
    assert.equal((await selectedSave(adventure)).world.mapRef, null);
    const worldId = await starter.evaluate(async (_, vendor) => {
      const [{ createBlankWorldBuilderDraft, updateTerrainFamilyEncounterProfile,
        setTerrainFamilyExclusiveEncounterElement, setAreaEncounterRandomEnabled },
      { openWorldDocumentReleaseAccessV1 }] = await Promise.all([
        import(vendor + 'src/builder/world-builder-draft.js'),
        import(vendor + 'src/storage/world-document-release-access-v1.js')
      ]);
      let world = createBlankWorldBuilderDraft({ id: crypto.randomUUID(), width: 36 * 28, height: 24 * 21 });
      const area = world.areas.find(item => item.id === world.initialAreaId);
      const family = area.surface.baseTerrainFamilyId;
      world = updateTerrainFamilyEncounterProfile(world, family, { encounterChancePercent: 100 });
      world = setTerrainFamilyExclusiveEncounterElement(world, family, 'shadow');
      world = setAreaEncounterRandomEnabled(world, area.id, true);
      const access = await openWorldDocumentReleaseAccessV1({ storage: localStorage, sessionStorage });
      if (!access.durable) throw Error('Native durable WorldDocument owner required');
      await access.saveDraft(world, await access.readDraft());
      if ((await access.readDraft())?.id !== world.id) throw Error('Authored world not durably committed');
      return world.id;
    }, target + 'preview/capture-v2-pr225/vendor/exploration-lab/');
    await loadThroughGallery(adventure);
    await adventure.locator('#adventure-play:not([disabled])').click();
    let map = adventure.frameLocator('#adventure-play-frame');
    let canvas = map.locator('#sculpt-canvas');
    await map.locator('#play-menu-button:visible').waitFor({ timeout: 90000 });
    const beforeMovement = await canvas.evaluate(() => window.__sculptPlayProbe().actor);
    await canvas.evaluate(() => window.focus());
    await running.page.keyboard.down('ArrowRight');
    try { await map.locator('#sculpt-encounter-preview:visible').waitFor({ timeout: 18000 }); }
    finally { await running.page.keyboard.up('ArrowRight'); }
    const point = await canvas.evaluate(() => window.__sculptPlayProbe().actor);
    assert.notDeepEqual(point, beforeMovement, 'the encounter must follow actual native movement');
    const opponentId = await canvas.evaluate(() => window.__sculptEncounterProbe().creatureId);
    assert.ok(['crea_ombre_2', 'raiiven', 'feralune'].includes(opponentId), opponentId);
    await map.locator('#sculpt-encounter-combat').click();
    const battle = map.locator('.combat-overlay__frame');
    const fight = map.frameLocator('.combat-overlay__frame');
    await fight.locator('[data-bridge-status][data-ready="true"]').waitFor({ state: 'attached' });
    const arena = await fight.locator('[data-combat-arena]').evaluate(async element => {
      const background = getComputedStyle(element).getPropertyValue('--arena-background-image').trim();
      const image = new Image();
      image.src = background.slice(5, -2);
      await image.decode();
      return { theme: element.dataset.arenaTheme, url: image.src, width: image.naturalWidth };
    });
    assert.ok(arena.width > 0, 'the native battle background must decode without networking');
    assert.equal(await fight.locator('[data-combat-skill]').count(), 1, 'real level-one Lumilo loadout');
    const skill = fight.locator('[data-combat-skill]:not([disabled])');
    const skillId = await skill.getAttribute('data-combat-skill');
    await skill.click();
    await fight.locator('[data-combat-skill][data-cooldown-active="true"]').waitFor({ state: 'visible', timeout: 10000 });
    await fight.locator('[data-encounter-flee]:not([disabled])').click();
    await battle.waitFor({ state: 'hidden' });
    const receipt = adventure.locator('#adventure-result-dialog:visible');
    await receipt.waitFor({ timeout: 15000 });
    assert.equal(await adventure.locator('#adventure-result-title').textContent(), 'Fuite');
    assert.match(await adventure.locator('#adventure-result-rows').textContent(), /\+0 XP/);
    await adventure.locator('#adventure-result-close').click();
    await battle.waitFor({ state: 'detached' });
    const completed = await selectedSave(adventure);
    assert.equal(completed.lastAward.outcome, 'fled');
    assert.equal(completed.processedEncounterKeys.length, 1);
    assert.deepEqual(await canvas.evaluate(() => window.__sculptPlayProbe().actor), point);
    await verifyCancelledResources(running);
    assert.deepEqual(running.missing, []);
    assert.deepEqual(running.errors, []);
    await running.instance.close(); running = null;

    running = await launch(profile, true);
    adventure = await enterAdventure(running.page);
    await loadThroughGallery(adventure);
    const resumed = await selectedSave(adventure);
    assert.equal(resumed.sessionId, completed.sessionId);
    assert.deepEqual(resumed.processedEncounterKeys, completed.processedEncounterKeys);
    assert.deepEqual(resumed.lastAward, completed.lastAward);
    await adventure.locator('#adventure-play:not([disabled])').click();
    map = adventure.frameLocator('#adventure-play-frame');
    canvas = map.locator('#sculpt-canvas');
    await map.locator('#play-menu-button:visible').waitFor({ timeout: 90000 });
    assert.deepEqual(await canvas.evaluate(() => window.__sculptPlayProbe().actor), point);
    await verifyCancelledResources(running);
    assert.deepEqual(running.missing, []);
    assert.deepEqual(running.errors, []);
    return { worldId, opponentId, skillId, abilityActivated: true, arena,
      outcome: completed.lastAward.outcome, processedEncounters: completed.processedEncounterKeys.length,
      resultPersistedAfterRelaunch: true, positionPersistedAfterRelaunch: true };
  } catch (error) {
    console.error('Native combat diagnostic:', JSON.stringify({
      url: running?.page.url(), missing: running?.missing, errors: running?.errors,
      frames: running?.page.frames().map(frame => frame.url())
    }));
    throw error;
  } finally {
    await running?.instance.close().catch(() => {});
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

async function run() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'gensrpg-windows-offline-'));
  let running;
  const report = { publisherCommit: source.publisherCommit, coldStartNoNetwork: false };
  try {
    running = await launch(profile, true);
    let adventure = await enterAdventure(running.page);
    await adventure.locator('#adventure-start-new:not([disabled])').click();
    await adventure.locator('#adventure-player-alias').fill('Windows hors connexion');
    await adventure.locator('#adventure-create:not([disabled])').click();
    await adventure.locator('#adventure-play:not([disabled])').waitFor({ state: 'visible' });
    const created = await selectedSave(adventure);
    report.scene = await playAndReturn(running.page, adventure);
    adventure = running.page.frameLocator('#gensCaptureV2Root iframe');
    await loadThroughGallery(adventure);
    const checkpoint = await selectedSave(adventure);
    assert.equal(checkpoint.sessionId, created.sessionId);
    report.worldRoundTrip = await exportAndImportWorld(running.instance, running.page, profile);
    const displayMode = await running.instance.evaluate(({ Menu, BrowserWindow }) => {
      const item = Menu.getApplicationMenu().items[0].submenu.items[0];
      const window = BrowserWindow.getAllWindows()[0];
      const before = window.isFullScreen();
      item.click(item, window, {});
      return { accelerator: item.accelerator, before, fullscreen: window.isFullScreen() };
    });
    assert.equal(displayMode.accelerator, 'F11');
    assert.equal(displayMode.fullscreen, !displayMode.before);
    await verifyCancelledResources(running);
    assert.deepEqual(running.missing, [], 'all required application resources must be present offline');
    assert.deepEqual(running.errors, [], 'the real renderer must start without injected substitutes');
    report.cancelledRequestsRechecked = running.cancelledRequests.length;
    await running.instance.close(); running = null;
    running = await launch(profile, displayMode.fullscreen);
    adventure = await enterAdventure(running.page);
    await loadThroughGallery(adventure);
    const resumed = await selectedSave(adventure);
    assert.equal(resumed.sessionId, created.sessionId);
    assert.deepEqual(resumed.party, checkpoint.party);
    assert.deepEqual(resumed.world, checkpoint.world);
    await playAndReturn(running.page, adventure);
    await verifyCancelledResources(running);
    assert.deepEqual(running.missing, []);
    assert.deepEqual(running.errors, []);
    report.cancelledRequestsRechecked += running.cancelledRequests.length;
    report.coldStartNoNetwork = true;
    report.saveResumedAfterRelaunch = true;
    report.fullscreenPreferencePersisted = true;
    report.nativeJsonRoundTrip = true;
    report.sessionId = resumed.sessionId;
    await running.instance.close(); running = null;
    report.combat = await combatRoundTrip();
    await fs.mkdir('smoke-results', { recursive: true });
    await fs.writeFile('smoke-results/windows-offline.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error('Offline test diagnostic:', JSON.stringify({
      url: running?.page.url(), missing: running?.missing, errors: running?.errors,
      frames: running?.page.frames().map(frame => frame.url())
    }));
    throw error;
  } finally {
    await running?.instance.close().catch(() => {});
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
