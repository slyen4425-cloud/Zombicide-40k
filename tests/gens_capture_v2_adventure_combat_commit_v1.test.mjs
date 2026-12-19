import {projectAdventureCombatAwardV1} from '../assets/gensrpg/capture-v2/adventure-result-presentation-v1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {
 createAdventureSessionV1,createAdventureStoreV1,
 DEFAULT_ADVENTURE_RULES_V1
} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {commitAdventureCombatResultV1} from '../assets/gensrpg/capture-v2/adventure-combat-commit-v1.mjs';

const fromCore=(path,name)=>{
 const context={};
 vm.runInNewContext(fs.readFileSync(new URL(path,import.meta.url),'utf8'),context);
 return context[name];
};
const coreStorage=fromCore('../assets/gensrpg/core/storage-v1.js','GensStorageV1');
const progression=fromCore('../assets/gensrpg/core/progression-v1.js','GensProgressionV1');
const cards=Object.freeze([
 {id:'real-player',name:'Héros',level:1,skills:[{state:'ready'}]},
 {id:'real-wild',name:'Sauvage',level:2,skills:[{state:'ready'}]}
]);
const timestamp='2026-11-04T08:00:00.000Z';
function fixture(){
 const map=new Map();let rejectWrite=false,writes=0;
 const storage={
  getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),
  removeItem:k=>map.delete(k)
 };
 const wrapper={
  readJson:(...args)=>coreStorage.readJson(...args),
  writeJson:(...args)=>{
   if(rejectWrite){rejectWrite=false;throw Error('storage transaction unavailable');}
   writes++;return coreStorage.writeJson(...args);
  }
 };
 const store=createAdventureStoreV1({storage,coreStorage:wrapper});
 const fresh=createAdventureSessionV1({
  bestiaryCards:cards,starterId:'real-player',rules:DEFAULT_ADVENTURE_RULES_V1,
  ids:{sessionId:'session-game-1',instanceId:'owned-player-1'},now:timestamp
 });
 store.create({...fresh,status:'playing',world:{mapRef:'real-world',position:null}});
 return {store,storage,
  failOnce:()=>{rejectWrite=true},
  get writes(){return writes}};
}
function envelope({encounterId='encounter-1',returnToken='return-1',
  partyRef='adventure-party:session-game-1',outcome='victory',
  activeCreatureId='real-player',hp=81}={}){
 return {
  version:1,
  snapshot:{
   schema:'capture-encounter-snapshot-v1',version:1,encounterId,
   source:'terrain-random',
   player:{partyRef},
   opponents:[{creatureId:'real-wild'}],
   rules:{rulesetId:'capture.standard.1v1'},
   context:{areaId:'real-area',terrainFamilyId:'forest',elementId:'nature'},
   returnToken
  },
  returnState:{areaId:'real-area',x:20,y:40,returnUrl:'https://example.test/return'},
  result:{
   schema:'capture-combat-result-v1',version:1,
   encounterId,returnToken,outcome,
   partyState:{activeCreatureId,hp},rewards:[],
   capture:null,worldEffects:[]
  }
 };
}
function commit(store,raw=envelope(),overrides={}){
 return commitAdventureCombatResultV1({
  store,envelope:raw,bestiaryCards:cards,progressionCore:progression,
  random:()=>0.42,now:'2026-11-04T08:05:00.000Z',...overrides
 });
}
test('official Combat result is committed to real Core storage BEFORE a result may be acknowledged',()=>{
 const fx=fixture(),originalWrites=fx.writes;
 const r=commit(fx.store);
 assert.equal(r.persisted,true);
 assert.equal(r.applied,true);
 assert.equal(r.award.xp,1300);
 assert.equal(fx.store.load().party.active.xp,1300);
 assert.equal(fx.store.load().party.active.hp,81);
 assert.equal(fx.writes,originalWrites+1);
 assert.equal(fx.store.load().world.mapRef,'real-world');
 assert.equal(fx.store.load().world.position,null);
});
test('victory persists the exact fractional native HP and acknowledges it only once',()=>{
 const fx=fixture(),hp=33.47000000000003,raw=envelope({hp});
 assert.equal(commit(fx.store,raw).persisted,true);
 assert.equal(fx.store.load().party.active.hp,hp);
 const writes=fx.writes;
 assert.equal(commit(fx.store,raw).applied,false);
 assert.equal(fx.writes,writes);
});
test('a trainer victory is saved with its area and actor in the native result transaction',()=>{
 const fx=fixture();
 const make=(id,outcome)=>{
  const raw=envelope({encounterId:'encounter-'+id,returnToken:'return-'+id,outcome});
  raw.snapshot.source='npc-trainer';
  raw.snapshot.context.trainerActorId='dresseur-1';
  raw.snapshot.opponents=[{creatureId:'real-wild',level:2},{creatureId:'real-wild',level:5}];
  return raw;
 };
 assert.equal(commit(fx.store,make('flee','fled')).applied,true);
 assert.equal(fx.store.load().trainerVictories,undefined);
 const victory=make('win','victory');
 assert.equal(commit(fx.store,victory).applied,true);
 assert.deepEqual(fx.store.load().trainerVictories,[{areaId:'real-area',actorId:'dresseur-1'}]);
 assert.equal(commit(fx.store,victory).applied,false);
 const writes=fx.writes;
 assert.throws(()=>commit(fx.store,make('replay','victory')),/dresseur.*battu/i);
 assert.equal(fx.writes,writes);
});
test('trainer-specific money and canonical item reward commit exactly once with victory',()=>{
 const fx=fixture(),before=fx.store.load();
 fx.store.save({...before,rules:{...before.rules,loot:{
  ...before.rules.loot,currencyPerVictory:7,
  items:[{id:'item-gem',name:'Gemme des bois',saleValue:5}]
 }}});
 const raw=envelope();
 raw.snapshot.source='npc-trainer';
 raw.snapshot.context.trainerActorId='npc-gardienne';
 raw.snapshot.context.trainerReward={currency:30,items:[{itemId:'item-gem',quantity:3}]};
 raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
 const receipt=commit(fx.store,raw);
 assert.equal(receipt.applied,true);
 assert.equal(receipt.award.currency,37);
 assert.deepEqual(receipt.award.drops,[{itemId:'item-gem',quantity:3}]);
 assert.equal(fx.store.load().inventory.currency,37);
 assert.equal(fx.store.load().inventory.items['item-gem'],3);
 assert.deepEqual(fx.store.load().trainerVictories,[{areaId:'real-area',actorId:'npc-gardienne'}]);
 const writes=fx.writes;
 assert.equal(commit(fx.store,raw).applied,false);
 assert.equal(fx.writes,writes,'no second reward or storage write');
 assert.equal(fx.store.load().inventory.items['item-gem'],3);
});
test('trainer loss or escape never grants configured rewards and old NPCs remain valid',()=>{
 for(const outcome of ['defeat','fled']){
  const fx=fixture(),raw=envelope({outcome});
  raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='guard';
  raw.snapshot.context.trainerReward={currency:200,items:[{itemId:'item-gem',quantity:3}]};
  raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
  const receipt=commit(fx.store,raw);
  assert.equal(receipt.award.currency,0);
  assert.deepEqual(receipt.award.drops,[]);
  assert.deepEqual(fx.store.load().inventory.items,{});
 }
});
test('invalid reward payload rejects before save, retired catalog item is skipped with visible warning',()=>{
 const fx=fixture(),bad=envelope();
 bad.snapshot.source='npc-trainer';bad.snapshot.context.trainerActorId='guard';
 bad.snapshot.opponents=[{creatureId:'real-wild',level:2}];
 bad.snapshot.context.trainerReward={currency:-1,items:[]};
 const previous=JSON.stringify(fx.store.load()),writes=fx.writes;
 assert.throws(()=>commit(fx.store,bad),/trainerReward.currency/);
 assert.equal(fx.writes,writes);
 assert.equal(JSON.stringify(fx.store.load()),previous);
 bad.snapshot.context.trainerReward={currency:12,items:[{itemId:'retired-item',quantity:1}]};
 const result=commit(fx.store,bad);
 assert.equal(result.award.currency,12);
 assert.deepEqual(result.award.drops,[]);
 assert.match(result.award.rewardWarnings[0],/retired-item/);
 assert.equal(fx.store.load().inventory.items['retired-item'],undefined);
});
test('repeat CombatResult is acknowledged without any second XP, loot roll or storage write',()=>{
 const fx=fixture();
 commit(fx.store);
 const writes=fx.writes;
 const duplicate=commit(fx.store,envelope(),{random:()=>{throw Error('loot rerolled')}});
 assert.equal(duplicate.persisted,true);
 assert.equal(duplicate.applied,false);
 assert.equal(fx.writes,writes);
 assert.equal(fx.store.load().party.active.xp,1300);
 const another=commit(fx.store,envelope({encounterId:'encounter-2',returnToken:'return-2'}));
 assert.equal(another.applied,true);
 assert.equal(fx.store.load().party.active.xp,2300);
});
test('storage failure never acknowledges combat, and retry after failure commits once',()=>{
 const fx=fixture();
 fx.failOnce();
 assert.throws(()=>commit(fx.store),/storage transaction unavailable/);
 assert.equal(fx.store.load().party.active.xp,0);
 assert.deepEqual(fx.store.load().processedEncounterKeys,[]);
 assert.equal(fx.storage.getItem('gensrpg.capture.combat-handoff.v1'),null,
   'the adapter may not consume an Exploration/Combat envelope');
 const retry=commit(fx.store);
 assert.equal(retry.persisted,true);
 assert.equal(fx.store.load().party.active.xp,1300);
});
test('wrong session partyRef or preview Tester party cannot award XP',()=>{
 for(const partyRef of ['capture-party-player-v1','adventure-party:other-session','']){
  const fx=fixture(),before=JSON.stringify(fx.store.load());
  assert.throws(()=>commit(fx.store,envelope({partyRef})),/partyRef|party|session/i);
  assert.equal(JSON.stringify(fx.store.load()),before);
 }
});
test('defeat recovers according to the creator policy, while fleeing preserves Combat HP; neither grants XP',()=>{
 for(const outcome of ['defeat','fled']){
  const fx=fixture();
  const saved=commit(fx.store,envelope({outcome}));
  assert.equal(saved.award.xp,0);
  assert.equal(fx.store.load().party.active.xp,0);
  // Default creator policy is restore: the native Combat engine supplies
  // max HP at the next encounter (null), not a second local healing formula.
  assert.equal(fx.store.load().party.active.hp,outcome==='defeat'?null:81);
 }
});
test('creator keep-ko preserves authentic Combat 0 HP after defeat, with no XP or loot',()=>{
 const fx=fixture();
 const start=fx.store.load();
 fx.store.save({...start,rules:{...start.rules,combat:{...start.rules.combat,defeatPolicy:'keep-ko'}}});
 const saved=commit(fx.store,envelope({outcome:'defeat',hp:0}));
 assert.equal(saved.award.xp,0);
 assert.equal(fx.store.load().party.active.hp,0);
 assert.equal(fx.store.load().status,'playing');
 assert.equal(fx.store.load().party.active.xp,0);
});
test('missing or untrusted combat result must fail before touching storage or guessing a win',()=>{
 for(const bad of [
  {...envelope(),result:null},
  {...envelope(),result:{...envelope().result,outcome:'teleport'}},
  {...envelope(),result:{...envelope().result,returnToken:'other-token'}},
  {...envelope(),result:{...envelope().result,partyState:{activeCreatureId:'other',hp:40}}}
 ]){
  const fx=fixture();const before=JSON.stringify(fx.store.load());
  assert.throws(()=>commit(fx.store,bad));
  assert.equal(JSON.stringify(fx.store.load()),before);
 }
});


