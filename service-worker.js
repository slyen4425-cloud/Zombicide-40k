const CACHE_NAME = "gensrpg-cache-16.78.119-pwa-safe-updates-v1";
// gensrpg-cache-16.78.114.11-native-ui-authority
// gensrpg-cache-16.78.114.11-armor-melee-damage
// gensrpg-cache-16.78.114.10-hit-entry-compositor-walls
// gensrpg-cache-16.78.114.9-browser-profiled-combat
// gensrpg-cache-16.78.114.8-touch-stable-walls
// Compatibility markers kept for existing deployment guards:
// gensrpg-cache-16.78.40-authored-movement
// gensrpg-cache-16.78.72-perceptual-actor-scale
// gensrpg-cache-16.78.73-clean-dynamic-stats
// gensrpg-cache-16.78.74-restored-visuals
// gensrpg-cache-16.78.75-final-exit-hero-art
// gensrpg-cache-16.78.76-direct-final-exit
// gensrpg-cache-16.78.77-builder-events
// gensrpg-cache-16.78.78-event-popup-ambush-finish
// gensrpg-cache-16.78.79-final-popup-reinforcement
// gensrpg-cache-16.78.80-terminal-button-position
// gensrpg-cache-16.78.81-configurable-events
// gensrpg-cache-16.78.82-event-palette
// gensrpg-cache-16.78.83-event-config-click
// gensrpg-cache-16.78.84-event-highlight
// gensrpg-cache-16.78.92-stat-runtime-link
// gensrpg-cache-16.78.93-editor-cleanup
// gensrpg-cache-16.78.94-stat-engine-cleanup
// gensrpg-cache-16.78.95-native-defense-armor-movement
// gensrpg-cache-16.78.97-stability-guard
// gensrpg-cache-16.78.98-hero-art-stat-cost
// gensrpg-cache-16.78.99-sheet-ui-stability
// gensrpg-cache-16.78.100-ui-cleanup
// gensrpg-cache-16.78.101-canonical-stats-consolidation
// gensrpg-cache-16.78.102-equipment-stat-cleanup
// gensrpg-cache-16.78.102.2-mobile-combat-performance
// gensrpg-cache-16.78.103-tactical-combat-v2
// gensrpg-cache-16.78.104-survival-isolation
// gensrpg-cache-16.78.105-tactical-entry-routing
// gensrpg-cache-16.78.106-real-tactical-runtime
// gensrpg-cache-16.78.107-tactical-actions-dice-terrain
// gensrpg-cache-16.78.107.1-tactical-readability-roll-walls
// gensrpg-cache-16.78.108-detection-texture-pawn-actions
// gensrpg-cache-16.78.109-timeline-range-wall-ux
// gensrpg-cache-16.78.110-full-stat-tactical
// gensrpg-cache-16.78.111-tactical-runtime-fixes
// gensrpg-cache-16.78.112-combat-coherence
// gensrpg-cache-16.78.113-authoritative-runtime-fixes
// gensrpg-cache-16.78.114-wall-detection-dice
// gensrpg-cache-16.78.114.1-keep-vision-revert-wall-dice
// gensrpg-cache-16.78.114.2-builder-wall-survival-dice
// gensrpg-cache-16.78.114.3-wall-dice-transition-menu
// gensrpg-cache-16.78.114.4-combat-session-recovery
// gensrpg-cache-16.78.114.5-wall-dice-stats
// gensrpg-cache-16.78.114.6-consolidated-tactical-runtime
// gensrpg-cache-16.78.114.7-root-wall-dice-stats

