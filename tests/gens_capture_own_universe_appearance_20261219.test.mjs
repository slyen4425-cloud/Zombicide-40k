// Each universe owns its appearance: Monster InvoC official art never leaks
// into another universe; without creator art the app default (gradient) shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {captureWallpaperPlanV1,captureOfficialArtForUniverseV1}
 from '../assets/gensrpg/capture-v2/shell-creator-presentation-v1.mjs';
import {CAPTURE_OFFICIAL_BACKGROUND_ART_V1}
 from '../assets/gensrpg/capture-v2/shell-official-art-v1.mjs';
const read=p=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+p,import.meta.url),'utf8');
const app=read('adventure-app-v1.mjs'),shell=read('shell-entry-v1.js'),
 presentation=read('shell-creator-presentation-v1.mjs'),
 shellCss=read('shell-style-v1.css'),appCss=read('adventure-style-v1.css');

test('official loading art is projected for Monster InvoC only',()=>{
 assert.match(app,/officialBlobs=selectedUniverseId!==null\?\[\]:/);
 assert.match(app,/if\(activeLoadingImages\.launch\?\.\[0\]\|\|selectedUniverseId===null\)/);
 assert.match(shell,/const artwork=own\?urls:\[officialLoadingArt/);
});
test('official wallpapers are offered and rotated in Monster InvoC only',()=>{
 const own=[{id:'first'},{id:'b'}],ids=plan=>plan.pool.map(e=>e.id);
 const official=CAPTURE_OFFICIAL_BACKGROUND_ART_V1.map(a=>a.assetId);
 const universe='unv_manga-test-0001';
 assert.equal(captureOfficialArtForUniverseV1(universe).length,0);
 // No image, or a stored official / automatic choice: never Monster InvoC art.
 for(const choice of [null,'gensrpg:wallpaper:auto',official[0]])
  assert.deepEqual(ids(captureWallpaperPlanV1({universe,choice})),[]);
 // Several imports rotate; one of them can stay fixed.
 for(const choice of [null,'gensrpg:wallpaper:auto',official[0],'gensrpg:wallpaper:own:gone']){
  const plan=captureWallpaperPlanV1({universe,choice,own});
  assert.equal(plan.rotate,true);
  assert.deepEqual(ids(plan),['gensrpg:wallpaper:own:first','gensrpg:wallpaper:own:b']);
 }
 const fixed=captureWallpaperPlanV1({universe,choice:'gensrpg:wallpaper:own:b',own});
 assert.equal(fixed.rotate,false);
 assert.deepEqual(ids(fixed),['gensrpg:wallpaper:own:b']);
 assert.equal(captureWallpaperPlanV1({universe,own:[own[0]]}).rotate,false);
});
test('Monster InvoC keeps its showcase and its creator images',()=>{
 const official=CAPTURE_OFFICIAL_BACKGROUND_ART_V1.map(a=>a.assetId);
 const universe='monster-invoc';
 const vitrine=captureWallpaperPlanV1({universe});
 assert.equal(vitrine.rotate,true);
 assert.deepEqual(vitrine.pool.map(e=>e.id),official);
 // The historical single import stays the fixed wallpaper without a choice.
 const imported=captureWallpaperPlanV1({universe,own:[{id:'first'}]});
 assert.equal(imported.rotate,false);
 assert.deepEqual(imported.pool.map(e=>e.id),['gensrpg:wallpaper:own:first']);
 assert.equal(captureWallpaperPlanV1({universe,choice:'gensrpg:wallpaper:auto',own:[{id:'first'}]}).pool.length,
  official.length+1);
 assert.deepEqual(captureWallpaperPlanV1({universe,choice:official[1],own:[{id:'first'}]}).pool.map(e=>e.id),
  [official[1]]);
});
test('own universes fall back to the default background',()=>{
 assert.match(app,/dataset\.captureOwnUniverse='true'/);
 assert.match(appCss,/html\[data-capture-own-universe="true"\] #adventure-launch-loading/);
 assert.match(shellCss,/\.gensCaptureV2Loading\[data-own-universe="true"\]/);
});
test('a new game in an own universe with one world selects it by name',()=>{
 assert.match(app,/selectedUniverseId!==null&&ownWorlds\.length===1/);
 assert.match(app,/node\.textContent=\(worldDisplayLabels\.get\(w\.id\)\?\?w\.id\)/);
});