test('reject a different owned instance even when its species matches',()=>{
 const fx=fixture();
 const raw=envelope();
 raw.result.partyState.activeInstanceId='different-owned-instance';
 assert.throws(()=>commit(fx.store,raw),/instance/i);
 assert.equal(fx.store.load().party.active.xp,0);
 assert.deepEqual(fx.store.load().processedEncounterKeys,[]);
});

// Placed wild actors are ordinary wild encounters for the ONE Adventure
// result transaction, not trainer victories or a second reward ledger.
test('placed wild result awards canonical species loot once and never records a trainer victory',()=>{
 const fx=fixture(),before=fx.store.load();
 fx.store.save({...before,rules:{...before.rules,loot:{...before.rules.loot,
  currencyPerVictory:7,items:[{id:'wild-item',name:'Objet sauvage',saleValue:5}],
  drops:[{speciesId:'real-wild',itemId:'wild-item',chancePercent:100,minQuantity:1,maxQuantity:1}]
 }}});
 const raw=envelope();raw.snapshot.source='npc-wild';raw.snapshot.context.wildActorId='wild-actor';
 raw.snapshot.opponents=[{creatureId:'real-wild',level:3,npcInstance:{schema:'capture-npc-opponent-instance-v1',displayName:'Sauvage personnalisé',statAllocations:{health:7}}}];
 const receipt=commit(fx.store,raw);
 assert.equal(receipt.persisted,true);assert.equal(receipt.award.xp,1690);
 assert.equal(receipt.award.currency,7);assert.equal(fx.store.load().inventory.items['wild-item'],1);
 assert.equal(fx.store.load().trainerVictories,undefined);
 assert.deepEqual(fx.store.load().wildVictories,[{areaId:'real-area',actorId:'wild-actor'}]);
 const writes=fx.writes;assert.equal(commit(fx.store,raw).applied,false);assert.equal(fx.writes,writes);
 const second=envelope({encounterId:'new-encounter',returnToken:'new-return'});
 second.snapshot.source='npc-wild';second.snapshot.context.wildActorId='wild-actor';
 second.snapshot.opponents=[{creatureId:'real-wild',level:3}];
 const saved=JSON.stringify(fx.store.load());
 assert.throws(()=>commit(fx.store,second),/déjà été vaincue/);
 assert.equal(JSON.stringify(fx.store.load()),saved,'no second loot or progress after a wild victory');
});

