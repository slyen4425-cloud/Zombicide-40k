'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {maskPublicMenu,maskedModes}=require('../tools/stage_genesis_public_menu.cjs');
const source=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
test('the published mask changes only visibility of exactly three root cards',()=>{
 let actual=maskPublicMenu(source);
 assert.deepEqual(maskedModes,['survival','adventure','pvp']);
 for(const mode of maskedModes){
  const original='class="gensRootModeCard '+mode+'" onclick=';
  const hidden='class="gensRootModeCard '+mode+'" hidden style="display:none!important" onclick=';
  assert.equal(actual.split(hidden).length,2);
  assert.equal(actual.split(original).length,1);
  actual=actual.replace(hidden,original);
 }
 assert.equal(actual,source,'all engine, storage and navigation bytes are preserved');
 assert.throws(()=>maskPublicMenu(maskPublicMenu(source)));
});
test('mask fails closed for ambiguous or absent cards',()=>{
 assert.throws(()=>maskPublicMenu(source.replace('class="gensRootModeCard pvp" onclick=','class="other" onclick=')));
 assert.throws(()=>maskPublicMenu(source+'class="gensRootModeCard survival" onclick='));
});

const vm=require('node:vm');
const {addUniverseArrival,arrivalTag}=require('../tools/stage_genesis_public_menu.cjs');
test('the published root opens on the universes, from the head, once',()=>{
 const html=addUniverseArrival(maskPublicMenu(source));
 assert.equal(html.split(arrivalTag).length,2);
 assert.ok(html.indexOf(arrivalTag)<html.indexOf('</head>'));
 assert.equal(html.replace('\n'+arrivalTag,''),maskPublicMenu(source));
 assert.throws(()=>addUniverseArrival(html));
});
test('arrival leaves the home reachable for options, room links, sign-in and back',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../assets/gensrpg/shell/root-arrival-universes-v1.js'),'utf8');
 const app='https://slyen4425-cloud.github.io/Zombicide-40k/';
 const run=(suffix,type='navigate')=>{
  const url=new URL(app+suffix);let opened=null,worker=null;
  const window={location:{search:url.search,hash:url.hash},
   performance:{getEntriesByType:()=>[{type}]},
   navigator:{serviceWorker:{register:async href=>{worker=href}}},
   document:{baseURI:url.href,createElement:()=>({click(){opened=this.href}})}};
  vm.runInNewContext(src,{window,URL,URLSearchParams});
  return {opened,worker};
 };
 const universes=app+'preview/capture-v2-pr225/index.html?entry=gensrpg-main&launch=capture';
 for(const suffix of ['','index.html','?_z40k_reload=1'])
  assert.deepEqual(run(suffix),{opened:universes,worker:app+'service-worker.js'},suffix);
 assert.equal(run('','reload').opened,universes);
 for(const suffix of ['?accueil=1','?join=ABC123','?code=x','#access_token=x'])
  assert.equal(run(suffix).opened,null,suffix);
 assert.equal(run('','back_forward').opened,null);
});
