'use strict';
// 19 décembre 2026 — chargement plus rapide : un worker publié (CACHE_NAME
// estampillé avec le SHA de la release) sert scripts et assets depuis SON
// cache, sans retélécharger. Une page d'une autre release le fait revenir
// au réseau et vider son cache, pour ne jamais mélanger ancien code et
// nouveau HTML. Le worker source non estampillé garde le réseau d'abord.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const sha='c'.repeat(40),other='d'.repeat(40);
const html=s=>'<!doctype html><meta name="z40k-app-version" content="gensrpg-release-'+s.slice(0,12)+'"><p>app</p>';

function boot(worker,{page=html(sha)}={}){
  const handlers=new Map(),stores=new Map(),fetched=[];
  const store=name=>{if(!stores.has(name))stores.set(name,new Map());return stores.get(name)};
  const caches={
    keys:async()=>[...stores.keys()],
    delete:async name=>stores.delete(name),
    open:async name=>{const s=store(name);return{
      put:async(req,res)=>{s.set(typeof req==='string'?req:req.url,res.clone())},
      match:async req=>s.get(typeof req==='string'?req:req.url)}},
    match:async req=>{for(const s of stores.values()){const r=s.get(typeof req==='string'?req:req.url);if(r)return r}}
  };
  const self={location:{origin:'https://example.github.io'},
    registration:{scope:'https://example.github.io/Zombicide-40k/',update:async()=>{}},
    skipWaiting(){},clients:{claim:async()=>{}},addEventListener(t,cb){handlers.set(t,cb)}};
  const fetch=async input=>{const u=String(input.url||input);fetched.push(u);
    return new Response(/\.m?js/.test(u)?'NETWORK-JS':page,{status:200})};
  vm.runInNewContext(worker,{self,URL,Request,Response,caches,fetch,console},{filename:'service-worker.js'});
  const cacheName=worker.match(/^const CACHE_NAME = "([^"]+)";/m)[1];
  const dispatch=async request=>{let answer;const waits=[];
    handlers.get('fetch')({request,respondWith(p){answer=Promise.resolve(p)},waitUntil(p){waits.push(Promise.resolve(p))}});
    const res=await answer;await Promise.all(waits);return res};
  return{dispatch,fetched,stores,cacheName,store};
}
const script=u=>({method:'GET',url:'https://example.github.io/Zombicide-40k/'+u,destination:'script',mode:'cors'});
const nav={method:'GET',url:'https://example.github.io/Zombicide-40k/',destination:'document',mode:'navigate'};

test('published release serves an already cached script without downloading it again',async()=>{
  const {stampWorkerForCommit}=await import('../tools/version_pwa_release_worker.mjs');
  const h=boot(stampWorkerForCommit(source,sha));
  h.store(h.cacheName).set(script('assets/gensrpg/a.js').url,new Response('CACHED-JS'));
  assert.equal(await (await h.dispatch(nav)).text(),html(sha),'same-release page');
  assert.equal(await (await h.dispatch(script('assets/gensrpg/a.js'))).text(),'CACHED-JS');
  assert.equal(await (await h.dispatch(script('vendor/x/mod.mjs'))).text(),'NETWORK-JS','miss goes to network');
  assert.ok(h.store(h.cacheName).has(script('vendor/x/mod.mjs').url),'miss is cached for the next launch');
  assert.equal(await (await h.dispatch(script('vendor/x/mod.mjs'))).text(),'NETWORK-JS');
  assert.equal(h.fetched.filter(u=>u.includes('mod.mjs')).length,1,'second launch reads the cache');
  assert.equal(h.fetched.filter(u=>u.includes('a.js')).length,0);
});

test('a page from ANOTHER release drops the old cache and returns to network first',async()=>{
  const {stampWorkerForCommit}=await import('../tools/version_pwa_release_worker.mjs');
  const h=boot(stampWorkerForCommit(source,sha),{page:html(other)});
  h.store(h.cacheName).set(script('assets/gensrpg/a.js').url,new Response('OLD-JS'));
  await h.dispatch(nav);
  assert.equal(h.stores.has(h.cacheName),false,'old release cache removed');
  assert.equal(await (await h.dispatch(script('assets/gensrpg/a.js'))).text(),'NETWORK-JS');
  h.store(h.cacheName).set(script('assets/gensrpg/b.js').url,new Response('OLD-B'));
  assert.equal(await (await h.dispatch(script('assets/gensrpg/b.js'))).text(),'NETWORK-JS','stays network first');
});

test('unstamped source worker keeps network first for scripts',async()=>{
  const h=boot(source);
  h.store(h.cacheName).set(script('assets/gensrpg/a.js').url,new Response('CACHED-JS'));
  assert.equal(await (await h.dispatch(script('assets/gensrpg/a.js'))).text(),'NETWORK-JS');
});

test('the Capture preview release keeps the same-release cache and its isolated namespace',async()=>{
  const {releasePreviewPwaForCommit}=await import('../tools/capture_v2_pwa_release.mjs');
  const sample='<meta name="z40k-app-version" content="16.1-X">\nconst Z40K_APP_VERSION = "16.1-X";';
  const {worker,cacheName}=releasePreviewPwaForCommit(source,sample,sha);
  assert.equal(cacheName,'gensrpg-preview-capture-v2-'+sha.slice(0,12));
  const h=boot(worker);
  h.store(h.cacheName).set(script('preview/capture-v2-pr225/vendor/m.js').url,new Response('CACHED-JS'));
  assert.equal(await (await h.dispatch(script('preview/capture-v2-pr225/vendor/m.js'))).text(),'CACHED-JS');
});

test('audio and manifest stay network first (range requests)',()=>{
  assert.match(source,/request\.destination==="audio"\|\|\/\\\.\(mp3\|wav\|ogg\|m4a\)\$\/i\.test\(url\.pathname\)\)\{event\.respondWith\(networkFirst\(request\)\)/);
});
