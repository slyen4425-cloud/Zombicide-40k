const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');

test('shared panel handles an invitation and requires a selected defense after a verified win',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.route('https://arena.test/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
   if(url.pathname.endsWith('.png'))return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aA1sAAAAASUVORK5CYII=','base64')});
   return route.fulfill({contentType:'text/javascript',path:path.join(process.env.CAPTURE_V2_SITE,url.pathname)});
  });
  await page.goto('https://arena.test/');
  await page.evaluate(async()=>{
   const {renderSharedArenas}=await import('/assets/gensrpg/capture-v2/adventure-arena-panel-v1.mjs');
   const member={instanceId:'one',speciesId:'bird'};
   const invitation={challengeId:'first',buildingId:'Tour',defender:'me',phase:'invited',invitationUntil:'2026-12-05T10:01:00Z'};
   const victory={challengeId:'second',buildingId:'Jardin',challenger:'me',phase:'won',eligibleTeam:[member]};
   const data={titles:[],eligibleIds:['one'],inbox:[invitation,victory],serverTime:'2026-12-05T10:00:00Z'};
   window.actions=[];
   await renderSharedArenas({root:document.querySelector('main'),isCurrent:()=>true,
    room:{roomId:'room',userId:'me'},session:{party:{active:member,reserve:[]}},
    bestiaryCards:[{id:'bird',name:'Oiseau'}],
    transport:{
     arenaRewards:async()=>[],arenaOverview:async()=>data,
     arenaReply:async(id,accept)=>{window.actions.push([id,accept]);invitation.phase='ai';},
     arenaClaim:async(id,ids)=>{window.actions.push([id,ids]);data.inbox=[invitation];}
    }
   });
  });
  await page.getByRole('button',{name:'Confier la défense à l’IA'}).click();
  await page.getByText('Défense automatique').waitFor();
  const claim=page.getByRole('button',{name:'Enregistrer la défense et prendre le titre'});
  await claim.click();
  await page.getByText('Choisis entre une et six créatures.').waitFor();
  await page.getByRole('checkbox',{name:'Oiseau'}).check();
  await claim.click();
  await claim.waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>window.actions),[['first',false],['second',['one']]]);
 }finally{await browser.close();}
});

