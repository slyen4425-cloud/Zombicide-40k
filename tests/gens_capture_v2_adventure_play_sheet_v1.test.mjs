import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAdventureSessionV1,SHOWCASE_ADVENTURE_RULES_V1,normalizeAdventureRulesV1,allocateAdventureStatPointsV1} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {adventurePlaySheetSnapshotV1} from '../assets/gensrpg/capture-v2/adventure-play-sheet-v1.mjs';
import {publishedCapturePortraitUrlV1} from '../assets/gensrpg/capture-v2/adventure-sheet-visual-v1.mjs';
const published=[{id:'lumilo',name:'Lumilo',skills:[{state:'ready'}],
  portrait:{assetId:'lumilo.front',file:'capture/lumilo/front.webp'},
  elements:['light'],measures:[{key:'health',label:'Santé',value:60},{key:'speed',label:'Vitesse',value:18}]
}];
const registry={schema:'capture-stat-registry-v1',stats:[
  {id:'health',label:'Santé'}, {id:'speed',label:'Vitesse'}
]};
const save=()=>{
 const basic=createAdventureSessionV1({
  bestiaryCards:published,starterId:'lumilo',rules:SHOWCASE_ADVENTURE_RULES_V1,
  ids:{sessionId:'session-play-1',instanceId:'owned-1',creatorId:'creator-1'},
  now:'2026-11-05T14:00:00Z'
 });
 return {...basic,status:'playing',world:{mapRef:'world-1',position:[1,2]},
  inventory:{currency:12,items:{'item-plume':3}},
  rules:{...basic.rules,loot:{...basic.rules.loot,
   items:[{id:'item-plume',name:'Plume',saleValue:4}],drops:[]}},
  party:{active:{...basic.party.active,level:2,xp:2000,statAllocations:{health:3}}}
 };
};
test('active character sheet is only a projection of canonical current Capture session and published registry',()=>{
 const snapshot=adventurePlaySheetSnapshotV1({session:save(),bestiaryCards:published,statRegistry:registry});
 assert.equal(snapshot.hero.level,null,'hero has no level unless creator enables it');
 assert.equal(snapshot.creature.speciesId,'lumilo');
 assert.equal(snapshot.creature.name,'Lumilo');
 assert.equal(snapshot.creature.level,2);
 assert.equal(snapshot.creature.xp,2000);
 assert.equal(snapshot.creature.availablePoints,17);
 assert.equal(snapshot.creature.portrait.file,'capture/lumilo/front.webp');
 assert.deepEqual(snapshot.creature.elements,['light']);
 assert.equal(snapshot.creature.stats[0].baseValue,60,'published Combat measure must be displayed without recalculation');
 assert.equal(snapshot.creature.stats[0].id,'health');
 assert.equal(snapshot.creature.stats[0].allocated,3);
 assert.equal(snapshot.inventory.currency,12);
 assert.equal(snapshot.inventory.items[0].name,'Plume');
 assert.equal(snapshot.inventory.items[0].quantity,3);
 assert.equal(snapshot.team.length,1);
 assert.equal(snapshot.team[0].instanceId,'owned-1');
 assert.equal(Object.hasOwn(snapshot,'reserve'),false,'never invent reserve party state');
});
test('unsupported or missing official stat registry fails closed',()=>{
 assert.throws(()=>adventurePlaySheetSnapshotV1({session:save(),bestiaryCards:published,statRegistry:null}),
  /registry|officiel|stat/i);
 assert.throws(()=>adventurePlaySheetSnapshotV1({session:{...save(),status:'configured'},bestiaryCards:published,statRegistry:registry}),
  /playing|partie|jeu/i);
});
test('the actual play view has one accessible sheet overlay, and no rival exploration engine',()=>{
 const html=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 for(const id of ['adventure-play-sheet','adventure-open-sheet','adventure-close-sheet',
  'adventure-sheet-content','adventure-play-hud'])
  assert.ok(html.includes('id="'+id+'"'),'missing live play sheet control '+id);
 assert.match(html,/<dialog[^>]*id="adventure-play-sheet"/);
 assert.match(app,/adventurePlaySheetSnapshotV1/);
 assert.match(app,/allocateAdventureStatPointsV1/);
 assert.match(app,/refreshParty/,'must reproject the canonical party after allocation');
 assert.doesNotMatch(app,/location\.reload\(/);
});

test('published portrait URL resolves only to native immutable Capture artwork, never arbitrary resource',()=>{
 const moduleUrl='https://example.org/site/assets/gensrpg/capture-v2/adventure-app-v1.mjs';
 const valid=publishedCapturePortraitUrlV1({card:published[0],moduleUrl});
 assert.equal(valid,'https://example.org/site/vendor/exploration-lab/capture-assets/assets/library/capture/lumilo/front.webp');
 for(const file of ['../../other-module/test.png','/assets/sneaky.png','https://evil.test/a.png',
  'capture/../../../private.png','capture/sprites/animation.json']){
  assert.equal(publishedCapturePortraitUrlV1({card:{portrait:{file}},moduleUrl}),null,file);
 }
 assert.equal(publishedCapturePortraitUrlV1({card:{},moduleUrl}),null);
});
test('in-game sheet has illustrated native profile, accessible fullscreen action and full-viewport frame',()=>{
 const html=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-style-v1.css',import.meta.url),'utf8');
 assert.match(html,/id="adventure-fullscreen"/,'game needs a fullscreen touch action');
 assert.match(app,/requestFullscreen\(/,'game entry must offer browser fullscreen on a real gesture');
 assert.match(app,/createUserHeroStoreV1/,'hero portrait must read the original Exploration owner, not a local duplicate');
 assert.match(html,/id="adventure-hero-choice"/,'the actual player must select from the original Explorer hero library');
 assert.match(app,/writeAdventureHeroSelectionGrantV1/,'the native Exploration engine must receive the chosen HeroDefinition');
 assert.match(app,/heroDefinitionId:\$\('adventure-hero-choice'\)\.value\|\|await heroSheetLookId\(heroCombatantId\)/,'new saves must persist the selected official hero identity');
 const view=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-play-sheet-view-v1.mjs',import.meta.url),'utf8');
 assert.match(view,/data-capture-official-portrait/,'the actual published creature portrait must render');
 assert.match(css,/#adventure-play-frame\s*\{[^}]*100dvh/s,'play iframe must fill dynamic viewport height');
 assert.match(css,/\.sheet-profile/,'character and creature should have an illustrated profile layout');
 assert.doesNotMatch(app,/location\.reload\(/);
});

test('a saved AdventureSession retains a selected canonical Exploration HeroDefinition ID',()=>{
 const heroId='hero.user.12345678-1234-1234-1234-123456789abc';
 const session=createAdventureSessionV1({
  bestiaryCards:published,starterId:'lumilo',rules:SHOWCASE_ADVENTURE_RULES_V1,
  ids:{sessionId:'session-with-hero',instanceId:'creature-with-hero',creatorId:'creator-with-hero'},
  now:'2026-11-06T14:08:00Z',heroDefinitionId:heroId
 });
 assert.equal(session.hero.definitionId,heroId);
 assert.equal(session.hero.progression,null,'choosing a portrait never enables hero XP implicitly');
});

test('native Play enters Capture-owned fullscreen from a tap and keeps Sac and title above Explorer',()=>{
 const app=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 const start=app.indexOf("$('adventure-play').addEventListener");
 const end=app.indexOf("$('adventure-world-select').addEventListener",start);
 assert.ok(start>=0&&end>start,'real launch handler must be present');
 const launch=app.slice(start,end);
 assert.match(launch,/document\.body\.dataset\.adventurePlaying='true'/);
 assert.match(launch,/void requestAdventureFullscreen\(\);/,
  'the actual start tap requests fullscreen before any async world checks');
 const shell=readFileSync(new URL('../assets/gensrpg/capture-v2/shell-entry-v1.js',import.meta.url),'utf8');
 assert.match(shell,/host\.requestFullscreen\(/,
  'the Shell root, not the game iframe, stays in the top fullscreen layer');
 assert.match(app,/shell\.requestGameFullscreen\(\)/,
  'Adventure must use the Shell-owned API to keep the native Back button');
 const html=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure.html',import.meta.url),'utf8');
 assert.match(html,/id="adventure-play-frame"[^>]+allow="autoplay" hidden/,
  'native Explorer frame may not hide the owner HUD in its own fullscreen layer');
 assert.doesNotMatch(html,/id="adventure-play-frame"[^>]*allowfullscreen/,
  'the parent owns fullscreen and all accessible Sac, equipe and title actions');
 assert.match(launch,/resetAdventureCombatHud\(\);/,
  'Capture HUD is restored on the native Exploration map');
 assert.match(app,/\$\('adventure-play-hud'\)\.hidden=!activePlayingSheet/,
  'Capture HUD is visible in exploration, not native Combat');
 assert.match(app,/adventure-fullscreen'\)\.addEventListener\('click'/,
  'browser fullscreen must remain an explicit player choice');
});

test('optional allocation ceilings belong to the same AdventureRules and reject new excess investment without deleting existing points',()=>{
 const original=save();
 const rules=normalizeAdventureRulesV1({...original.rules,progression:{...original.rules.progression,statAllocationCaps:{speed:5,health:0}}});
 assert.deepEqual(rules.progression.statAllocationCaps,{speed:5,health:0});
 assert.throws(()=>normalizeAdventureRulesV1({...rules,progression:{...rules.progression,statAllocationCaps:{speed:-1}}}),/statAllocationCaps/);
 const session={...original,rules};
 const alloc=(state,statId,points)=>allocateAdventureStatPointsV1({session:state,registry,statId,points,now:'2026-11-05T14:01:00Z'});
 const changed=alloc(session,'speed',5);
 assert.equal(changed.party.active.statAllocations.speed,5);
 assert.equal(changed.party.active.statAllocations.health,3,'old investment is preserved');
 assert.throws(()=>alloc(changed,'speed',1),/Plafond/);
 assert.throws(()=>alloc(changed,'health',1),/Plafond/);
 const sheet=adventurePlaySheetSnapshotV1({session:changed,bestiaryCards:published,statRegistry:registry});
 assert.equal(sheet.creature.stats.find(x=>x.id==='speed').allocationCap,5);
 assert.equal(sheet.creature.availablePoints,12);
 assert.equal(original.party.active.statAllocations.speed,undefined);
 assert.equal(normalizeAdventureRulesV1(original.rules).progression.statAllocationCaps,undefined);
});
test('allocation controls stay capped and the native sheet preserves scroll and keyboard focus on refresh',()=>{
 const read=p=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+p,import.meta.url),'utf8');
 assert.match(read('adventure.html'),/id="adventure-stat-caps"/);
 assert.match(read('adventure-play-sheet-view-v1.mjs'),/stat\.allocated\+count>stat\.allocationCap/);
 assert.match(read('adventure-app-v1.mjs'),/host\.scrollTop=scroll;dialog\.scrollTop=dialogScroll/);
 assert.match(read('adventure-app-v1.mjs'),/focus\(\{preventScroll:true\}\)/);
});


test('native idle replaces the old profile portrait, but invalid media and fixed-only cards retain their original fallback',()=>{
 const moduleUrl='https://example.org/site/assets/gensrpg/capture-v2/adventure-app-v1.mjs';
 const card={portrait:{file:'capture/creatures/veldra/model.webp'}};
 const fixed=publishedCapturePortraitUrlV1({card,moduleUrl});
 for(const ext of ['gif','webp']){
  const file='capture/creatures/veldra/idle.'+ext;
  const idle=publishedCapturePortraitUrlV1({card:{...card,idlePortrait:{file}},moduleUrl});
  assert.ok(idle.endsWith('/'+file));assert.notEqual(idle,fixed);
 }
 for(const file of ['https://evil.test/idle.gif','capture/../../bad.gif','capture/old.png'])
  assert.equal(publishedCapturePortraitUrlV1({card:{...card,idlePortrait:{file}},moduleUrl}),fixed);
 assert.equal(publishedCapturePortraitUrlV1({card:{portrait:{file:'capture/creatures/veldra/icon.webp'}},moduleUrl}).endsWith('/icon.webp'),true);
});
