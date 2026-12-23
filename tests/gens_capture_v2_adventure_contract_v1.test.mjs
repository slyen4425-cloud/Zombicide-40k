import {DEFAULT_ADVENTURE_FRAGMENTS_V1} from '../assets/gensrpg/capture-v2/adventure-fragments-v1.mjs';
import './gens_capture_v2_hero_combatant_20261219.test.mjs'; // Héros jouable d'univers perso : équipe de 7.
import './gens_capture_v2_universe_vocabulary_20261220.test.mjs'; // Vocabulaire et composition d'univers.
import './gens_capture_v2_adventure_quest_bridge_v1.test.mjs';
import './gens_capture_v2_item_library_authority_20261122.test.mjs';
import './gens_capture_v2_item_authoring_unification_20261110.test.mjs'; // One editor/one AdventureRules owner, species-specific drops.
import './gens_capture_v2_merchant_npc_bridge_20261110.test.mjs';
import './gens_capture_v2_economy_merchants_20261110.test.mjs'; // Optional merchant rules join the existing Adventure contract CI gate.
import './gens_capture_v2_fragments_ui_20261110.test.mjs'; // UI is exercised under the existing native Capture source gate.
import './gens_capture_v2_fragments_contract_20261110.test.mjs'; // Fragment contract regression joins the existing source CI gate.
import './gens_capture_v2_encourage_rules.test.mjs';
import './gens_capture_v2_carried_energy_20261223.test.mjs'; // Énergie conservée entre les combats.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {
 ADVENTURE_RULES_SCHEMA_V1, ADVENTURE_SAVE_SCHEMA_V1, DEFAULT_ADVENTURE_RULES_V1,
 normalizeAdventureRulesV1, withoutUnrecruitableFragmentsV1, calculateAdventureXpV1, publishedAdventureSpeciesV1,
 createAdventureSessionV1, applyAdventureCombatResultV1, createAdventureStoreV1,useAdventureXpStoneV1
} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';

import {adventurePlaySheetSnapshotV1} from '../assets/gensrpg/capture-v2/adventure-play-sheet-v1.mjs';
const createCore=(path,key)=>{const context={};vm.runInNewContext(
 fs.readFileSync(new URL(path,import.meta.url),'utf8'),context);
 return context[key];};
const progression=createCore('../assets/gensrpg/core/progression-v1.js','GensProgressionV1');
const storageCore=createCore('../assets/gensrpg/core/storage-v1.js','GensStorageV1');
const image={assetId:'pack:official',file:'capture/creatures/published.webp'};
const published=Object.freeze([
 Object.freeze({id:'crea_nat_1',name:'Grainou',level:1,portrait:image,icon:image,
  skills:[{slot:'slot-1',state:'ready',name:'Feuille'}]}),
 Object.freeze({id:'crea_dracendre',name:'Dracendre',level:2,portrait:image,icon:image,
  skills:[{slot:'slot-1',state:'ready',name:'Braise'}]}),
 Object.freeze({id:'crea_mossback',name:'Moussados',level:1,portrait:image,icon:image,
  skills:[{slot:'slot-1',state:'unpublished'}]})
]);

const ids=()=>({sessionId:'session-test-1',instanceId:'owned-instance-test-1'});
const time=()=>new Date('2026-11-03T08:00:00.000Z').toISOString();
const newGame=(starter='crea_nat_1',rules=DEFAULT_ADVENTURE_RULES_V1)=>
 createAdventureSessionV1({bestiaryCards:published,starterId:starter,rules,ids:ids(),now:time()});
const combatEnvelope=({enemy='crea_dracendre',outcome='victory',encounterId='real-encounter-1'}={})=>({
 version:1,
 snapshot:{schema:'capture-encounter-snapshot-v1',version:1,encounterId,
  returnToken:'return-correlated-1',opponents:[{creatureId:enemy}]},
 result:{schema:'capture-combat-result-v1',version:1,encounterId,
  returnToken:'return-correlated-1',outcome,
  partyState:{activeCreatureId:'crea_nat_1',hp:85},rewards:[]}
});

