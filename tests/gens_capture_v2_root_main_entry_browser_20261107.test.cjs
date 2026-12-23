'use strict';
// Production browser path: ONE installed GenSRPG entry -> published Capture V2
// -> real official Adventure iframe -> original GenSRPG home. Never run V1.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const site=path.resolve(process.env.GENSRPG_PAGES_SITE||'_site');
const mount='/Zombicide-40k/';
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8',
 '.mjs':'text/javascript;charset=utf-8','.json':'application/json;charset=utf-8',
 '.css':'text/css;charset=utf-8','.webmanifest':'application/manifest+json',
 '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp',
 '.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(!url.pathname.startsWith(mount)){res.writeHead(404).end('outside main scope');return}
  const rel=decodeURIComponent(url.pathname.slice(mount.length))||'index.html';
  const file=path.resolve(site,rel);
  if(!file.startsWith(site+path.sep)){res.writeHead(403).end('forbidden');return}
  const body=await fs.readFile(file);
  res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'no-store'}).end(body);
 }catch(error){res.writeHead(404).end('missing resource')}
});
test('public main Capture click opens the ONE V2 owner, Jouer is native, return preserves main menu',
 {timeout:180000},async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 try{
  browser=await chromium.launch({headless:true});
  context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,
    isMobile:true,locale:'fr-FR',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({})}});
  const page=await context.newPage();
  await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  const base='http://127.0.0.1:'+server.address().port+mount;
  const errors=[];
  const missing=[];
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()===404)missing.push(r.url())});
  // Published site: the bare address lands on the universes without a tap.
  if(process.env.GENSRPG_EXPECT_CAPTURE_ONLY==='1'){
   await page.goto(base,{waitUntil:'commit',timeout:60000});
   await page.waitForURL(/\/preview\/capture-v2-pr225\/index\.html\?entry=gensrpg-main&launch=capture$/,{timeout:60000});
   await page.locator('#gensCaptureV2Root').waitFor({state:'visible',timeout:30000});
  }
  await page.goto(base+'index.html?accueil=1',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>
    typeof window.GensCaptureMainEntryV1?.open==='function' &&
    !!document.querySelector('script[data-gensrpg-main-capture-route="v2"]'),
    null,{timeout:30000});
  await page.locator('button.gensRootModeCard.capture').waitFor({state:'visible'});
  if(process.env.GENSRPG_EXPECT_CAPTURE_ONLY==='1'){
   const cards=page.locator('#gensRootHome button.gensRootModeCard');
   assert.equal(await cards.count(),4,'hidden modules remain in the original shell');
   for(const mode of ['survival','adventure','pvp']){
    const card=page.locator('#gensRootHome button.gensRootModeCard.'+mode);
    assert.equal(await card.count(),1);
    assert.equal(await card.isVisible(),false,'published mode must be hidden: '+mode);
   }
   assert.equal(await page.locator('#gensRootHome button.gensRootModeCard.capture').isVisible(),true);
  }
  await page.locator('button.gensRootModeCard.capture').tap();
  await page.waitForURL(/\/preview\/capture-v2-pr225\/index\.html\?entry=gensrpg-main&launch=capture$/,{timeout:60000});
  const capture=page.locator('#gensCaptureV2Root');
  await capture.waitFor({state:'visible',timeout:30000});
  assert.equal(await page.locator('#gensCaptureV2Root').count(),1);
  assert.equal(await page.evaluate(()=>window.GensCaptureV2?.status().active),true);
  const back=page.locator('a.gensCaptureReturnToMain');
  await back.waitFor({state:'attached'});
  assert.equal(await back.getAttribute('href'),base+'?accueil=1');
  // Use the physically published source's universe UI, not a stale
  // hardcoded release SHA. A new source MUST select a world before Jouer.
  const hasUniversePicker=await fs.access(path.join(site,
   'preview/capture-v2-pr225/assets/gensrpg/capture-v2/universe-hub-ui-v1.mjs'))
   .then(()=>true,()=>false);
  if(hasUniversePicker){
   const legacy=capture.locator('[data-capture-universe-select="monster-invoc"]');
   await legacy.waitFor({state:'visible',timeout:35000});
   assert.equal(await capture.getAttribute('data-menu'),'universes');
   await legacy.tap();
   await capture.locator('nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]')
    .waitFor({state:'visible'});
   assert.equal(await capture.getAttribute('data-menu'),'main');
  }else{
   await capture.locator('nav.gensCaptureV2MainMenu [data-capture-v2-view="adventure"]')
    .waitFor({state:'visible'});
   assert.equal(await capture.getAttribute('data-menu'),'main');
  }
  await capture.locator('[data-capture-v2-view="adventure"]').tap();
  const adventure=page.frameLocator('#gensCaptureV2Root iframe');
  await adventure.locator('#adventure-create').waitFor({state:'attached',timeout:45000});
  await page.locator('.gensCaptureV2NativeBack').tap();
  // New menu uses the one visible exit; its canonical link stays attached
  // for routing, not as a second user action. Older certified releases still
  // expose that link directly.
  const exit=capture.locator('header [data-capture-v2-exit]');
  if(await exit.count()){
   assert.equal(await back.isVisible(),false,'redundant GenSRPG link is not visible');
   assert.equal(await exit.isVisible(),true);
   await exit.tap();
  }else await back.tap();
  await page.waitForURL(base+'?accueil=1',{timeout:30000});
  await page.locator('button.gensRootModeCard.survival').waitFor({state:'attached'});
  await page.locator('button.gensRootModeCard.capture').waitFor({state:'visible'});
  if(process.env.GENSRPG_EXPECT_CAPTURE_ONLY==='1'){
   const cards=page.locator('#gensRootHome button.gensRootModeCard');
   assert.equal(await cards.count(),4,'hidden modules remain in the original shell');
   for(const mode of ['survival','adventure','pvp']){
    const card=page.locator('#gensRootHome button.gensRootModeCard.'+mode);
    assert.equal(await card.count(),1);
    assert.equal(await card.isVisible(),false,'published mode must be hidden: '+mode);
   }
   assert.equal(await page.locator('#gensRootHome button.gensRootModeCard.capture').isVisible(),true);
  }
  assert.deepEqual(missing,[],'all main and V2 native resources must resolve from one publisher');
  assert.deepEqual(errors.filter(e=>/Duplicate Capture|GensCaptureV2/.test(e)),[],
    'no duplicate Capture runtime may become active');
 }finally{
  await context?.close().catch(()=>{});
  await browser?.close().catch(()=>{});
  await new Promise(resolve=>server.close(resolve));
 }
});
