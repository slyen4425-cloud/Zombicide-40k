// Chargement robuste des service workers GenSRPG (20 décembre 2026).
//
// Retour de test : « parfois le jeu ne charge pas la page suivante (dans les
// deux univers, l'éditeur, même en jeu) ; un retour arrière puis relancer
// corrige ». Trois défauts du worker pouvaient figer ou casser une page :
//  1. Une écriture de cache qui échoue (stockage plein, quota) transformait
//     une réponse réseau VALIDE en erreur : le module ou le JSON demandé
//     n'arrivait jamais et la page restait sur son écran de chargement.
//  2. Les URL à usage unique (paramètre `_gens_*`, ex. `_gens_capture_load`
//     ajouté à chaque lancement de « Jouer ») étaient toutes gardées : environ
//     1 Mo de plus dans le cache à chaque partie lancée, jamais relu.
//  3. Aucune limite de temps : une connexion mobile figée bloquait pour
//     toujours. Désormais, après GENS_NETWORK_PATIENCE_MS, une copie déjà
//     en cache est servie si elle existe ; sinon on attend le réseau, et la
//     page propose elle-même « Réessayer ».
//
// Une seule transformation, appliquée au worker de la PWA principale
// (source) et au worker de la PWA Capture (compilé depuis le candidat
// immuable). Elle échoue fermée si le worker ne correspond plus.
export const GENS_PWA_LOADING_RESILIENCE_MARKER_V1='// gensrpg-pwa-loading-resilience-v1';

const helpers=onlyExistingCache=>`${GENS_PWA_LOADING_RESILIENCE_MARKER_V1}
// Chargement robuste (20 décembre 2026) : voir tools/pwa_loading_resilience_v1.mjs.
// Une écriture de cache n'annule jamais une réponse réseau valide ; les URL à
// usage unique (_gens_*) ne sont pas gardées ; un réseau figé laisse place à
// la copie en cache après GENS_NETWORK_PATIENCE_MS.
const GENS_NETWORK_PATIENCE_MS=10000;
// true : n'écrit que si le cache de CE worker existe encore (jamais recréer
// un espace retiré par un worker plus récent) ; false : comportement d'origine.
const GENS_CACHE_ONLY_EXISTING=${onlyExistingCache?'true':'false'};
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
`;

const WRITE='(?:if\\(\\(await caches\\.keys\\(\\)\\)\\.includes\\(CACHE_NAME\\)\\)\\{const cache=await caches\\.open\\(CACHE_NAME\\);await cache\\.put\\(request,fresh\\.clone\\(\\)\\)\\}|const cache=await caches\\.open\\(CACHE_NAME\\);await cache\\.put\\(request,fresh\\.clone\\(\\)\\))';

function replaceOnce(source,pattern,replacement,label){
  const matches=[...source.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'))];
  if(matches.length!==1)throw Error('PWA loading resilience: '+label+' found '+matches.length+' times; refuse blind patch');
  return source.replace(pattern,replacement);
}

export function hardenServiceWorkerLoadingV1(source){
  if(typeof source!=='string')throw TypeError('Invalid service worker source');
  if(source.includes(GENS_PWA_LOADING_RESILIENCE_MARKER_V1))return source;
  // Keep each worker's own cache-write ownership rule.
  const onlyExistingCache=source.includes('if((await caches.keys()).includes(CACHE_NAME)){const cache=await caches.open(CACHE_NAME);await cache.put(request,fresh.clone())}');
  let worker=source;
  worker=replaceOnce(worker,/^async function networkFirst\(request\)\{try\{const fresh=await fetch\(request,\{cache:"no-store"\}\);if\(fresh&&fresh\.ok\)\{(?:if\(\(await caches\.keys\(\)\)\.includes\(CACHE_NAME\)\)\{)?const cache=await caches\.open\(CACHE_NAME\);await cache\.put\(request,fresh\.clone\(\)\)\}?\}return fresh\}catch\(error\)\{return \(await caches\.match\(request\)\)\|\|Response\.error\(\)\}\}$/m,
    'async function networkFirst(request){let fresh;try{fresh=await gensPatientNetwork(fetch(request,{cache:"no-store"}),request)}catch(error){return (await caches.match(request))||Response.error()}if(fresh&&fresh.ok)await gensRemember(request,fresh);return fresh}',
    'networkFirst');
  worker=replaceOnce(worker,new RegExp('const fresh=await fetch\\(url\\.href,\\{cache:"no-store",credentials:"same-origin",redirect:"follow"\\}\\);if\\(fresh&&fresh\\.ok\\)\\{'+WRITE+'\\}'),
    'const fresh=await fetch(url.href,{cache:"no-store",credentials:"same-origin",redirect:"follow"});if(fresh&&fresh.ok)await gensRemember(request,fresh);',
    'navigation cache write');
  worker=replaceOnce(worker,new RegExp('event\\.respondWith\\(\\(async\\(\\)=>\\{const cached=await caches\\.match\\(request\\);if\\(cached\\)return cached;try\\{const fresh=await fetch\\(request\\);if\\(fresh&&fresh\\.ok\\)\\{'+WRITE+'\\}return fresh\\}catch\\(error\\)\\{return Response\\.error\\(\\)\\}\\}\\)\\(\\)\\)'),
    'event.respondWith((async()=>{const cached=await caches.match(request);if(cached)return cached;let fresh;try{fresh=await gensPatientNetwork(fetch(request),request)}catch(error){return Response.error()}if(fresh&&fresh.ok)await gensRemember(request,fresh);return fresh})())',
    'default cache write');
  worker=replaceOnce(worker,/if\(url\.origin!==self\.location\.origin\)return;/,
    'if(url.origin!==self.location.origin)return;if(request.mode!=="navigate"&&gensOneShotUrl(url))return;',
    'same-origin guard');
  worker=replaceOnce(worker,/^self\.addEventListener\("install",/m,
    helpers(onlyExistingCache)+'self.addEventListener("install",','install owner');
  if(/await cache\.put\(request,fresh\.clone\(\)\)\}/.test(worker))
    throw Error('PWA loading resilience: an unguarded fetch cache write remains');
  return worker;
}