test('editable Adventure rules are versioned and validated, without a second combat/stats engine',()=>{
 const r=normalizeAdventureRulesV1(DEFAULT_ADVENTURE_RULES_V1);
 assert.equal(r.schema,ADVENTURE_RULES_SCHEMA_V1);
 assert.equal(r.xp.baseVictoryXp,1000);
 assert.equal(r.xp.higherEnemyBonusPercent,30);
 assert.equal(r.xp.higherAllyPenaltyPercent,30);
 assert.equal(r.xp.distribution,'active');
 assert.equal(r.progression.xpCurveMode,'linear');
 assert.equal(r.progression.xpPerLevel,1000);
 assert.equal(r.loot.currencyPerVictory,0);
 assert.deepEqual(r.loot.drops,[]);
 assert.throws(()=>normalizeAdventureRulesV1({...r,unknown:1}),/unknown|inconnue/i);
 assert.throws(()=>normalizeAdventureRulesV1({...r,xp:{...r.xp,baseVictoryXp:-1}}),/baseVictoryXp/);
 assert.throws(()=>normalizeAdventureRulesV1({...r,progression:{...r.progression,xpPerLevel:0}}),/xpPerLevel/);
});
test('XP follows 1000 equal-level, +30% per higher enemy, -30% per stronger ally, no hidden fixed value',()=>{
 const rule=normalizeAdventureRulesV1(DEFAULT_ADVENTURE_RULES_V1);
 assert.equal(calculateAdventureXpV1({rules:rule,allyLevel:1,enemyLevel:1}).xp,1000);
 assert.equal(calculateAdventureXpV1({rules:rule,allyLevel:1,enemyLevel:2}).xp,1300);
 assert.equal(calculateAdventureXpV1({rules:rule,allyLevel:2,enemyLevel:1}).xp,700);
 assert.equal(calculateAdventureXpV1({rules:rule,allyLevel:3,enemyLevel:1}).xp,490);
 const custom=normalizeAdventureRulesV1({...rule,xp:{...rule.xp,baseVictoryXp:200,globalMultiplier:1.5}});
 assert.equal(calculateAdventureXpV1({rules:custom,allyLevel:1,enemyLevel:1}).xp,300);
});
test('published Bestiary is the only species authority, not all authored or unfinished drafts',()=>{
 assert.deepEqual(publishedAdventureSpeciesV1(published).map(c=>c.id),
  ['crea_nat_1','crea_dracendre','crea_mossback']);
 assert.throws(()=>newGame('draft-not-published'),/bestiaire|publi/i);
 const saved=newGame();
 assert.equal(saved.schema,ADVENTURE_SAVE_SCHEMA_V1);
 assert.equal(saved.party.active.speciesId,'crea_nat_1');
 assert.equal(saved.party.active.instanceId,'owned-instance-test-1');
 assert.equal(saved.party.active.level,1);
 assert.equal(saved.party.active.xp,0);
 assert.equal(saved.world.position,null);
 assert.throws(()=>newGame('crea_mossback'),/compétence|jouable/i);
});
test('only official CombatResult + correlated Exploration snapshot awards XP once and Core owns XP→level',()=>{
 const state=newGame();
 const envelope=combatEnvelope();
 const first=applyAdventureCombatResultV1({
  session:state,envelope,bestiaryCards:published,progressionCore:progression,random:()=>0.5,
  now:'2026-11-03T08:05:00.000Z'
 });
 assert.equal(first.session.party.active.xp,1300);
 assert.equal(first.session.party.active.level,2);
 assert.equal(first.award.xp,1300);
 assert.equal(first.award.levelBefore,1);
 assert.equal(first.award.levelAfter,2);
 assert.equal(first.session.party.active.hp,85);
 assert.deepEqual(first.session.inventory,{currency:0,items:{}});
 const repeat=applyAdventureCombatResultV1({
  session:first.session,envelope,bestiaryCards:published,progressionCore:progression,random:()=>0.5
 });
 assert.equal(repeat.applied,false);
 assert.equal(repeat.session.party.active.xp,1300);
 assert.throws(()=>applyAdventureCombatResultV1({
  session:state,envelope:combatEnvelope({enemy:'unpublished'}),bestiaryCards:published,
  progressionCore:progression,random:()=>0.5
 }),/bestiaire|publi/i);
});
test('defeat/flee give no XP or loot and incorrect correlation is rejected',()=>{
 const state=newGame();
 for(const outcome of ['defeat','fled']){
  const x=applyAdventureCombatResultV1({session:state,envelope:combatEnvelope({outcome}),
   bestiaryCards:published,progressionCore:progression,random:()=>0.5});
  assert.equal(x.award.xp,0);assert.equal(x.session.party.active.level,1);
 }
 const wrong=combatEnvelope();
 wrong.result.returnToken='different';
 assert.throws(()=>applyAdventureCombatResultV1({session:state,envelope:wrong,
   bestiaryCards:published,progressionCore:progression,random:()=>0.5}),/returnToken|corrél/i);
});
test('configurable species-specific loot uses declared items, deterministic injected roll, no duplicate award',()=>{
 const rule=normalizeAdventureRulesV1({...DEFAULT_ADVENTURE_RULES_V1,
  loot:{currencyPerVictory:4,items:[{id:'plume',name:'Plume',saleValue:7}],
   drops:[{speciesId:'crea_dracendre',itemId:'plume',chancePercent:50,minQuantity:1,maxQuantity:2}]}
 });
 const state=newGame('crea_nat_1',rule);
 let draw=0;
 const x=applyAdventureCombatResultV1({session:state,envelope:combatEnvelope(),
  bestiaryCards:published,progressionCore:progression,
  random:()=>++draw===1?0.1:0.95});
 assert.equal(x.session.inventory.currency,4);
 assert.equal(x.session.inventory.items.plume,2);
 assert.equal(x.award.drops[0].itemId,'plume');
 assert.throws(()=>normalizeAdventureRulesV1({...rule,loot:{...rule.loot,
  drops:[{speciesId:'crea_dracendre',itemId:'unregistered',chancePercent:20,minQuantity:1,maxQuantity:1}]} }),/itemId|inconnu/i);
});
test('the existing injected Core Storage persists the saved adventure and refuses overwrite/corruption',()=>{
 const data=new Map(),adapter={
  getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
 };
 const store=createAdventureStoreV1({storage:adapter,coreStorage:storageCore});
 assert.equal(store.load(),null);
 const state=newGame();
 store.create(state);
 assert.deepEqual(store.load(),state);
 assert.throws(()=>store.create(state),/existe|existing|remplacer/i);
 data.set(store.key,'{broken');
 assert.throws(()=>store.load(),/invalide|corrompue|invalid/i);
});