test('placed wild with invalid instance level never changes the Adventure save',()=>{
 for(const level of [undefined,0,1.5,-1,10000]){
  const fx=fixture(),raw=envelope();raw.snapshot.source='npc-wild';raw.snapshot.context.wildActorId='wild-actor';
  raw.snapshot.opponents=[{creatureId:'real-wild',level}];
  const before=JSON.stringify(fx.store.load()),writes=fx.writes;
  assert.throws(()=>commit(fx.store,raw),/placed wild opponent level/);
  assert.equal(JSON.stringify(fx.store.load()),before);assert.equal(fx.writes,writes);
 }
});

test('fixed trainer fragments are persisted in the same one-write CombatResult transaction',()=>{
 const fx=fixture(),before=fx.store.load();
 fx.store.save({...before,rules:{...before.rules,fragmentRecruitment:{
  enabled:true,dropChancePercent:0}}});
 const raw=envelope();
 raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='fragment-guard';
 raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
 raw.snapshot.context.trainerReward={currency:0,items:[{itemId:'fragment:real-wild',quantity:7}]};
 const writes=fx.writes,receipt=commit(fx.store,raw);
 assert.equal(receipt.applied,true);
 assert.equal(fx.store.load().inventory.items['fragment:real-wild'],7);
 assert.deepEqual(receipt.award.drops,[{itemId:'fragment:real-wild',quantity:7}]);
 assert.equal(fx.writes,writes+1);
 assert.equal(commit(fx.store,raw).applied,false);
 assert.equal(fx.writes,writes+1);
 assert.equal(fx.store.load().inventory.items['fragment:real-wild'],7);
});


