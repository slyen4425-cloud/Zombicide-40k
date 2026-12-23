'use strict';
// UI-only release composition. Never change the historic source index, engine,
// saved data, service worker, module providers, or duplicate an asset library.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const maskedModes=Object.freeze(['survival','adventure','pvp']);
function maskPublicMenu(source){
 let result=source;
 for(const mode of maskedModes){
  const marker='class="gensRootModeCard '+mode+'" onclick=';
  assert.equal(result.split(marker).length,2,'unique root mode card: '+mode);
  result=result.replace(marker,'class="gensRootModeCard '+mode+'" hidden style="display:none!important" onclick=');
 }
 assert.equal(result.split('class="gensRootModeCard capture" onclick=').length,2,'one unchanged Capture entry');
 return result;
}
const arrivalTag='<script src="assets/gensrpg/shell/root-arrival-universes-v1.js"></script>';
function addUniverseArrival(source){
 assert.equal(source.includes(arrivalTag),false,'one arrival owner');
 assert.equal((source.match(/<head\b[^>]*>/gi)||[]).length,1,'unique document head');
 return source.replace(/<head\b[^>]*>/i,tag=>tag+'\n'+arrivalTag);
}
module.exports={maskPublicMenu,maskedModes,addUniverseArrival,arrivalTag};
if(require.main===module){
 const target=path.resolve(process.argv[2]||'');
 assert.equal(target,path.resolve('_site/index.html'),'only existing publisher output may be edited');
 const source=fs.readFileSync(target,'utf8');
 fs.writeFileSync(target,addUniverseArrival(maskPublicMenu(source)),'utf8');
 console.log('Public menu: Capture only, opening on the universes; three original cards preserved, hidden.');
}