import {applyAdventureObjectInteractionV1} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {commitAdventureObjectInteractionV1,resolveAdventureObjectInteractionV1} from '../assets/gensrpg/capture-v2/adventure-object-interaction-v1.mjs';
test('placed object rewards and consumption are one durable Adventure transaction',()=>{
 let saved={...newGame(),status:'playing',world:{...newGame().world,mapRef:'world-test'}},writes=0;
 const store={load:()=>saved,save:next=>{writes++;saved=next;}};
 const placement={id:'sculpt-object-1',transform:{x:40,y:40},overrides:{interaction:{enabled:true,action:'reward',label:'Fouiller',message:'Trouvé !',radius:64,once:true,currency:25,items:[]}}};
 const world={id:'world-test',areas:[{id:'zone-a',objects:[placement]},{id:'zone-b',objects:[placement]}]};
 const navigation={worldId:world.id,sessionId:saved.sessionId,currentAreaId:'zone-a',x:50,y:40};
 const args={store,world,navigation,areaId:'zone-a',objectId:placement.id,sessionId:saved.sessionId,sampleLevel:()=>2,now:time()};
 const first=commitAdventureObjectInteractionV1(args);
 assert.equal(first.applied,true);assert.equal(saved.inventory.currency,25);assert.equal(writes,1);
 assert.deepEqual(saved.objectInteractions,[{areaId:'zone-a',objectId:placement.id}]);
 assert.equal(commitAdventureObjectInteractionV1(args).applied,false);assert.equal(writes,1);
 assert.throws(()=>commitAdventureObjectInteractionV1({...args,areaId:'zone-b'}),/Zone/);
 assert.throws(()=>commitAdventureObjectInteractionV1({...args,navigation:{...navigation,x:200}}),/éloigné/);
 assert.throws(()=>commitAdventureObjectInteractionV1({...args,sampleLevel:(a,x)=>x===40?3:2}),/niveau/);
 assert.equal(commitAdventureObjectInteractionV1({...args,areaId:'zone-b',navigation:{...navigation,currentAreaId:'zone-b'}}).applied,true);
 assert.equal(saved.inventory.currency,50);assert.equal(writes,2);
 const bad={...placement,id:'new',overrides:{interaction:{...placement.overrides.interaction,items:[{itemId:'missing-official-item',quantity:1}]}}};
 assert.throws(()=>applyAdventureObjectInteractionV1({session:saved,areaId:'zone-a',placement:bad,now:time()}),/catalogue/);
 assert.equal(saved.inventory.currency,50);
 const fresh={...placement,id:'fresh'};
 const failedWorld={...world,areas:[{id:'zone-a',objects:[fresh]}]};
 assert.throws(()=>commitAdventureObjectInteractionV1({...args,world:failedWorld,objectId:'fresh',store:{load:()=>saved,save:()=>{throw Error('disk');}}}),/disk/);
 assert.equal(saved.objectInteractions.some(x=>x.objectId==='fresh'),false);
});

