// Probe a real browser with the PWA origin without loading the production app.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const manifest=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const root='https://github.com/slyen4425-cloud/Zombicide-40k/releases/download/capture-pack-pilot-04daaaf70cd9-v1/';
  const origin='https://slyen4425-cloud.github.io/Zombicide-40k/__release_probe__';
  const browser=await chromium.launch({headless:true});
  try {
    const page=await browser.newPage();
    await page.route(origin,r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Release probe</title>'}));
    await page.goto(origin);
    const result=await page.evaluate(async ({root,manifest})=>{
      try {
        const response=await fetch(root+manifest.archive,{mode:'cors',credentials:'omit'});
        if(!response.ok) return {ok:false,reason:'HTTP '+response.status};
        const data=await response.arrayBuffer();
        const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
        return {ok:true,bytes:data.byteLength,sha};
      }catch(e){return {ok:false,reason:String(e)}}
    },{root,manifest});
    console.log(JSON.stringify({browserDirectDownload:result}));
    if(!result.ok) {
      console.log('Direct browser fetch unavailable; retain existing PWA URLs and test import/native distribution separately.');
      process.exitCode=2;
      return;
    }
    assert.equal(result.bytes,manifest.bytes);
    assert.equal(result.sha,manifest.sha256);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
