const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
  const p=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
  if(!f.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
  fs.readFile(f,(err,data)=>{if(err){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});res.end(data)});
});
(async()=>{
  let browser;
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/';
    browser=await chromium.launch({headless:true});
    for(const device of [{viewport:{width:1366,height:768}},{viewport:{width:412,height:915},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
      const ctx=await browser.newContext({...device,locale:'fr-FR'});
      const page=await ctx.newPage();
      page.setDefaultTimeout(20000);
      // Online sync is not part of this local package smoke; no real backend writes.
      await ctx.route('https://**',route=>route.abort());
      await ctx.addInitScript(()=>{window.supabase={createClient:()=>({})}});
      page.on('pageerror',err=>console.error('pageerror',err.message));
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('#gensFamilyHome').waitFor({state:'visible'});
      assert.equal(await page.title(),'ZombifanMaker');
      assert.match(await page.locator('#gensFamilyTitle').innerText(),/ZombifanMaker/);
      for(const mode of ['capture','adventure','pvp'])assert.equal(await page.locator('button.gensRootModeCard.'+mode).isVisible(),false);
      const manifest=await page.evaluate(async()=>await (await fetch(document.querySelector('link[rel=manifest]').href)).json());
      assert.equal(manifest.name,'ZombifanMaker');
      const logo=page.locator('#gensFamilyHome img.zombifanmakerLogo');
      assert.equal(await logo.count(),1);
      await logo.waitFor({state:'visible'});
      await page.waitForFunction(()=>{const img=document.querySelector('#gensFamilyHome img.zombifanmakerLogo');return img.complete && img.naturalWidth>=512});
      assert.equal(await logo.getAttribute('src'),'Icon/Embl%C3%A8me%20post-apocalyptique%20ZombiMaker.png');
      assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'Icon/zombimaker-192.png');
      assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'Icon/zombimaker-192.png');
      assert.deepEqual(manifest.icons.map(i=>i.src),['./Icon/zombimaker-192.png','./Icon/zombimaker-512.png','./Icon/zombimaker-maskable-512.png']);
      for(const icon of manifest.icons){
        const dims=await page.evaluate(async src=>{
          const img=new Image();img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight];
        },icon.src);
        const size=Number(icon.sizes.split('x')[0]);
        assert.deepEqual(dims,[size,size]);
      }
      console.log('Logo auteur et 3 icônes PWA chargés',device.viewport);
      const base=page.locator('#gensFamilyGames button[onclick*="game_profile_zombicide_base"]');
      await base.click();
      await page.locator('#gensGameHome').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>activeGameProfileId()),'game_profile_zombicide_base');
      await page.locator('#gensGameHomeActions .newGameBtn').click();
      await page.locator('#pregameSetup').waitFor({state:'visible'});
      await page.locator('#pregameHeroStep .sessionSetupBtn[onclick="openSessionHeroSetup()"]').click();
      await page.locator('#sessionHeroSetup').waitFor({state:'visible'});
      const first=page.locator('#participantList input[type="checkbox"]').first();
      await first.waitFor({state:'visible'});
      if(!(await first.isChecked()))await first.check();
      await page.locator('#sessionHeroSetup .startGameBtn[onclick="closeSessionHeroSetup()"]').click();
      await page.locator('#pregameSetup button.startGameBtn[onclick="startConfiguredGame()"]').click();
      await page.waitForFunction(()=>localStorage.getItem('z40k_session_active_v1')==='1');
      await page.locator('#menu').waitFor({state:'visible'});
      console.log('Survie active',device.viewport);
      await ctx.close();
    }
  }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