test('from inside the arena the guest selects a registered fighter and sends a skill to the referee',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.route('https://arena.test/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
   if(url.pathname.endsWith('.png'))return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aA1sAAAAASUVORK5CYII=','base64')});
   return route.fulfill({contentType:'text/javascript',path:path.join(process.env.CAPTURE_V2_SITE,url.pathname)});
  });
  await page.goto('https://arena.test/');
  await page.evaluate(async()=>{
   const {renderSharedArenas}=await import('/assets/gensrpg/capture-v2/adventure-arena-panel-v1.mjs');
   const {createArenaVisualsV1}=await import('/assets/gensrpg/capture-v2/adventure-arena-visuals-v1.mjs');
   const combatSha='a'.repeat(40);
   const asset=(id,file,assetType='sprite')=>({id,assetType,mediaType:'image',resource:{file,frameCount:1}});
   const bird={id:'bird',name:'Oiseau',portrait:{file:'capture/bird-front.png'},icon:{file:'capture/bird-icon.png'},
    skills:[{slot:'standard-1',state:'ready',name:'Flamme vive',icon:{file:'capture/flamme.png'}}]};
   const wolf={id:'wolf',name:'Loup',portrait:{file:'capture/wolf-front.png'},icon:{file:'capture/wolf-icon.png'}};
   const arenaVisuals=createArenaVisualsV1({combatSha,bestiaryCards:[bird,wolf],
    creatureTransfers:[{draft:{id:'bird',presentation:{visual:{back:{assetId:'bird-back'}}}},loadout:{slots:[{id:'standard-1',skillId:'flamme'}]}}],
    assetCatalog:{assets:[asset('bird-back','capture/bird-back.png')]}});
   const me={instanceId:'verified',speciesId:'bird'};
   const local={instanceId:'offline',speciesId:'bird'};
   const data={currentAreaId:'hall',refereeReady:true,titles:[],eligibleIds:['verified'],inbox:[],serverTime:new Date().toISOString()};
   window.recorded=[];
   await renderSharedArenas({root:document.querySelector('main'),room:{roomId:'room',userId:'guest'},
    session:{party:{active:me,reserve:[local]}},bestiaryCards:[bird,wolf],arenaVisuals,
    world:{areas:[{id:'town',objects:[{id:'tour',overrides:{championArena:{interiorId:'hall'}}}]}]},
    isCurrent:()=>true,transport:{
     arenaRewards:async()=>[],arenaOverview:async()=>data,
     arenaOpen:async(room,area,building,request,members)=>{
      window.recorded.push([room,area,building,members]);
      data.inbox=[{challengeId:'fight',challenger:'guest',phase:'ai',areaId:area,buildingId:building}];
     },
     arenaMatch:async()=>({phase:'ai',state:{combatSha,time:1000,distance:'medium',spatial:{mode:'reference-v1',width:1280,height:576,actors:{one:{x:350,y:350,width:300,height:300},two:{x:920,y:190,width:250,height:250}},zones:[{zoneId:'zone',bounds:{left:100,top:100,width:300,height:200}}],mines:[{id:'mine',bounds:{left:900,top:300,width:54.6,height:24.7}}]},mines:[{id:'mine',targetActorId:'two',dueAtMs:3000}],zones:[{id:'zone',skillId:'ronces',expiresAtMs:6000}],entities:[{id:'barrier-test',kind:'barrier',protectedActorId:'two',label:'Mur de glace',hp:50,maxHp:80}],sides:{challenger:'one',defender:'two'},fighters:{one:{hp:9,maxHp:12,energy:5,maxEnergy:20},two:{hp:7,maxHp:10,energy:2,maxEnergy:20}},roster:{one:{activeMemberId:'verified',voluntarySwitchCooldownRemainingMs:0,members:[{id:'verified',creatureId:'bird',displayName:'Oiseau',hp:9,maxHp:12},{id:'bench',displayName:'Renard',hp:10,maxHp:10}]},two:{activeMemberId:'enemy',members:[{id:'enemy',creatureId:'wolf',displayName:'Loup',hp:7,maxHp:10},{id:'rival:bench',displayName:'Cerf',hp:10,maxHp:10}]}}},skills:['flamme','capture-game-dodge:bird','capture-game-defense:bird','arena:self:soin','arena:switch:bench','arena:reserve:liane:enemy:rival%3Abench','arena:reserve:rel%C3%A8ve:own:bench','arena:move:closer','arena:move:farther']}),
     arenaCommand:async(id,request,skill)=>window.recorded.push([id,skill])
    }});
  });
  assert.equal(await page.getByRole('checkbox').count(),1);
  await page.getByRole('button',{name:'Lancer le défi'}).click();
  await page.getByRole('button',{name:'Entrer dans le combat'}).click();
  const own=page.locator('[data-arena-side="own"]'),rival=page.locator('[data-arena-side="rival"]');
  await own.getByRole('img',{name:'Oiseau — dos'}).waitFor();
  assert.match(await own.locator('img').getAttribute('src'),/capture\/bird-back\.png$/);
  assert.match(await rival.locator('img').getAttribute('src'),/capture\/wolf-front\.png$/);
  assert.equal(await own.getByRole('progressbar',{name:'Ton équipe — Énergie'}).getAttribute('value'),'5');
  const flame=page.getByRole('button',{name:'Flamme vive'});
  assert.match(await flame.locator('img').getAttribute('src'),/capture\/flamme\.png$/);
  await flame.click();
  await page.getByText('Action envoyée.').waitFor();
  await page.getByRole('button',{name:'Esquive',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===3);
  await page.getByRole('button',{name:'Défense',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===4);
  await page.getByRole('button',{name:'soin · Sur moi',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===5);
  await page.getByText('Réserve : Renard', {exact:false}).waitFor();
  await page.getByRole('button',{name:'Invoquer Renard',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===6);
  await page.getByRole('button',{name:'liane · Cerf (réserve adverse)',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===7);
  await page.getByRole('button',{name:'relève · Renard (réserve alliée)',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===8);
  await page.getByText('Distance : moyenne',{exact:false}).waitFor();
  await page.getByText('Défense · Mur de glace · 50 / 80 PV',{exact:true}).waitFor();
  await page.getByText('Mine · Défense · 2 s | Zone · ronces · 5 s',{exact:true}).waitFor();
  const diagnostic=page.getByRole('img',{name:'Scène géométrique de référence'});
  await diagnostic.waitFor();
  assert.equal(await diagnostic.locator('[data-reference-kind="actor"]').count(),2);
  assert.equal(await diagnostic.locator('[data-reference-kind="zone"]').getAttribute('rx'),'150');
  assert.equal(await diagnostic.locator('[data-reference-kind="mine"]').count(),1);
  await page.getByRole('button',{name:'Se rapprocher',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===9);
  await page.getByRole('button',{name:'S’éloigner',exact:true}).click();
  await page.waitForFunction(()=>window.recorded.length===10);
  assert.deepEqual(await page.evaluate(()=>window.recorded),[['room','town','tour',['verified']],['fight','flamme'],['fight','capture-game-dodge:bird'],['fight','capture-game-defense:bird'],['fight','arena:self:soin'],['fight','arena:switch:bench'],['fight','arena:reserve:liane:enemy:rival%3Abench'],['fight','arena:reserve:rel%C3%A8ve:own:bench'],['fight','arena:move:closer'],['fight','arena:move:farther']]);
 }finally{await browser.close();}
});

test('arena HUD follows the actual active member and authenticated side, with safe revision fallback',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.route('https://arena.test/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
   if(url.pathname.endsWith('.png'))return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aA1sAAAAASUVORK5CYII=','base64')});
   return route.fulfill({contentType:'text/javascript',path:path.join(process.env.CAPTURE_V2_SITE,url.pathname)});
  });
  await page.goto('https://arena.test/');
  await page.evaluate(async()=>{
   const {createArenaVisualsV1,createArenaMatchHudV1}=await import('/assets/gensrpg/capture-v2/adventure-arena-visuals-v1.mjs');
   const combatSha='a'.repeat(40);
   const ids=['bird','fox','wolf'];
   const visuals=createArenaVisualsV1({combatSha,
    bestiaryCards:ids.map(id=>({id,name:id,portrait:{file:'capture/'+id+'-front.png'}})),
    creatureTransfers:ids.map(id=>({draft:{id,presentation:{visual:{back:{assetId:id+'-back'}}}}})),
    assetCatalog:{assets:ids.map(id=>({id:id+'-back',assetType:'sprite',mediaType:'image',resource:{file:'capture/'+id+'-back.png'}}))}});
   const hud=createArenaMatchHudV1({root:document.querySelector('main'),visuals});
   const member=(id,creatureId)=>({id,creatureId,displayName:creatureId});
   const state={combatSha,sides:{challenger:'left',defender:'right'},
    roster:{left:{activeMemberId:'b',members:[member('b','bird'),member('f','fox')]},
     right:{activeMemberId:'w',members:[member('w','wolf')]}},
    fighters:{left:{hp:30,maxHp:40,energy:5,maxEnergy:20},right:{hp:60,maxHp:80,energy:12,maxEnergy:20}}};
   window.renderArenaCase=mode=>{
    if(mode==='switch')state.roster.left.activeMemberId='f';
    if(mode==='mismatch')state.combatSha='b'.repeat(40);
    hud.render(state,'right');
   };
   window.renderArenaCase('initial');
  });
  const own=page.locator('[data-arena-side="own"]'),rival=page.locator('[data-arena-side="rival"]');
  await own.getByRole('img',{name:'wolf — dos'}).waitFor();
  await rival.getByRole('img',{name:'bird — face'}).waitFor();
  await page.evaluate(()=>window.renderArenaCase('switch'));
  await rival.getByRole('img',{name:'fox — face'}).waitFor();
  await page.evaluate(()=>window.renderArenaCase('mismatch'));
  assert.equal(await page.locator('main img').count(),0);
  assert.equal(await own.getByRole('progressbar',{name:'Ton équipe — PV'}).getAttribute('value'),'60');
 }finally{await browser.close();}
});


test('server terminal arena phase stays visible after refresh, from both participant perspectives',async()=>{
 const browser=await chromium.launch();
 try{
  for(const [role,phase,expected] of [
   ['challenger','won','Victoire ! Félicitations. Enregistre ta défense pour devenir champion de cette arène.'],
   ['challenger','lost','Défaite : le champion a remporté le combat. Tu peux tenter un nouveau défi.'],
   ['defender','won','Défaite : le challenger a remporté le combat. Le titre change uniquement après validation de sa défense.'],
   ['defender','lost','Victoire ! Tu as défendu ton titre de champion.'],
   ['challenger','expired','Défi expiré. Aucun titre attribué à la suite de ce combat.']
  ]){
   const page=await browser.newPage();
   await page.route('https://arena.test/**',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
    return route.fulfill({contentType:'text/javascript',path:path.join(process.env.CAPTURE_V2_SITE,url.pathname)});
   });
   await page.goto('https://arena.test/');
   await page.evaluate(async({role,phase})=>{
    const {renderSharedArenas}=await import('/assets/gensrpg/capture-v2/adventure-arena-panel-v1.mjs');
    const member={instanceId:'one',speciesId:'bird'};
    const request={challengeId:'fight',challenger:'guest',defender:'host',phase:'live',buildingId:'Tour',eligibleTeam:[member]};
    const data={titles:[],eligibleIds:['one'],inbox:[request],serverTime:new Date().toISOString()};
    window.finishArena=false;window.claims=0;
    await renderSharedArenas({root:document.querySelector('main'),isCurrent:()=>true,
     room:{roomId:'room',userId:role==='challenger'?'guest':'host'},session:{party:{active:member,reserve:[]}},
     bestiaryCards:[{id:'bird',name:'Oiseau'}],
     transport:{arenaRewards:async()=>[],arenaOverview:async()=>data,
      arenaMatch:async()=>{
       if(!window.finishArena)return {phase:'live',state:null,skills:[]};
       request.phase=phase;data.inbox=phase==='won'?[request]:[];
       return {phase,state:null,skills:[]};
      },
      arenaClaim:async()=>{window.claims++;data.inbox=[];}
     }});
   },{role,phase});
   await page.getByRole('button',{name:'Entrer dans le combat'}).click();
   await page.getByText('En attente de l’arbitre…').waitFor();
   await page.evaluate(()=>window.finishArena=true);
   const result=page.locator('[data-arena-result]');
   await result.waitFor({state:'visible'});
   assert.equal(await result.textContent(),expected);
   await page.getByRole('button',{name:'Actualiser'}).click();
   assert.equal(await result.textContent(),expected);
   assert.equal(await page.evaluate(()=>window.claims),0);
   if(role==='challenger'&&phase==='won'){
    await page.getByRole('checkbox',{name:'Oiseau'}).check();
    await page.getByRole('button',{name:'Enregistrer la défense et prendre le titre'}).click();
    await page.getByText('Félicitations ! Tu es le nouveau champion de cette arène.',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.claims),1);
   }
   await page.close();
  }
 }finally{await browser.close();}
});