test('victoire d’arène, choix de défense et délai dans la sauvegarde du monde',async()=>{
 const {confirmArenaDefense,updateArenaDefense,arenaProtectionRemaining}=await import('../assets/gensrpg/capture-v2/adventure-arena-v1.mjs');
 const fx=fixture(),raw=envelope();
 raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='lea';
 raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
 const world={id:'real-world',areas:[{id:'ville',objects:[{id:'maison',overrides:{
  championArena:{interiorId:'real-area',guardianId:'lea',protectionMinutes:12}
 }}]}],portals:[{enabled:true,sourceAreaId:'ville',targetAreaId:'real-area',trigger:{kind:'object-anchor',objectId:'maison'}}]};
 const first=commit(fx.store,raw,{world});
 assert.equal(first.session.arenaTitles[0].champion,undefined);
 assert.ok(first.session.arenaTitles[0].victoryKey);
 assert.equal(commit(fx.store,raw,{world}).applied,false);
 const pending=fx.store.load().arenaTitles[0];
 const submit=members=>confirmArenaDefense({store:fx.store,sessionId:fx.store.load().sessionId,worldId:world.id,areaId:'ville',buildingId:'maison',
  victoryKey:pending.victoryKey,instanceIds:members,now:Date.parse(timestamp)});
 assert.throws(()=>submit([]));assert.throws(()=>submit(['inconnu']));
 const member=fx.store.load().party.active.instanceId;
 const title=submit([member]);
 assert.equal(title.champion.defense[0].instanceId,member);
 assert.equal(title.champion.defense[0].speciesId,'real-player');
 assert.equal(arenaProtectionRemaining(title,Date.parse(timestamp)+12*60000-1),1);
 assert.equal(arenaProtectionRemaining(title,Date.parse(timestamp)+12*60000),0);
 assert.throws(()=>submit([member]));
 assert.deepEqual(fx.store.load().arenaTitles[0],title);
 const edit={store:fx.store,worldId:world.id,areaId:'ville',buildingId:'maison',instanceIds:[member],now:Date.parse(timestamp)+60000};
 assert.throws(()=>updateArenaDefense({...edit,sessionId:'autre-joueur'}));
 const changed=updateArenaDefense({...edit,sessionId:fx.store.load().sessionId});
 assert.equal(changed.champion.protectedUntil,title.champion.protectedUntil);
});
test('solo : le détenteur du titre devient le gardien et peut défier sa propre défense, sans récompense',async()=>{
 const {confirmArenaDefense,heldArenaChampionsV1}=await import('../assets/gensrpg/capture-v2/adventure-arena-v1.mjs');
 const fx=fixture(),win=envelope();
 win.snapshot.source='npc-trainer';win.snapshot.context.trainerActorId='lea';
 win.snapshot.opponents=[{creatureId:'real-wild',level:2}];
 const world={id:'real-world',areas:[{id:'ville',objects:[{id:'maison',overrides:{
  championArena:{interiorId:'real-area',guardianId:'lea',protectionMinutes:12}
 }}]}],portals:[{enabled:true,sourceAreaId:'ville',targetAreaId:'real-area',trigger:{kind:'object-anchor',objectId:'maison'}}]};
 commit(fx.store,win,{world});
 const member=fx.store.load().party.active.instanceId;
 assert.deepEqual(heldArenaChampionsV1(fx.store.load(),'real-world'),[],'no guardian before the defense is saved');
 confirmArenaDefense({store:fx.store,sessionId:'session-game-1',worldId:'real-world',areaId:'ville',buildingId:'maison',
  victoryKey:fx.store.load().arenaTitles[0].victoryKey,instanceIds:[member],now:Date.parse(timestamp)});
 const held=heldArenaChampionsV1(fx.store.load(),'real-world');
 assert.deepEqual(held,[{areaId:'ville',buildingId:'maison',opponents:[{creatureId:'real-player',level:fx.store.load().party.active.level}]}]);
 const rematch=(id,outcome,opponents=held[0].opponents)=>{
  const raw=envelope({encounterId:'rematch-'+id,returnToken:'return-'+id,outcome});
  raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='lea';
  raw.snapshot.context.arenaChampionChallenge=true;raw.snapshot.opponents=opponents;
  return raw;
 };
 const before=fx.store.load();
 const result=commit(fx.store,rematch('1','victory'),{world});
 assert.equal(result.applied,true,'an already beaten guardian can be challenged again by its title holder');
 const after=fx.store.load();
 assert.equal(result.award.xp,0);assert.equal(result.award.currency,0);assert.deepEqual(result.award.drops,[]);
 assert.equal(after.inventory.currency,before.inventory.currency);
 assert.equal(after.party.active.xp,before.party.active.xp);
 assert.deepEqual(after.trainerVictories,before.trainerVictories);
 assert.deepEqual(after.arenaTitles,before.arenaTitles,'the held title is unchanged');
 assert.equal(commit(fx.store,rematch('2','defeat'),{world}).applied,true);
 assert.throws(()=>commit(fx.store,rematch('3','victory',[{creatureId:'real-wild',level:2}]),{world}),/défense/);
 assert.throws(()=>commit(fx.store,rematch('4','victory'),{world:null}),/solo/);
 const other=fixture();
 assert.throws(()=>commit(other.store,rematch('5','victory'),{world}),/titre/);
});
test('un dresseur ordinaire, un lien désactivé ou une victoire hors du mode solo ne donnent aucun titre',()=>{
 for(const mode of ['unlinked','wrong-guardian','online']){
  const fx=fixture(),raw=envelope();
  raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='lea';
  raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
  const world={id:'real-world',areas:[{id:'ville',objects:[{id:'maison',overrides:{
   championArena:{interiorId:'real-area',guardianId:mode==='wrong-guardian'?'autre':'lea',protectionMinutes:12}
  }}]}],portals:[{enabled:mode!=='unlinked',sourceAreaId:'ville',targetAreaId:'real-area',trigger:{kind:'object-anchor',objectId:'maison'}}]};
  const result=commit(fx.store,raw,{world:mode==='online'?null:world});
  assert.equal(result.persisted,true);assert.equal(result.session.arenaTitles,undefined);
 }
});

