// 20 décembre 2026 — « parfois le jeu ne charge pas la page suivante » :
// Jouer restait sur « Chargement du bestiaire officiel… » avec Nouvelle
// partie / Charger partie grisés. Une requête figée ne doit plus bloquer :
// délai + réessai automatique, puis un bouton « Réessayer » visible.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fetchOfficialAdventureJsonV1}
 from '../assets/gensrpg/capture-v2/adventure-official-json-v1.mjs';

const BASE='https://example.test/Zombicide-40k/preview/capture-v2-pr225/assets/gensrpg/capture-v2/adventure-app-v1.mjs';
const KEY='fresh-release-uuid-20261220';
const read=rel=>readFileSync(new URL('../'+rel,import.meta.url),'utf8');

test('a stalled official JSON request is abandoned and retried automatically',async()=>{
 let calls=0,aborted=0;
 const request=(url,options)=>{
  calls++;
  options.signal?.addEventListener('abort',()=>aborted++);
  if(calls===1)return new Promise(()=>{}); // connexion figée
  return Promise.resolve({ok:true,status:200,json:async()=>({fresh:true,url:url.href})});
 };
 const out=await fetchOfficialAdventureJsonV1('./delivery-manifest.json',BASE,KEY,request,{timeoutMs:30});
 assert.equal(out.fresh,true);
 assert.equal(calls,2,'exactly one automatic retry');
 assert.equal(aborted,1,'the stalled request is aborted');
 assert.match(out.url,/_gens_capture_load=fresh-release-uuid-20261220/,'same immutable boot key');
});

test('network errors and 5xx are retried once, then fail with a readable message',async()=>{
 let calls=0;
 const out=await fetchOfficialAdventureJsonV1('./delivery-manifest.json',BASE,KEY,async()=>{
  calls++;
  if(calls===1)throw new TypeError('Failed to fetch');
  return {ok:true,status:200,json:async()=>({ok:1})};
 },{timeoutMs:1000});
 assert.deepEqual(out,{ok:1});
 calls=0;
 await assert.rejects(fetchOfficialAdventureJsonV1('./delivery-manifest.json',BASE,KEY,
  async()=>{calls++;return {ok:false,status:503};},{timeoutMs:1000}),/HTTP 503/);
 assert.equal(calls,2);
 calls=0;
 await assert.rejects(fetchOfficialAdventureJsonV1('./delivery-manifest.json',BASE,KEY,
  ()=>{calls++;return new Promise(()=>{});},{timeoutMs:20}),/Délai dépassé/);
 assert.equal(calls,2,'never waits forever');
});

test('a missing official source (4xx) still fails closed without retry or fallback',async()=>{
 let calls=0;
 await assert.rejects(fetchOfficialAdventureJsonV1('./delivery-manifest.json',BASE,KEY,
  async()=>{calls++;return {ok:false,status:404};}),/Source officielle indisponible \(HTTP 404\)/);
 assert.equal(calls,1);
});

test('Jouer page offers « Réessayer » even when a game module never downloads',()=>{
 const html=read('assets/gensrpg/capture-v2/adventure.html');
 const inline=html.indexOf('window.gensAdventureBootRetryV1=show');
 const module=html.indexOf('<script type="module" src="./adventure-app-v1.mjs">');
 assert.ok(inline>0&&inline<module,'classic watchdog runs before (and without) the module graph');
 assert.match(html,/WAIT_MS=25000/);
 assert.match(html,/target\.tagName==='SCRIPT'/,'script download failures surface the retry');
 assert.match(html,/window\.location\.reload\(\)/,'retry reloads only this page');
 const app=read('assets/gensrpg/capture-v2/adventure-app-v1.mjs');
 assert.match(app,/markAdventureBootReadyV1\(\);\n  stateMessage\('Prêt pour l’aventure/);
 assert.match(app,/window\.gensAdventureBootRetryV1\?\.\('Aventure indisponible : '\+error\.message\)/);
});

test('Shell loading mask offers Réessayer / Retour for every native page (game and editors)',()=>{
 const shell=read('assets/gensrpg/capture-v2/shell-entry-v1.js');
 assert.match(shell,/const NATIVE_LOADING_PATIENCE_MS=15000;/);
 assert.match(shell,/retry\.textContent='↻ Réessayer'/);
 assert.match(shell,/back\.textContent='← Retour'/);
 assert.match(shell,/nativeFrame\.src=nativeFrame\.src;/);
 assert.match(shell,/clearLoadingTimer\(previous\.watchdog\)/,'leaving the page cancels the watchdog');
});
