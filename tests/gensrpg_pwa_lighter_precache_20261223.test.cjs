'use strict';
// First visit weight: the installing worker must not download again what the
// browser already holds, and must leave the Dungeon pictures for first use.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','service-worker.js'),'utf8');

async function install(){
 const listeners={},asked=[];let pending;
 const context={URL,console,setTimeout,clearTimeout,
  Request:class{constructor(url,options){this.url=url;this.cache=options.cache}},
  fetch:async request=>{asked.push(request);return{ok:true,clone(){return this}}},
  caches:{open:async()=>({put:async()=>{}}),keys:async()=>[]},
  self:{registration:{scope:'https://example.test/app/'},skipWaiting(){},
   addEventListener:(type,fn)=>{listeners[type]=fn}}};
 vm.runInNewContext(source,context);
 listeners.install({waitUntil:promise=>{pending=promise}});
 await pending;
 return asked;
}

test('install revalidates instead of downloading again',async()=>{
 const asked=await install();
 assert.ok(asked.length>100);
 assert.ok(asked.every(request=>request.cache==='no-cache'));
});

test('install leaves the large Dungeon pictures for first use',async()=>{
 const urls=(await install()).map(request=>request.url);
 assert.equal(urls.filter(url=>/dungeon\/creatures\//.test(url)).length,0);
 assert.ok(urls.some(url=>url.endsWith('/assets/gensrpg/core/legacy-visual-data-v1.js')));
});

test('the preview worker gets the same rule from a former or a current source',async()=>{
 const {releasePreviewPwaForCommit}=await import('../tools/capture_v2_pwa_release.mjs');
 const html='<meta name="z40k-app-version" content="x">\nconst Z40K_APP_VERSION = "x";';
 const former=source
  .replace(/const GENS_DEFERRED_PRECACHE=.*\n/,'')
  .replace('if(GENS_DEFERRED_PRECACHE.test(file))return;','')
  .replace('cache:"no-cache"});const response=await fetch(request);if','cache:"reload"});const response=await fetch(request);if');
 assert.ok(former.includes('{cache:"reload"}'));
 for(const input of [former,source]){
  const {worker}=releasePreviewPwaForCommit(input,html,'a'.repeat(40));
  assert.equal(worker.split('GENS_DEFERRED_PRECACHE.test(file)').length,2);
  assert.ok(!worker.includes('{cache:"reload"}'));
 }
});
