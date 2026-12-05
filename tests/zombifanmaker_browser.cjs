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
      await page.goto(url,{waitUntil:'load'});
      await page.locator('#gensFamilyHome').waitFor({state:'visible'});
      const globalTheme=async(label,screen)=>{
        await screen.waitFor({state:'visible'});
        const data=await page.evaluate(()=>{
          const html=document.documentElement;
          const root=getComputedStyle(html,'::before');
          return {marked:html.classList.contains('zmTheme'),image:root.backgroundImage,position:root.position,pointerEvents:root.pointerEvents,body:getComputedStyle(document.body).backgroundImage};
        });
        assert.equal(data.marked,true,label);
        assert.match(data.image,/zombimaker-background/,label);
        assert.equal(data.position,'fixed',label);
        assert.equal(data.pointerEvents,'none',label);
        assert.equal(data.body,'none',label);
        console.log('Thème global',label,device.viewport);
      };
      const screenshot=async label=>page.screenshot({path:path.join(root,'..','zombimaker-home-theme-'+label+'-'+device.viewport.width+'.png'),fullPage:true});
      await globalTheme('hub',page.locator('#gensFamilyHome'));
      assert.equal(await page.title(),'ZombifanMaker');
      assert.match(await page.locator('#gensFamilyTitle').innerText(),/ZombifanMaker/);
      for(const mode of ['capture','adventure','pvp'])assert.equal(await page.locator('button.gensRootModeCard.'+mode).isVisible(),false);
      const manifest=await page.evaluate(async()=>await (await fetch(document.querySelector('link[rel=manifest]').href)).json());
      assert.equal(manifest.name,'ZombifanMaker');
      assert.equal(manifest.orientation,'portrait');
      assert.equal(await page.locator('#gensFamilyHeading').innerText(),'Univers');
      assert.equal(await page.locator('.zmNewUniverse h3').innerText(),'Nouvel univers');
      await page.locator('#gmp167831_gensFamilyHome button').waitFor({state:'visible'});
      assert.equal(await page.locator('#gensFamilyGames .zmPlay').first().innerText(),'▶ Jouer');
      for(const src of ['Icon/zombimaker-background.webp','Icon/zombimaker-40k.webp']){
        await page.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();if(im.naturalWidth===0)throw Error(src)},src);
      }
      await globalTheme('univers',page.locator('#gensFamilyHome'));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
      // Visual layout gate: image, text and play button must occupy ordered,
      // non-overlapping columns inside the actual rendered reference card.
      await page.locator('#gensFamilyGames .zmUniverseCard').first().waitFor({state:'visible'});
      const bounds=await page.locator('#gensFamilyGames .zmUniverseCard').first().evaluate(card=>{
        const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
        const img=card.querySelector('.zmUniverseBadge');
        return {card:rect(card),badge:rect(img),info:rect(card.querySelector('.zmUniverseInfo')),play:rect(card.querySelector('.zmPlay')),imageLoaded:img.complete&&img.naturalWidth>0};
      });
      assert.equal(bounds.imageLoaded,true);
      assert.ok(bounds.badge.width>=40&&bounds.badge.height>=30,JSON.stringify(bounds));
      for(const key of ['badge','info','play']){
        const b=bounds[key],c=bounds.card;
        assert.ok(b.left>=c.left&&b.right<=c.right&&b.top>=c.top&&b.bottom<=c.bottom,JSON.stringify(bounds));
      }
      assert.ok(bounds.badge.right<=bounds.info.left&&bounds.info.right<=bounds.play.left,JSON.stringify(bounds));
      await page.screenshot({path:require('node:path').join(root,'..','zombimaker-home-'+device.viewport.width+'.png'),fullPage:true});
      const logo=page.locator('#gensFamilyHome img.zombifanmakerLogo');
      assert.equal(await logo.count(),1);
      await logo.waitFor({state:'visible'});
      await page.waitForFunction(()=>{const img=document.querySelector('#gensFamilyHome img.zombifanmakerLogo');return img.complete && img.naturalWidth>=512});
      assert.equal(await logo.getAttribute('src'),'Icon/zombimaker-official.png');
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
      // Selected universe: same artwork as the hub, four original actions,
      // readable full-width buttons, disabled resume for a fresh local session.
      const gameHome=page.locator('#gensGameHome');
      assert.equal(await page.locator('#gensGameHomeTitle').innerText(),'40K');
      await globalTheme('accueil 40K',gameHome);
      assert.equal(await page.locator('#resumeBtn').isDisabled(),true);
      assert.equal(await page.locator('#noSaveHint').isVisible(),true);
      const inspectGameHome=async()=>{
        const metrics=await gameHome.evaluate(el=>{
          const panel=el.querySelector(':scope > .panel').getBoundingClientRect();
          const buttons=Array.from(el.querySelectorAll('#gensGameHomeActions > button')).map(b=>{
            const r=b.getBoundingClientRect(),s=getComputedStyle(b);
            return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,scrollWidth:b.scrollWidth,clientWidth:b.clientWidth,background:s.backgroundImage,border:s.borderTopColor};
          });
          return {width:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,panelLeft:panel.left,panelRight:panel.right,buttons};
        });
        assert.equal(metrics.buttons.length,4);
        assert.ok(metrics.scrollWidth<=metrics.width,JSON.stringify(metrics));
        assert.equal(new Set(metrics.buttons.map(b=>b.background)).size,4);
        for(let i=0;i<metrics.buttons.length;i++){
          const b=metrics.buttons[i];
          assert.ok(b.height>=44&&b.width>=44&&b.left>=metrics.panelLeft&&b.right<=metrics.panelRight&&b.scrollWidth<=b.clientWidth+1,JSON.stringify(metrics));
          if(i>0)assert.ok(metrics.buttons[i-1].bottom<=b.top,JSON.stringify(metrics));
        }
      };
      await inspectGameHome();
      await page.screenshot({path:require('node:path').join(root,'..','zombimaker-home-40k-'+device.viewport.width+'.png'),fullPage:true});
      if(device.isMobile){
        await page.setViewportSize({width:320,height:740});
        await inspectGameHome();
        await page.setViewportSize(device.viewport);
      }
      // Exercise genuine click targets without performing real online writes.
      await gameHome.locator('.homeGear').click();
      await page.locator('#z40kSettingsModal.open').waitFor({state:'visible'});
      await globalTheme('options',page.locator('#z40kSettingsModal.open'));
      await screenshot('options');
      await page.locator('#z40kSettingsModal .z40kDialogClose').click();
      await page.locator('#z40kSettingsModal').waitFor({state:'hidden'});
      await gameHome.locator('.onlineBtn').click();
      await page.locator('#z40kSyncBar.open').waitFor({state:'visible'});
      await globalTheme('multijoueur',page.locator('#z40kSyncBar.open'));
      await page.locator('#z40kSyncBar .z40kDialogClose').click();
      await page.locator('#z40kSyncBar').waitFor({state:'hidden'});
      await gameHome.locator('.homeEditorsBtn').click();
      await page.locator('#editorHub').waitFor({state:'visible'});
      await globalTheme('bibliothèque',page.locator('#editorHub'));
      await screenshot('bibliotheque');
      await page.locator('#editorHub button[onclick="openHeroManagerFromHub()"]').click();
      await globalTheme('gestion héros',page.locator('#heroManager'));
      await screenshot('heros');
      await page.locator('#heroManager button[onclick="closeHeroManager()"]').click();
      await page.locator('#editorHub').waitFor({state:'visible'});
      await page.locator('#editorHub button[onclick="openObjectManagerFromHub()"]').click();
      await globalTheme('gestion objets',page.locator('#objectManager'));
      await page.locator('#objectManager button[onclick="closeObjectManager()"]').click();
      await page.locator('#editorHub').waitFor({state:'visible'});
      await page.locator('#survivalModEditorHubBtn').click();
      await globalTheme('éditeur univers',page.locator('#survivalModEditorModal'));
      await screenshot('editeur-univers');
      await page.locator('#survivalModEditorModal button[onclick="closeSurvivalModEditor()"]').click();
      await page.locator('#editorHub').waitFor({state:'visible'});
      assert.equal(await gameHome.isVisible(),false);
      await page.locator('#editorHub button[onclick="closeEditorHub()"]').click();
      await gameHome.waitFor({state:'visible'});
      await gameHome.locator('.homeTop > .back').click();
      await page.locator('#gensFamilyHome').waitFor({state:'visible'});
      await base.click();
      await gameHome.waitFor({state:'visible'});
      await page.locator('#gensGameHomeActions .newGameBtn').click();
      await page.locator('#pregameSetup').waitFor({state:'visible'});
      await globalTheme('préparation',page.locator('#pregameSetup'));
      await screenshot('preparation');
      await page.locator('#pregameHeroStep .sessionSetupBtn[onclick="openSessionHeroSetup()"]').click();
      await page.locator('#sessionHeroSetup').waitFor({state:'visible'});
      await globalTheme('participants',page.locator('#sessionHeroSetup'));
      const first=page.locator('#participantList input[type="checkbox"]').first();
      await first.waitFor({state:'visible'});
      if(!(await first.isChecked()))await first.check();
      await page.locator('#sessionHeroSetup .startGameBtn[onclick="closeSessionHeroSetup()"]').click();
      await page.locator('#pregameSetup button.startGameBtn[onclick="startConfiguredGame()"]').click();
      await page.waitForFunction(()=>localStorage.getItem('z40k_session_active_v1')==='1');
      await page.locator('#menu').waitFor({state:'visible'});
      await globalTheme('partie',page.locator('#menu'));
      await screenshot('partie');
      await page.locator('#menu > .rulesBtn').click();
      await globalTheme('livret',page.locator('#rulesModal'));
      await screenshot('regles');
      await page.locator('#rulesModal button[onclick="closeRules()"]').click();
      await page.locator('#rulesModal').waitFor({state:'hidden'});
      console.log('Survie active',device.viewport);
      await ctx.close();
      const createContext=await browser.newContext({...device,locale:'fr-FR'});
      await createContext.route('https://**',route=>route.abort());
      await createContext.addInitScript(()=>{window.supabase={createClient:()=>({})}});
      const createPage=await createContext.newPage();
      await createPage.goto(url,{waitUntil:'load'});
      await createPage.locator('#gensFamilyHome .zmCreateCard').click();
      await createPage.locator('#survivalModEditorModal').waitFor({state:'visible'});
      assert.equal(await createPage.evaluate(()=>survivalProfiles().some(p=>!p.builtIn&&p.name==='Nouvel univers')),true);
      await createContext.close();
    }
  }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
