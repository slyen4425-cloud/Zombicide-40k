// Each universe owns its appearance: Monster InvoC official art never leaks
// into another universe; without creator art the app default (gradient) shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+p,import.meta.url),'utf8');
const app=read('adventure-app-v1.mjs'),shell=read('shell-entry-v1.js'),
 presentation=read('shell-creator-presentation-v1.mjs'),
 shellCss=read('shell-style-v1.css'),appCss=read('adventure-style-v1.css');

test('official loading art is projected for Monster InvoC only',()=>{
 assert.match(app,/officialBlobs=selectedUniverseId!==null\?\[\]:/);
 assert.match(app,/if\(activeLoadingImages\.launch\?\.\[0\]\|\|selectedUniverseId===null\)/);
 assert.match(shell,/const artwork=own\?urls:\[officialLoadingArt/);
});
test('the official wallpaper is automatic only in Monster InvoC',()=>{
 assert.match(presentation,/universe==='monster-invoc'/);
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
