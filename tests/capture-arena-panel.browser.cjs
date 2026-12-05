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
     arenaOverview:async()=>data,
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
