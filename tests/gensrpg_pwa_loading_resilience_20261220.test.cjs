'use strict';
// 20 décembre 2026 — « parfois le jeu ne charge pas la page suivante ; un
// retour arrière puis relancer corrige ». Le worker publié (PWA principale et
// PWA Capture) ne doit plus figer ni casser une page :
//  - une écriture de cache qui échoue (stockage plein) ne transforme plus une
//    réponse réseau valide en erreur ;
//  - les URL à usage unique (_gens_*) ne sont plus gardées dans le cache ;
//  - un réseau figé laisse place à la copie en cache au bout d'un délai.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const sha='e'.repeat(40);
const page='<!doctype html><meta name="z40k-app-version" content="gensrpg-release-'+sha.slice(0,12)+'"><p>app</p>';

function boot(worker,{fetchImpl,quotaFull=false,instantTimers=false}={}){
  const handlers=new Map(),stores=new Map(),fetched=[];
  const store=name=>{if(!stores.has(name))stores.set(name,new Map());return stores.get(name)};
  const caches={
    keys:async()=>[...stores.keys()],
    delete:async name=>stores.delete(name),
    open:async name=>{const s=store(name);return{
      put:async(req,res)=>{if(quotaFull){const e=new Error('quota');e.name='QuotaExceededError';throw e}s.set(typeof req==='string'?req:req.url,res.clone())},
      match:async req=>s.get(typeof req==='string'?req:req.url)}},
    match:async req=>{for(const s of stores.values()){const r=s.get(typeof req==='string'?req:req.url);if(r)return r}}
  };
  const self={location:{origin:'https://example.github.io'},
    registration:{scope:'https://example.github.io/Zombicide-40k/',update:async()=>{}},
    skipWaiting(){},clients:{claim:async()=>{}},addEventListener(t,cb){handlers.set(t,cb)}};
  const fetch=fetchImpl||(async input=>{const u=String(input.url||input);fetched.push(u);
    return new Response(/\.m?js/.test(u)?'NETWORK-JS':/\.json/.test(u)?'{"n":1}':page,{status:200})});
  const timers=instantTimers
    ?{setTimeout:(cb)=>{setImmediate(cb);return 1},clearTimeout:()=>{}}
    :{setTimeout,clearTimeout};
  vm.runInNewContext(worker,{self,URL,Request,Response,caches,fetch,console:{warn(){},log(){}},WeakSet,Promise,...timers},{filename:'service-worker.js'});
  const cacheName=worker.match(/^const CACHE_NAME = "([^"]+)";/m)[1];
  store(cacheName); // namespace created by the install pre-cache
  const dispatch=request=>{let answer=null;const waits=[];
    handlers.get('fetch')({request,respondWith(p){answer=Promise.resolve(p)},waitUntil(p){waits.push(Promise.resolve(p))}});
    return answer;};
  return{dispatch,fetched,stores,cacheName,store};
}
const req=(u,destination='script')=>({method:'GET',url:'https://example.github.io/Zombicide-40k/'+u,destination,mode:destination==='document'?'navigate':'cors'});

async function workers(){
  const {stampWorkerForCommit}=await import('../tools/version_pwa_release_worker.mjs');
  const {releasePreviewPwaForCommit}=await import('../tools/capture_v2_pwa_release.mjs');
  const sample='<meta name="z40k-app-version" content="16.1-X">\nconst Z40K_APP_VERSION = "16.1-X";';
  return {
    'PWA principale':stampWorkerForCommit(source,sha),
    'PWA Capture':releasePreviewPwaForCommit(source,sample,sha).worker
  };
}

test('both published workers carry the loading resilience exactly once',async()=>{
  for(const [label,worker] of Object.entries(await workers())){
    assert.equal(worker.split('// gensrpg-pwa-loading-resilience-v1').length,2,label);
    assert.doesNotMatch(worker,/await cache\.put\(request,fresh\.clone\(\)\)\}/,label+': no unguarded cache write');
    assert.match(worker,/if\(request\.mode!=="navigate"&&gensOneShotUrl\(url\)\)return;/,label);
  }
  const {hardenServiceWorkerLoadingV1}=await import('../tools/pwa_loading_resilience_v1.mjs');
  assert.throws(()=>hardenServiceWorkerLoadingV1('self.addEventListener("install",()=>{});'),/refuse blind patch/);
});

test('a full cache (quota) never turns a valid network answer into an error',async()=>{
  for(const [label,worker] of Object.entries(await workers())){
    const h=boot(worker,{quotaFull:true});
    const js=await h.dispatch(req('preview/vendor/never-seen.mjs'));
    assert.equal(js.ok,true,label+': script');
    assert.equal(await js.text(),'NETWORK-JS');
    const data=await h.dispatch(req('vendor/data/never-seen.json',''));
    assert.equal(data.ok,true,label+': other same-origin file');
    const nav=await h.dispatch(req('','document'));
    assert.equal(nav.ok,true,label+': page');
  }
});

test('one-shot _gens_ URLs go straight to the network and are never stored',async()=>{
  for(const [label,worker] of Object.entries(await workers())){
    const h=boot(worker);
    const answer=h.dispatch(req('vendor/bundle.v1.json?_gens_capture_load=abc-123','') );
    assert.equal(answer,null,label+': the worker does not intercept a one-shot URL');
    await (await h.dispatch(req('vendor/other.v1.json',''))).text();
    const kept=[...h.store(h.cacheName).keys()];
    assert.ok(kept.every(u=>!u.includes('_gens_')),label);
  }
});

test('a frozen connection falls back to the cached copy instead of hanging',async()=>{
  for(const [label,worker] of Object.entries(await workers())){
    const h=boot(worker,{instantTimers:true,fetchImpl:()=>new Promise(()=>{})});
    // Network-first file (sounds, manifest; scripts after another release).
    h.store(h.cacheName).set(req('sound_01.mp3','audio').url,new Response('CACHED-MP3'));
    assert.equal(await (await h.dispatch(req('sound_01.mp3','audio'))).text(),'CACHED-MP3',label);
  }
});

test('a frozen connection without any copy keeps waiting (the page offers Réessayer)',async()=>{
  for(const [label,worker] of Object.entries(await workers())){
    const h=boot(worker,{instantTimers:true,fetchImpl:()=>new Promise(()=>{})});
    let settled=false;
    h.dispatch(req('sound_02.mp3','audio')).then(()=>{settled=true},()=>{settled=true});
    await new Promise(r=>setTimeout(r,20));
    assert.equal(settled,false,label+': no invented response');
  }
});