const CORE_FILES = [
  "./","./index.html","./assets/dungeon/dungeon-core-317.js","./assets/dungeon/dungeon-core-318.js","./assets/dungeon/dungeon-large-room-support-167834.js","./assets/gensrpg/core/storage-v1.js","./assets/gensrpg/core/dice-v1.js","./assets/gensrpg/shell/pwa-manifest-dynamic-v1.js","./assets/gensrpg/core/legacy-visual-data-v1.js","./assets/gensrpg/core/legacy-magic-sounds-v1.js","./assets/gensrpg/builders/legacy-ability-skill-catalog-v1.js","./assets/gensrpg/builders/legacy-enemy-editor-v1.js","./assets/gensrpg/builders/legacy-rpg-universe-editor-v1.js","./assets/gensrpg/builders/legacy-character-entity-editors-v1.js","./assets/gensrpg/survival/legacy-wave-presets-spawn-v1.js","./assets/gensrpg/capture/legacy-monolith-functions-v1.js","./assets/gensrpg/dungeon/legacy-rpg-rules-talents-v1.js","./assets/gensrpg/dungeon/core303-timeline-single-authority-v1.js","./assets/gensrpg/shell/legacy-hub-family-ui-v1.js","./assets/gensrpg/builders/equipment-library-editor-v1.js","./assets/gensrpg/core/legacy-cloud-sync-backup-v1.js","./assets/gensrpg/capture/legacy-patches/capture-gameplay-modal-mount-v1.js","./assets/gensrpg/capture/legacy-patches/capture-playtest-fix128-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix129-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix130-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix131-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix132-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix133-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix134-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix135-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix136-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix137-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix138-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix139-v1.js","./assets/gensrpg/capture/legacy-patches/capture-fix140-v1.js","./assets/gensrpg/capture/legacy-patches/capture-items141-v1.js","./assets/gensrpg/capture/legacy-patches/capture-buffs142-v1.js","./assets/gensrpg/capture/legacy-patches/capture-buff-fx143-v1.js","./assets/gensrpg/capture/legacy-patches/capture-ability-truth144-v1.js","./assets/gensrpg/core/progression-v1.js","./assets/gensrpg/core/text-utils-v1.js","./assets/gensrpg/survival/entry-v1.js","./assets/gensrpg/dungeon/entry-v1.js","./assets/dungeon/dungeon-room-creator-100.js","./assets/dungeon/dungeon-room-creator-v2-167819.js","./assets/dungeon/dungeon-room-creator-feedback-167821.js","./assets/dungeon/dungeon-room-visual-config-167826.js","./assets/dungeon/dungeon-room-visual-hotfix-167827.js","./assets/dungeon/dungeon-authored-cache-visual-167852.js","./assets/dungeon/dungeon-authored-event-cells-167877.js","./assets/dungeon/dungeon-event-runtime-fix-167878.js","./assets/dungeon/dungeon-grid-display-recovery-167856.js","./assets/dungeon/dungeon-source-render-stability-167877.js","./assets/dungeon/dungeon-authored-final-exit-167875.js","./assets/dungeon/creatures/dng_wall_block.jpg","./assets/dungeon/creatures/dng_floor_stone_01.png","./assets/dungeon/creatures/dng_floor_cave_01.png","./assets/dungeon/creatures/dng_floor_forest_01.png","./assets/dungeon/creatures/dng_floor_ice_01.png","./assets/dungeon/creatures/dng_floor_lava_01.png","./assets/dungeon/creatures/dng_aldren.png","./assets/dungeon/creatures/dng_lyra.png","./assets/dungeon/creatures/dng_brom.png","./assets/dungeon/dungeon-room-template-content-167828.js","./assets/dungeon/dungeon-room-grid-capture-167830.js","./assets/dungeon/dungeon-room-content-ui-167831.js","./assets/dungeon/dungeon-random-library-content-167832.js","./assets/dungeon/dungeon-world-builder-167821.js","./assets/dungeon/dungeon-room-runtime-167822.js","./assets/dungeon/dungeon-world-runtime-167823.js","./assets/dungeon/dungeon-world-session-bridge-167832.js","./assets/dungeon/dungeon-zone-content-167824.js","./assets/dungeon/dungeon-authored-runtime-167839.js","./assets/dungeon/dungeon-equipment-ui.js","./assets/gensrpg/core/inventory-equipped-view-v1.js","./assets/gensrpg/core/equipment-bonus-sets-v1.js","./assets/gensrpg/core/equipment-evolution-v1.js","./assets/dungeon/dungeon-equipment-hotfix-167817.js","./assets/dungeon/dungeon-set-editor-167818.js","./assets/gensrpg/gens-world-summary-167820.js","./assets/gensrpg/gens-multiplayer-entry-167831.js","./assets/gensrpg/gens-ui-recovery-167843.js","./assets/gensrpg/core/stats-normalization-v1.js","./assets/gensrpg/core/stats-value-engine-v1.js","./assets/gensrpg/core/stats-hero-values-v1.js","./assets/gensrpg/core/stats-modifier-provider-v1.js","./assets/gensrpg/core/stats-derived-values-v1.js","./assets/gensrpg/core/stats-snapshot-v1.js","./assets/gensrpg/gens-rpg-stats-clean-167874.js","./assets/gensrpg/gens-dungeon-hero-art-repair-167874.js","./assets/gensrpg/gens-hero-editor-dynamic-167897.js","./assets/gensrpg/gens-dungeon-hero-ingame-art-167898.js","./assets/gensrpg/gens-dungeon-sheet-art-stability-167899.js","./assets/gensrpg/gens-stat-upgrade-policy-167898.js","./assets/gensrpg/gens-dungeon-ui-cleanup-1678100.js","./assets/gensrpg/gens-equipment-stat-cleanup-1678102.js","./assets/gensrpg/gens-mobile-combat-performance-16781022.js","./assets/gensrpg/core/runtime-bootstrap-v1.js","./assets/gensrpg/tactical/entry-v1.js","./assets/gensrpg/gens-rpg-tactical-combat-v2.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-adapter.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-rules.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-integration.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-ui.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-bridge.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-polish-1678108.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-polish-1678109.js","./assets/gensrpg/gens-rpg-tactical-combat-v2-stats-1678110.js","./assets/gensrpg/gens-rpg-tactical-runtime-fixes-1678111.js","./assets/gensrpg/gens-rpg-tactical-combat-coherence-1678112.js","./assets/gensrpg/gens-rpg-tactical-runtime-authority-1678113.js","./assets/gensrpg/gens-rpg-tactical-hotfix-1678114.js","./assets/gensrpg/gens-rpg-tactical-visual-dice-16781142.js","./assets/gensrpg/gens-rpg-tactical-session-guard-16781144.js","./assets/gensrpg/gens-rpg-runtime-repair-1678106.js","./manifest.json"
];
// Lighter first visit (23 December 2026). "no-cache" always asks the server
// before reusing the browser copy, so a release is never stale, but a file the
// page (or the other worker) has just downloaded is not downloaded twice.
// The large Dungeon pictures are not used by Monster Capture: they are kept in
// the cache the first time a screen shows them, not at install.
const GENS_DEFERRED_PRECACHE=/assets\/dungeon\/creatures\/dng_[a-z0-9_]+\.(?:png|jpg)$/;
async function cacheFresh(cache,file){try{if(GENS_DEFERRED_PRECACHE.test(file))return;const url=new URL(file,self.registration.scope);const request=new Request(url.href,{cache:"no-cache"});const response=await fetch(request);if(response&&response.ok)await cache.put(request,response.clone())}catch(error){console.warn("Impossible de mettre en cache :",file)}}
// Same-release cache first (19 décembre 2026). Pages artifacts are immutable:
// the build stamps CACHE_NAME with the 12-hex release SHA, so one cache holds
// exactly one release. Scripts and assets are then served from this cache at
// once instead of being downloaded again on every launch. The unstamped
// source worker keeps the former network-first behaviour. When a top-level
// navigation returns a page from ANOTHER release, this worker drops its cache
// and returns to network-first, so old cached code never runs with new HTML.
const GENS_RELEASE_SHA12=(CACHE_NAME.match(/-([a-f0-9]{12})$/)||[])[1]||null;
let gensOtherReleaseSeen=false;
function gensSameReleaseCacheFirst(){return !!GENS_RELEASE_SHA12&&!gensOtherReleaseSeen}
async function gensNoteShellRelease(response){
  if(!GENS_RELEASE_SHA12||gensOtherReleaseSeen)return;
  try{
    const html=await response.text();
    const marker=html.match(/<meta name="z40k-app-version" content="([^"]+)">/);
    if(marker&&marker[1]==="gensrpg-release-"+GENS_RELEASE_SHA12)return;
    gensOtherReleaseSeen=true;
    await caches.delete(CACHE_NAME);
  }catch(error){gensOtherReleaseSeen=true}
}
async function releaseCacheFirst(request){
  if(!gensSameReleaseCacheFirst())return networkFirst(request);
  try{
    if((await caches.keys()).includes(CACHE_NAME)){
      const cached=await (await caches.open(CACHE_NAME)).match(request);
      if(cached)return cached;
    }
  }catch(error){}
  return networkFirst(request);
}
async function networkFirst(request){let fresh;try{fresh=await gensPatientNetwork(fetch(request,{cache:"no-store"}),request)}catch(error){return (await caches.match(request))||Response.error()}if(fresh&&fresh.ok)await gensRemember(request,fresh);return fresh}
// The resolver is the only authority for choosing creature assets and their
// immutable SHA. The PWA only caches a requested official image; it never
// chooses/fallbacks to another sprite, requests a mutable branch or installs a
// second media owner. Unrelated external requests stay browser-owned.
function isPinnedCaptureLabImage(request,url){
  if(request.destination!=="image"||url.protocol!=="https:"||
     url.hostname!=="raw.githubusercontent.com"||url.port||url.search)return false;
  const prefix="/slyen4425-cloud/GenSrpg_labo_combat_dynamique/";
  if(!url.pathname.startsWith(prefix))return false;
  const remaining=url.pathname.slice(prefix.length);
  return /^[0-9a-f]{40}[/]assets[/]library[/].+[.](?:png|jpe?g|webp|gif)$/i.test(remaining);
}
async function officialCaptureImageNetworkFirst(request){
  try{
    const fresh=await fetch(request);
    if(fresh&&(fresh.ok||fresh.type==="opaque")){
      try{
        const cache=await caches.open(CACHE_NAME);
        await cache.put(request,fresh.clone());
      }catch(error){console.warn("Impossible de mettre en cache le visuel Capture approuvé :",error)}
    }
    return fresh;
  }catch(error){
    return (await caches.match(request))||Response.error();
  }
}
// gensrpg-pwa-loading-resilience-v1
// Chargement robuste (20 décembre 2026) : voir tools/pwa_loading_resilience_v1.mjs.
// Une écriture de cache n'annule jamais une réponse réseau valide ; les URL à
// usage unique (_gens_*) ne sont pas gardées ; un réseau figé laisse place à
// la copie en cache après GENS_NETWORK_PATIENCE_MS.
const GENS_NETWORK_PATIENCE_MS=10000;
// true : n'écrit que si le cache de CE worker existe encore (jamais recréer
// un espace retiré par un worker plus récent) ; false : comportement d'origine.
const GENS_CACHE_ONLY_EXISTING=false;
const gensServedFromCache=new WeakSet();
function gensOneShotUrl(url){for(const key of url.searchParams.keys())if(key.startsWith("_gens_"))return true;return false}
async function gensRemember(request,response){
  if(!response||!response.ok||gensServedFromCache.has(response))return;
  try{
    if(gensOneShotUrl(new URL(request.url)))return;
    if(GENS_CACHE_ONLY_EXISTING&&!(await caches.keys()).includes(CACHE_NAME))return;
    const cache=await caches.open(CACHE_NAME);
    await cache.put(request,response.clone());
  }catch(error){console.warn("Cache PWA ignoré :",error&&error.name||error)}
}
function gensPatientNetwork(pending,request){
  if(typeof setTimeout!=="function")return pending;
  return new Promise((resolve,reject)=>{
    let settled=false;
    const timer=setTimeout(()=>{caches.match(request).then(cached=>{if(cached&&!settled){settled=true;gensServedFromCache.add(cached);resolve(cached)}},()=>{})},GENS_NETWORK_PATIENCE_MS);
    pending.then(response=>{clearTimeout(timer);if(!settled){settled=true;resolve(response)}},error=>{clearTimeout(timer);if(!settled){settled=true;reject(error)}});
  });
}
self.addEventListener("install",event=>{self.skipWaiting();event.waitUntil(caches.open(CACHE_NAME).then(async cache=>{for(const file of CORE_FILES)await cacheFresh(cache,file)}))});
self.addEventListener("activate",event=>{event.waitUntil((async()=>{const cacheNames=await caches.keys();await Promise.all(cacheNames.filter(name=>name.startsWith("gensrpg-cache-")&&name!==CACHE_NAME).map(name=>caches.delete(name)));await self.clients.claim()})())});
self.addEventListener("message",event=>{if(event.data&&event.data.type==="SKIP_WAITING")self.skipWaiting()});
// A standalone PWA must check for a newer worker when launched from its icon.
// This is independent of the browser tab and never clears user storage.
self.addEventListener("fetch",event=>{const request=event.request;if(request.method!=="GET")return;const url=new URL(request.url);if(isPinnedCaptureLabImage(request,url)){event.respondWith(officialCaptureImageNetworkFirst(request));return}if(url.origin!==self.location.origin)return;if(request.mode!=="navigate"&&gensOneShotUrl(url))return;if(request.mode==="navigate"||request.destination==="document"){event.waitUntil(self.registration.update().catch(()=>{}));event.respondWith((async()=>{try{const url=new URL(request.url);url.searchParams.set("_gens_pwa_refresh",String(Date.now()));const fresh=await fetch(url.href,{cache:"no-store",credentials:"same-origin",redirect:"follow"});if(fresh&&fresh.ok)await gensRemember(request,fresh);if(fresh&&fresh.ok&&request.destination==="document")await gensNoteShellRelease(fresh.clone());return fresh}catch(error){return (await caches.match(request))||(await caches.match("./index.html"))||Response.error()}})());return}if(request.destination==="script"||request.destination==="style"||/\.(?:js|mjs|css)$/i.test(url.pathname)){event.respondWith(releaseCacheFirst(request));return}if(request.destination==="manifest"||request.destination==="audio"||/\.(mp3|wav|ogg|m4a)$/i.test(url.pathname)){event.respondWith(networkFirst(request));return}if(url.pathname.includes("/assets/dungeon/")||url.pathname.includes("/assets/gensrpg/")){event.respondWith(releaseCacheFirst(request));return}if(gensOtherReleaseSeen){event.respondWith(networkFirst(request));return}event.respondWith((async()=>{const cached=await caches.match(request);if(cached)return cached;let fresh;try{fresh=await gensPatientNetwork(fetch(request),request)}catch(error){return Response.error()}if(fresh&&fresh.ok)await gensRemember(request,fresh);return fresh})())});
