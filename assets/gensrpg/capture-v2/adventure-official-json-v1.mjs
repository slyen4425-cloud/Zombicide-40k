// Read-only transport for the exact Combat/Exploration release consumed by
// Monster Capture. A unique URL avoids stale cache-first JSON in an *older*
// installed PWA worker. This does not cache, mutate, publish or choose species.
//
// Chargement robuste (20 décembre 2026) : une requête bloquée (connexion
// mobile figée, réseau lent) ne doit plus laisser l'écran « Jouer » sur
// « Chargement du bestiaire officiel… ». Chaque fichier a un délai maximal ;
// une coupure réseau, un délai dépassé ou une erreur serveur (5xx) relance
// automatiquement la MÊME source une fois. Une source absente (4xx) échoue
// toujours fermée, sans donnée historique ni copie de secours.
export const OFFICIAL_ADVENTURE_JSON_TIMEOUT_MS_V1=20000;
export const OFFICIAL_ADVENTURE_JSON_ATTEMPTS_V1=2;

function transientError(message){
 const error=new Error(message);
 error.gensTransient=true;
 return error;
}

async function requestOnce(request,url,timeoutMs){
 const controller=typeof AbortController==='function'?new AbortController():null;
 let timer=null;
 const timeout=new Promise((_,reject)=>{
  timer=setTimeout(()=>{
   controller?.abort();
   reject(transientError('Délai dépassé ('+Math.round(timeoutMs/1000)+' s) : '+url.pathname));
  },timeoutMs);
 });
 try{
  const options={cache:'no-store'};
  if(controller)options.signal=controller.signal;
  let result;
  try{result=await Promise.race([request(url,options),timeout]);}
  catch(error){
   if(error?.gensTransient)throw error;
   throw transientError('Réseau indisponible ('+(error?.message||'erreur')+') : '+url.pathname);
  }
  if(!result?.ok){
   const status=result?.status??'?';
   const error=new Error('Source officielle indisponible (HTTP '+status+') : '+url.pathname);
   if(typeof status==='number'&&status>=500)error.gensTransient=true;
   throw error;
  }
  try{return await Promise.race([result.json(),timeout]);}
  catch(error){
   if(error?.gensTransient)throw error;
   throw transientError('Réponse incomplète ('+(error?.message||'erreur')+') : '+url.pathname);
  }
 }finally{clearTimeout(timer);}
}

export async function fetchOfficialAdventureJsonV1(relative,baseUrl,loadId,request=globalThis.fetch,
 {timeoutMs=OFFICIAL_ADVENTURE_JSON_TIMEOUT_MS_V1,attempts=OFFICIAL_ADVENTURE_JSON_ATTEMPTS_V1}={}){
 if(typeof relative!=='string'||!relative||typeof baseUrl!=='string'||
    !/^[a-zA-Z0-9-]{16,80}$/.test(loadId)||typeof request!=='function')
  throw new TypeError('Official Adventure JSON request requires an immutable boot key');
 const url=new URL(relative,baseUrl);
 if(!['https:','http:'].includes(url.protocol))throw new TypeError('Official Adventure URL must be HTTP(S)');
 url.searchParams.set('_gens_capture_load',loadId);
 let lastError=null;
 for(let attempt=1;attempt<=Math.max(1,attempts);attempt++){
  try{return await requestOnce(request,url,timeoutMs);}
  catch(error){
   lastError=error;
   if(!error?.gensTransient)throw error;
  }
 }
 throw lastError;
}