test('official item reward survives Core Storage reload without duplicate currency or item',()=>{
 const rules=normalizeAdventureRulesV1({...DEFAULT_ADVENTURE_RULES_V1,
  loot:{...DEFAULT_ADVENTURE_RULES_V1.loot,items:[{id:'plume',name:'Plume',saleValue:7}],drops:[]}});
 const base=newGame('crea_nat_1',rules),state={...base,status:'playing',world:{...base.world,mapRef:'world-test'}};
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const open=()=>createAdventureStoreV1({storage,coreStorage:storageCore});
 open().create(state);
 const placement={id:'object-1',transform:{x:40,y:40},overrides:{interaction:{enabled:true,action:'reward',label:'Fouiller',message:'Trouvé',radius:70,once:true,currency:12,items:[{itemId:'plume',quantity:3}]}}};
 const world={id:'world-test',areas:[{id:'zone',objects:[placement]}]};
 const args={world,navigation:{sessionId:state.sessionId,worldId:world.id,currentAreaId:'zone',x:50,y:40},areaId:'zone',objectId:placement.id,sessionId:state.sessionId,sampleLevel:()=>1,now:time()};
 assert.equal(commitAdventureObjectInteractionV1({...args,store:open()}).committed,true);
 assert.deepEqual(open().load().inventory,{currency:12,items:{plume:3}});
 assert.equal(commitAdventureObjectInteractionV1({...args,store:open()}).applied,false);
 assert.deepEqual(open().load().inventory,{currency:12,items:{plume:3}});
});


