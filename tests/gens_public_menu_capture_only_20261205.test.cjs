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