test('trainer XP stones enter the existing inventory once and only after victory',()=>{
 for(const outcome of ['victory','defeat','fled']){
  const fx=fixture(),raw=envelope({outcome});
  raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='xp-guard';
  raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
  raw.snapshot.context.trainerReward={currency:0,items:[],xpStones:{quantity:3,xp:250}};
  const result=commit(fx.store,raw),stones=fx.store.load().inventory.xpStones??[];
  assert.equal(stones.length,outcome==='victory'?3:0);
  if(outcome==='victory'){
   assert.deepEqual(result.award.xpStones,{quantity:3,xp:250});
   assert.equal(new Set(stones.map(s=>s.sourceInstanceId)).size,3);
   assert.ok(stones.every(s=>s.sourceTrainerId==='xp-guard'&&s.xp===250));
   const writes=fx.writes;assert.equal(commit(fx.store,raw).applied,false);
   assert.equal(fx.writes,writes);assert.deepEqual(fx.store.load().inventory.xpStones,stones);
  }
 }
});

test('victory presentation shows persisted trainer XP stones without counting them as immediate XP',()=>{
 for(const outcome of ['victory','defeat','fled']){
  const fx=fixture(),raw=envelope({outcome});
  raw.snapshot.source='npc-trainer';raw.snapshot.context.trainerActorId='xp-display';
  raw.snapshot.opponents=[{creatureId:'real-wild',level:2}];
  raw.snapshot.context.trainerReward={currency:0,items:[],xpStones:{quantity:3,xp:250}};
  const receipt=commit(fx.store,raw);
  const persisted=fx.store.load();const view=projectAdventureCombatAwardV1({session:persisted,award:receipt.award,bestiaryCards:cards});
  const row=view.rows.find(r=>r.label==='Pierres d’XP');
  if(outcome==='victory'){
   assert.equal(row.value,'3 × 250 XP · dans le Sac');
   assert.equal(receipt.award.xp,1300);
   assert.equal(persisted.party.active.xp,1300);
  }else assert.equal(row,undefined);
 }
});