test('repeatable rest heals active and KO reserve, persists and cannot mint loot or revive a loss',()=>{
 const base=newGame();
 const reserve={...base.party.active,instanceId:'owned-instance-rest-reserve',speciesId:'crea_dracendre',hp:0};
 let saved={...base,status:'playing',world:{...base.world,mapRef:'world-rest'},
  party:{...base.party,active:{...base.party.active,hp:3},reserve:[reserve]}};
 let writes=0;const store={load:()=>saved,save:next=>{saved=next;writes++;}};
 const placement={id:'bed-1',transform:{x:40,y:40},overrides:{interaction:{enabled:true,action:'rest',label:'Se reposer',message:'Repos',radius:64,once:false,currency:99,items:[]}}};
 const world={id:'world-rest',areas:[{id:'room',objects:[placement]}]};
 const args={store,world,navigation:{worldId:world.id,sessionId:saved.sessionId,currentAreaId:'room',x:50,y:40},areaId:'room',objectId:placement.id,sessionId:saved.sessionId,sampleLevel:()=>2,now:time()};
 const inventory=saved.inventory;
 assert.equal(commitAdventureObjectInteractionV1(args).applied,true);
 assert.equal(saved.party.active.hp,null);assert.equal(saved.party.reserve[0].hp,null);
 assert.equal(saved.party.reserve.length,1);assert.deepEqual(saved.inventory,inventory);
 assert.deepEqual(saved.objectInteractions??[],[]);assert.equal(writes,1);
 assert.equal(commitAdventureObjectInteractionV1(args).applied,true);assert.equal(writes,1);
 saved={...saved,party:{...saved.party,active:{...saved.party.active,hp:0}}};
 assert.throws(()=>commitAdventureObjectInteractionV1({...args,navigation:{...args.navigation,x:400}}),/éloigné/);
 assert.equal(saved.party.active.hp,0);
 assert.equal(commitAdventureObjectInteractionV1(args).applied,true);assert.equal(saved.party.active.hp,null);assert.equal(writes,2);
});

test('quest and creature-loss XP stones share the existing bag, store and consumption path',()=>{
 const initial=newGame();
 const stone={sourceInstanceId:'quest-stone.'+crypto.randomUUID(),sourceQuestId:'progression.'+crypto.randomUUID(),xp:500};
 const legacy={sourceInstanceId:'lost-creature',sourceSpeciesId:'crea_dracendre',xp:250};
 const session={...initial,status:'playing',world:{...initial.world,mapRef:'quest-world'},inventory:{...initial.inventory,xpStones:[stone,legacy]}};
 const snapshot=adventurePlaySheetSnapshotV1({session,bestiaryCards:published,statRegistry:{schema:'capture-stat-registry-v1',stats:[]}});
 const view=snapshot.inventory.items.find(x=>x.xpStone?.sourceInstanceId===stone.sourceInstanceId);
 assert.equal(view.name,'Pierre d’XP de quête');
 assert.equal(view.xpStone.xp,500);
 assert.ok(snapshot.inventory.items.some(x=>x.name==='Pierre d’XP de Dracendre'));
 const input={session,sourceInstanceId:stone.sourceInstanceId,instanceId:initial.party.active.instanceId,actionId:'quest-stone-use',now:time(),progressionCore:progression};
 const used=useAdventureXpStoneV1(input);
 assert.equal(used.applied,true);
 assert.equal(used.session.party.active.xp,500);
 assert.deepEqual(used.session.inventory.xpStones,[legacy]);
 assert.equal(useAdventureXpStoneV1({...input,session:used.session}).applied,false);
 assert.throws(()=>useAdventureXpStoneV1({...input,session:used.session,actionId:'new-action'}),/indisponible/);
 const mixed={...session,inventory:{...session.inventory,xpStones:[{...stone,sourceSpeciesId:'crea_nat_1'}]}};
 assert.throws(()=>useAdventureXpStoneV1({...input,session:mixed}),/fields|Pierre/);
});

test('a sheet without the recruit role drops no fragment in a new game', () => {
 const r=normalizeAdventureRulesV1({...DEFAULT_ADVENTURE_RULES_V1,
  fragmentRecruitment:DEFAULT_ADVENTURE_FRAGMENTS_V1});
 assert.equal(withoutUnrecruitableFragmentsV1(r,[]),r);
 const out=withoutUnrecruitableFragmentsV1(r,['boss']);
 assert.equal(out.fragmentRecruitment.perSpecies.boss.dropChancePercent,0);
 assert.equal(out.fragmentRecruitment.perSpecies.boss.autoRecruit,undefined);
});