test('champion identity uses an exact native official model and the same portrait for other players',async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.route('https://arena.test/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main></main>'});
   if(url.pathname.endsWith('.png'))return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aA1sAAAAASUVORK5CYII=','base64')});
   return route.fulfill({contentType:'text/javascript',path:path.join(process.env.CAPTURE_V2_SITE,url.pathname)});
  });
  await page.goto('https://arena.test/');
  const checks=await page.evaluate(async()=>{
   const {officialChampionHeroIdV1,championOfficialVisualV1}=await import('/assets/gensrpg/capture-v2/adventure-hero-portrait-v1.mjs');
   const {renderSharedArenas}=await import('/assets/gensrpg/capture-v2/adventure-arena-panel-v1.mjs');
   const rootUrl='https://arena.test/vendor/exploration-lab/';
   const prefix='assets/exploration/actors/official/';
   const dirs=['N','NE','E','SE','S','SW','W','NW'];
   const hero={id:'hero.official.02_heros_vert',name:'Heros vert',thumbnail:prefix+'portrait.png',
    directions:Object.fromEntries(dirs.map(dir=>[dir,Array.from({length:6},(_,i)=>prefix+dir+'/'+i+'.png')]))};
   const catalog={heroes:[hero]},blob=new Blob([new Uint8Array([7,9,11])],{type:'image/png'});
   const directions=Object.fromEntries(dirs.map(dir=>[dir,Array.from({length:6},(_,i)=>dir+'.'+i)]));
   const record={name:hero.name,mapVisual:{assetId:'base',animation:{mode:'directions',directions}},
    assets:[{id:'base',blob},...Object.values(directions).flat().map(id=>({id,blob}))]};
   const fetchAsset=async()=>new Response(blob);
   const id=await officialChampionHeroIdV1({record,catalog,rootUrl,fetchAsset});
   const altered={...record,assets:record.assets.map(asset=>asset.id==='NW.5'?{...asset,blob:new Blob([1])}:asset)};
   const alteredId=await officialChampionHeroIdV1({record:altered,catalog,rootUrl,fetchAsset});
   const unknown=championOfficialVisualV1({officialHeroId:'hero.official.99_fake',catalog,rootUrl});
   const external=championOfficialVisualV1({officialHeroId:id,catalog:{heroes:[{...hero,thumbnail:'https://foreign.test/skin.png'}]},rootUrl});
   const member={instanceId:'one',speciesId:'bird'};
   const request={challengeId:'fight',challenger:'guest',phase:'won',buildingId:'Tour',eligibleTeam:[member]};
   const data={titles:[],eligibleIds:['one'],inbox:[request],serverTime:new Date().toISOString()};
   const root=document.querySelector('main');
   const options={root,isCurrent:()=>true,session:{party:{active:member,reserve:[]}},
    bestiaryCards:[{id:'bird',name:'Oiseau'}],
    resolveChampionVisual:officialHeroId=>championOfficialVisualV1({officialHeroId,catalog,rootUrl}),
    transport:{arenaRewards:async()=>[],arenaOverview:async()=>data,
     arenaClaim:async(challenge,ids,identity)=>{window.claimIdentity=identity;data.inbox=[];
      data.titles=[{buildingId:'Tour',champion:identity.heroName,officialHeroId:identity.officialHeroId,owned:false}];}}};
   window.renderGuest=()=>renderSharedArenas({...options,room:{roomId:'room',userId:'other'}});
   await renderSharedArenas({...options,room:{roomId:'room',userId:'guest'},
    championIdentity:async()=>({heroName:'Alyra',officialHeroId:id})});
   return {id,alteredId,unknown,external};
  });
  assert.deepEqual(checks,{id:'hero.official.02_heros_vert',alteredId:null,unknown:null,external:null});
  await page.getByRole('checkbox',{name:'Oiseau'}).check();
  await page.getByRole('button',{name:'Enregistrer la défense et prendre le titre'}).click();
  await page.getByText('Félicitations ! Tu es le nouveau champion de cette arène.').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.claimIdentity),{heroName:'Alyra',officialHeroId:'hero.official.02_heros_vert'});
  await page.evaluate(()=>window.renderGuest());
  const portrait=page.getByRole('img',{name:'Portrait de Alyra'});
  await portrait.waitFor();
  assert.match(await portrait.getAttribute('src'),/vendor\/exploration-lab\/assets\/exploration\/actors\/official\/portrait\.png$/);
 }finally{await browser.close();}
});
