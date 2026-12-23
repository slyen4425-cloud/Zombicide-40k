'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');

const tool=()=>import(pathToFileURL(path.resolve(__dirname,'../tools/split_media_site.mjs')).href);
const config={baseUrl:'https://slyen4425-cloud.github.io/gensrpg-media/'};
const trial='preview/capture-v2-pr225/';
const lib=trial+'vendor/exploration-lab/capture-assets/assets/library/';
function fixture(extra={}){
 const site=fs.mkdtempSync(path.join(os.tmpdir(),'media-split-'));
 const files={'index.html':'root',[lib+'capture/a.webp']:'A',[lib+'core/b.png']:'B',
  [trial+'x/loader.js']:"new URL('../../capture-assets/assets/library/',import.meta.url);new URL('capture-assets/assets/library/'+f,root)",
  [trial+'x/resolver.js']:'"https://slyen4425-cloud.github.io/Zombicide-40k/'+trial+'vendor/exploration-lab/capture-assets/assets/library/"',
  ...extra};
 for(const [rel,value] of Object.entries(files)){
  fs.mkdirSync(path.dirname(path.join(site,rel)),{recursive:true});
  fs.writeFileSync(path.join(site,rel),value);
 }
 const manifest={schema:'gensrpg-media-manifest-v1',files:[['capture/a.webp','A'],['core/b.png','B']]
  .map(([rel,v])=>({path:'assets/library/'+rel,sha256:crypto.createHash('sha256').update(v).digest('hex')}))};
 return {site,manifest};
}
test('the repository configuration is a valid same-origin media site',async()=>{
 const {readMediaSiteConfig}=await tool();
 assert.doesNotThrow(()=>readMediaSiteConfig(path.resolve(__dirname,'../tools/media_site.v1.json')));
});
test('media leave the main site and every address points to the media site',async()=>{
 const {splitMediaSite}=await tool(),{site,manifest}=fixture();
 const result=splitMediaSite({site,config,manifest});
 assert.deepEqual([result.files,result.rewritten],[2,3]);
 assert.equal(fs.existsSync(path.join(site,lib)),false);
 for(const name of ['loader.js','resolver.js']){
  const code=fs.readFileSync(path.join(site,trial,'x',name),'utf8');
  assert.ok(code.includes(config.baseUrl+'assets/library/'));
  assert.ok(!code.includes('capture-assets'));
 }
});
test('nothing is removed while the media site lacks a file',async()=>{
 const {splitMediaSite}=await tool(),{site,manifest}=fixture();
 manifest.files.pop();
 assert.throws(()=>splitMediaSite({site,config,manifest}),/Publish the media site first/);
 assert.equal(fs.existsSync(path.join(site,lib,'core/b.png')),true);
});
test('an unknown address form stops the publication',async()=>{
 const {splitMediaSite}=await tool(),{site,manifest}=fixture({[trial+'x/new.js']:"'/abs/capture-assets/assets/library/'"});
 assert.throws(()=>splitMediaSite({site,config,manifest}),/Unknown media address form/);
});
