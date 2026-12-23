'use strict';
// Published root only (added by the existing public-menu composition step).
// Opening the app lands directly on the universe choice. The original home
// (options, saves, multiplayer) stays reachable with ?accueil=1.
(function(root){
  const location=root.location;
  const params=new URLSearchParams(location.search);
  // Deliberate home visit, shared room link or sign-in return: stay here.
  if(params.has('accueil')||params.has('join')||params.has('code')||location.hash)return;
  // Android "back" from the universes must be able to leave the app.
  if(root.performance?.getEntriesByType?.('navigation')?.[0]?.type==='back_forward')return;
  const appRoot=new URL('./',root.document.baseURI);
  // The root worker is normally registered on window load, which this early
  // departure never reaches: register it here for offline launch and updates.
  root.navigator.serviceWorker?.register(new URL('service-worker.js',appRoot).href,
    {updateViaCache:'none'}).catch(()=>{});
  const link=root.document.createElement('a');
  link.href=new URL('preview/capture-v2-pr225/index.html?entry=gensrpg-main&launch=capture',appRoot).href;
  link.click();
})(typeof window!=='undefined'?window:globalThis);
