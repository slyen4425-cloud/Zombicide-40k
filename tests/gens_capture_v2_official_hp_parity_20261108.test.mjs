import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAdventureHpProjectorV1}
 from '../assets/gensrpg/capture-v2/adventure-hp-projection-v1.mjs';
import {projectCaptureEncounterOwnedStatsV1}
 from '../_site/vendor/combat-lab/src/adapters/input/capture/capture-encounter-owned-stats-v1.js';
import {projectCaptureStatEffectsV1}
 from '../_site/vendor/combat-lab/src/core/combat/capture-stat-effects-v1.js';
import {projectCaptureEncounterMaxHpV1,applyCaptureEncounterHpMultiplierV1}
 from '../_site/vendor/combat-lab/src/ui/capture-encounter-combat-source-v1.js';

const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
test('official Combat native fighter max and GenSRPG in-game card show IDENTICAL HP at any policy',()=>{
 const bundle=read('_site/vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json');
 const statRegistry=read('_site/vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json');
 const projector=createAdventureHpProjectorV1({
  creatureTransfers:bundle.creatureTransfers,statRegistry,
  projectOwnedStats:projectCaptureEncounterOwnedStatsV1,
  projectStatEffects:projectCaptureStatEffectsV1,
  projectMaxHp:projectCaptureEncounterMaxHpV1
 });
 for(const id of ['crea_ailevent','gorice','crea_crys_2']){
  const transfer=bundle.creatureTransfers.find(v=>v.draft.id===id);
  assert.ok(transfer,'missing official authored creature '+id);
  const authored=projectCaptureStatEffectsV1({registry:statRegistry,statValues:transfer.statValues});
  assert.equal(authored.hasMaxHpProjection,true);
  for(const policy of [0.25,0.4,1]){
   for(const savedHp of [null,0,46]){
    const projected=projector({actor:{speciesId:id,hp:savedHp,
     statAllocations:{}},hpMultiplier:policy});
    const actual=applyCaptureEncounterHpMultiplierV1({
     fighters:[{maxHp:authored.maxHp}],fighterConfigs:{test:{maxHp:authored.maxHp}}
    },policy);
    assert.equal(projected.maxHp,actual.fighters[0].maxHp,
     'the in-game card must agree with the true Combat fighter for '+id);
    assert.equal(projected.labMaxHp,authored.maxHp);
    assert.equal(projected.currentHp,savedHp===null?projected.maxHp:
     Math.min(savedHp,projected.maxHp));
   }
  }
 }
});
test('stat allocation is applied by official Combat BEFORE HP percentage, with no authored transfer edit',()=>{
 const bundle=read('_site/vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json');
 const statRegistry=read('_site/vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json');
 const projector=createAdventureHpProjectorV1({creatureTransfers:bundle.creatureTransfers,
  statRegistry,projectOwnedStats:projectCaptureEncounterOwnedStatsV1,
  projectStatEffects:projectCaptureStatEffectsV1,projectMaxHp:projectCaptureEncounterMaxHpV1});
 const id='crea_ailevent',transfer=bundle.creatureTransfers.find(v=>v.draft.id===id);
 const before=JSON.stringify(transfer);
 const noBonus=projector({actor:{speciesId:id,hp:null,statAllocations:{}},hpMultiplier:.25});
 const withBonus=projector({actor:{speciesId:id,hp:null,statAllocations:{health:5}},hpMultiplier:.25});
 assert.equal(withBonus.baseMaxHp,noBonus.baseMaxHp+5);
 assert.equal(withBonus.labMaxHp,noBonus.labMaxHp);
 assert.equal(withBonus.maxHp,projectCaptureEncounterMaxHpV1(noBonus.baseMaxHp+5,.25));
 assert.equal(JSON.stringify(transfer),before);
});

import {adventurePlaySheetSnapshotV1} from '../assets/gensrpg/capture-v2/adventure-play-sheet-v1.mjs';
import {allocateAdventureStatPointsV1,createAdventureSessionV1,SHOWCASE_ADVENTURE_RULES_V1} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {writeAdventurePlayingPartyV1} from '../assets/gensrpg/capture-v2/adventure-playing-party-grant-v1.mjs';
import {readScopedAdventurePlayingPartyV1} from '../_site/vendor/exploration-lab/src/encounters/adventure-playing-party-v1.js';
import {buildExplorationNativeCombatSourceV1} from '../_site/vendor/combat-lab/examples/dom-demo/exploration-native-source-v1.js';
import {createCombatState} from '../_site/vendor/combat-lab/src/core/combat/combat-state.js';
import {computeCombatDamageV1} from '../_site/vendor/combat-lab/src/core/combat/combat-damage-v1.js';

test('spent points update the real sheet, saved wallet, native encounter fighter and damage without changing the existing HP policy',()=>{
 const bundle=read('_site/vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json');
 const registry=read('_site/vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json');
 const progressionRules=read('_site/vendor/combat-lab/data/capture/monster-capture-progression-rules.v1.json');
 const nativeSkillCatalog=read('_site/vendor/combat-lab/data/combat/skills/catalog.v1.json');
 const baseFighterRules=read('_site/vendor/combat-lab/data/combat/fighters/maraileron.combat.json');
 const speciesId='crea_crys_2',enemyId='crea_ailevent';
 const record=bundle.creatureTransfers.find(v=>v.draft.id===speciesId);
 assert.ok(record);
 const cards=[{id:speciesId,name:'Gemmor',skills:[{state:'ready'}],
  measures:Object.entries(record.statValues.values).map(([key,value])=>({key,value}))},
  {id:enemyId,name:'Ailevent',skills:[{state:'ready'}]}];
 const projector=createAdventureHpProjectorV1({creatureTransfers:bundle.creatureTransfers,
  statRegistry:registry,projectOwnedStats:projectCaptureEncounterOwnedStatsV1,
  projectStatEffects:projectCaptureStatEffectsV1,projectMaxHp:projectCaptureEncounterMaxHpV1});
 const now='2026-12-02T03:00:00Z',sessionId='stat-test-session',worldId='stat-test-world';
 const initial=createAdventureSessionV1({bestiaryCards:cards,starterId:speciesId,
  rules:SHOWCASE_ADVENTURE_RULES_V1,ids:{sessionId,instanceId:'stat-test-owned'},now});
 const original={...initial,status:'playing',world:{mapRef:worldId,position:null},
  party:{active:{...initial.party.active,level:21,xp:40000,statAllocations:{}}}};
 const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 const combatSha=read('assets/gensrpg/capture-v2/source-pins-v1.json').combat.sha;
 const publicationGrant={schema:'gensrpg.capture.v2.published-encounters.v1',version:1,
  sessionId,worldId,combatSha,allowedCreatureIds:[speciesId,enemyId]};
 const make=(points)=>{
  let session=original;
  if(points)for(const statId of ['health','defense','earth','speed'])
   session=allocateAdventureStatPointsV1({session,registry,statId,points,now});
  session=JSON.parse(JSON.stringify(session)); // same serialized save, not a second wallet
  const projected=adventurePlaySheetSnapshotV1({session,bestiaryCards:cards,
   statRegistry:registry,projectCombatVitals:projector});
  writeAdventurePlayingPartyV1({storage,session,world:{id:worldId},publicationGrant,combatSha,statRegistry:registry});
  const adventureParty=readScopedAdventurePlayingPartyV1({storage,sessionId,worldId,
   authorSha:combatSha,engineSha:combatSha,allowedCreatureIds:publicationGrant.allowedCreatureIds});
  const party={id:adventureParty.partyRef,activeCreatureId:speciesId};
  const source=buildExplorationNativeCombatSourceV1({snapshot:{schema:'capture-encounter-snapshot-v1',
   version:1,source:'terrain',player:{partyRef:party.id},opponents:[{creatureId:enemyId}]},
   party,adventureParty,showcaseCreatureTransfers:bundle.creatureTransfers,
   showcaseSkillTransfers:bundle.skillTransfers,nativeSkillCatalog,statRegistry:registry,
   progressionRules,baseFighterRules});
  const state=createCombatState({fighters:source.fighters});
  return {projected,state,adventureParty};
 };
 const zero=make(0),base=zero.state.fighters['local-1'];
 const damage=(state,attackerId,targetId,channel)=>computeCombatDamageV1({state,attackerId,targetId,channel,baseDamage:100});
 for(const points of [20,40,100]){
  const result=make(points),fighter=result.state.fighters['local-1'];
  const stats=Object.fromEntries(result.projected.creature.stats.map(s=>[s.id,s]));
  assert.equal(result.projected.creature.availablePoints,400-4*points);
  for(const id of ['health','earth','defense','speed']){
   assert.equal(result.adventureParty.active.statAllocations[id],points);
   assert.equal(fighter.statValuesById[id],(base.statValuesById[id]??0)+points);
   assert.equal(stats[id].ownedTotalValue,fighter.statValuesById[id]);
   if(id!=='health')assert.equal(stats[id].baseValue,fighter.statValuesById[id]);
  }
  assert.equal(stats.health.baseValue,fighter.maxHp);
  assert.equal(stats.health.gainedGameHp,fighter.maxHp-base.maxHp);
  assert.equal(fighter.maxHp,projectCaptureEncounterMaxHpV1((base.statValuesById.health??0)+points,.25));
  assert.equal(fighter.damagePctByChannel.earth-(base.damagePctByChannel.earth??0),points*.5);
  assert.ok(Math.abs(fighter.resistancePctByChannel.earth-(base.resistancePctByChannel.earth??0)-points*.25)<1e-8);
  assert.ok(Math.abs(fighter.chargeTimeModifierPct-base.chargeTimeModifierPct+points*.25)<1e-8);
  assert.ok(Math.abs(fighter.damageReductionPct-base.damageReductionPct-points*.2)<1e-8);
  assert.equal(damage(result.state,'local-1','opponent-1','earth').damageBonusPct-
   damage(zero.state,'local-1','opponent-1','earth').damageBonusPct,points*.5);
  assert.equal(damage(result.state,'opponent-1','local-1','earth').resistancePct-
   damage(zero.state,'opponent-1','local-1','earth').resistancePct,points*.25);
  const oldHit=damage(zero.state,'opponent-1','local-1','fire');
  const newHit=damage(result.state,'opponent-1','local-1','fire');
  assert.ok(newHit.damageReductionPct>=oldHit.damageReductionPct);
  assert.ok(newHit.damage<=oldHit.damage);
  assert.equal(JSON.stringify(result.state.fighters['opponent-1']),JSON.stringify(zero.state.fighters['opponent-1']));
 }
 assert.deepEqual(original.party.active.statAllocations,{});
});


import {captureBestiaryCardsV1} from '../_site/vendor/combat-lab/src/ui/capture-bestiary-cards-v1.js';

test('owned Adventure sheet consumes real Combat skill and resistance projections, including per-instance allocations',()=>{
 const bundle=read('_site/vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json');
 const registry=read('_site/vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json');
 const catalog=read('_site/vendor/exploration-lab/capture-assets/data/assets/catalog/global-visual-assets.v1.json');
 const native=read('_site/vendor/combat-lab/data/combat/skills/catalog.v1.json');
 const input={creatureTransfers:bundle.creatureTransfers,skillTransfers:bundle.skillTransfers,
  assetCatalog:catalog,statRegistry:registry,nativeSkills:native.entries??[]};
 const cards=captureBestiaryCardsV1(input),speciesId='crea_crys_2';
 const baseCard=cards.find(c=>c.id===speciesId);
 assert.ok(baseCard);
 const before=JSON.stringify(baseCard);
 const now='2026-12-02T03:00:00Z';
 const initial=createAdventureSessionV1({bestiaryCards:cards,starterId:speciesId,
  rules:SHOWCASE_ADVENTURE_RULES_V1,ids:{sessionId:'owned-skill-session',instanceId:'gemmor-a'},now});
 const actor={...initial.party.active,level:21,xp:40000,statAllocations:{}};
 const session={...initial,status:'playing',world:{mapRef:'owned-skill-world',position:null},
  party:{active:actor,reserve:[{...actor,instanceId:'gemmor-b'}]}};
 const projectOwnedCard=actor=>captureBestiaryCardsV1({...input,ownedActor:actor})[0];
 const snapshot=(save,selectedInstanceId)=>adventurePlaySheetSnapshotV1({session:save,bestiaryCards:cards,
  statRegistry:registry,selectedInstanceId,projectOwnedCard});
 const first=snapshot(session,'gemmor-a').creature;
 let changed=allocateAdventureStatPointsV1({session,registry,statId:'nature',points:40,instanceId:'gemmor-b',now});
 changed=allocateAdventureStatPointsV1({session:changed,registry,statId:'earth',points:40,instanceId:'gemmor-b',now});
 const persisted=JSON.parse(JSON.stringify(changed));
 const grown=snapshot(persisted,'gemmor-b').creature;
 assert.equal(grown.skills.length,5);
 assert.equal(grown.skills[0].name,first.skills[0].name);
 assert.match(first.skills[0].explanation.sentences.join(' '),/16,13 dégâts de Nature/);
 assert.match(grown.skills[0].explanation.sentences.join(' '),/19,13 dégâts de Nature/);
 const earth=grown.resistances.find(r=>r.element==='earth');
 assert.equal(earth.baseAmount,35);assert.equal(earth.statBonus,13.75);assert.equal(earth.amount,48.75);
 assert.equal(grown.resistances.find(r=>r.element==='nature').amount,13.75);
 assert.deepEqual(snapshot(persisted,'gemmor-a').creature.skills,first.skills);
 assert.deepEqual(snapshot(persisted,'gemmor-a').creature.resistances,first.resistances);
 assert.equal(JSON.stringify(baseCard),before);
 assert.deepEqual(session.party.reserve[0].statAllocations,{});
});


import {runInNewContext} from 'node:vm';
import {createCombatSession} from '../_site/vendor/combat-lab/src/core/combat/combat-session.js';
import {createRosterSession} from '../_site/vendor/combat-lab/src/core/combat/roster-session.js';
import {createCaptureCombatResult,projectAdventureCombatMembersV1} from '../_site/vendor/exploration-lab/src/encounters/capture-combat-result-contract.js';
import {commitAdventureCombatResultV1} from '../assets/gensrpg/capture-v2/adventure-combat-commit-v1.mjs';
import {projectAdventureCombatAwardV1} from '../assets/gensrpg/capture-v2/adventure-result-presentation-v1.mjs';

test('native seven Encourager revivals flow through scoped Exploration result into the saved loss at 70%',()=>{
 const bundle=read('_site/vendor/exploration-lab/combat-preview/data/capture/showcase/encounter-bundle.v1.json');
 const registry=read('_site/vendor/combat-lab/data/capture/monster-capture-stat-registry.v1.json');
 const progressionRules=read('_site/vendor/combat-lab/data/capture/monster-capture-progression-rules.v1.json');
 const nativeSkillCatalog=read('_site/vendor/combat-lab/data/combat/skills/catalog.v1.json');
 const baseFighterRules=read('_site/vendor/combat-lab/data/combat/fighters/maraileron.combat.json');
 const speciesId='crea_crys_2',enemyId='crea_ailevent';
 const cards=[{id:speciesId,name:'Gemmor',level:1,skills:[{state:'ready'}]},
  {id:enemyId,name:'Ailevent',level:1,skills:[{state:'ready'}]}];
 const now='2026-12-02T03:00:00Z',sessionId='encourage-native',worldId='encourage-world';
 const initial=createAdventureSessionV1({bestiaryCards:cards,starterId:speciesId,
  rules:{...SHOWCASE_ADVENTURE_RULES_V1,encourage:{enabled:true,reviveHpPercent:50,lossRiskPerUsePercent:10,xpStoneSharePercent:50}},
  ids:{sessionId,instanceId:'gemmor-encouraged'},now});
 const original={...initial,status:'playing',world:{mapRef:worldId,position:null},
  party:{active:{...initial.party.active,level:2,xp:1537},reserve:[]}};
 const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
 const combatSha=read('assets/gensrpg/capture-v2/source-pins-v1.json').combat.sha;
 const publicationGrant={schema:'gensrpg.capture.v2.published-encounters.v1',version:1,
  sessionId,worldId,combatSha,allowedCreatureIds:[speciesId,enemyId]};
 writeAdventurePlayingPartyV1({storage,session:original,world:{id:worldId},publicationGrant,combatSha,statRegistry:registry});
 const party=readScopedAdventurePlayingPartyV1({storage,sessionId,worldId,authorSha:combatSha,engineSha:combatSha,
  allowedCreatureIds:publicationGrant.allowedCreatureIds});
 assert.equal(party.encourage.lossRiskPerUsePercent,10);
 const snapshot={schema:'capture-encounter-snapshot-v1',version:1,encounterId:'encourage-battle',returnToken:'encourage-return',
  source:'terrain',player:{partyRef:party.partyRef},opponents:[{creatureId:enemyId,level:1}]};
 const source=buildExplorationNativeCombatSourceV1({snapshot,party:{id:party.partyRef,activeCreatureId:speciesId},
  adventureParty:party,showcaseCreatureTransfers:bundle.creatureTransfers,showcaseSkillTransfers:bundle.skillTransfers,
  nativeSkillCatalog,statRegistry:registry,progressionRules,baseFighterRules});
 const core={};runInNewContext(readFileSync(new URL('../assets/gensrpg/core/progression-v1.js',import.meta.url),'utf8'),core);
 const makeResult=(uses,{immediate=false,draw=()=>0.9999}={})=>{
  const combat=createCombatSession({fighters:source.fighters});
  const roster=createRosterSession({combatSession:combat,roster:source.roster,fighterConfigs:source.fighterConfigs,
   battleFormat:source.battleFormat,encourage:{teamId:'local-1',reviveHpPercent:party.encourage.reviveHpPercent,
    ...(immediate?{lossRiskPerUsePercent:party.encourage.lossRiskPerUsePercent}:{})},
   encourageRandom:draw});
  const memberId=roster.snapshot()['local-1'].activeMemberId;
  const knockOut=()=>combat.replaceFighter('local-1',{...combat.snapshot().fighters['local-1'],hp:0,initialHp:0});
  let loss;
  for(let i=1;i<=uses;i++){
   knockOut();
   const revived=roster.encourageKnockedOut('local-1',memberId);
   assert.equal(revived.ok,true);
   assert.equal(revived.encourageUses,i);
   if(revived.outcome==='permanent_loss'){
    assert.equal(combat.snapshot().fighters['local-1'].hp,0);
    assert.equal(roster.encourageKnockedOut('local-1',memberId).outcome,'member_permanently_lost');
    loss=revived.permanentLoss;
    assert.equal(i,uses);
    break;
   }
   assert.equal(revived.outcome,'encouraged');
  }
  knockOut();
  assert.equal(roster.replaceKnockedOut('local-1').outcome,'team_defeated');
  const members=projectAdventureCombatMembersV1({party,members:roster.snapshot()['local-1'].members,
   instanceIds:source.localInstanceIdsByMemberId});
  assert.deepEqual(members,[{instanceId:'gemmor-encouraged',speciesId,hp:0,encourageUses:uses,
   ...(immediate?{encourageRiskResolved:true}:{}),...(loss?{permanentLoss:loss}:{})}]);
  return {version:1,snapshot,result:createCaptureCombatResult({encounterId:snapshot.encounterId,
   returnToken:snapshot.returnToken,outcome:'defeat',partyState:{activeCreatureId:speciesId,activeInstanceId:'gemmor-encouraged',hp:0,members}})};
 };
 const seven=makeResult(7);
 const persist=(envelope,random)=>{
  let state=JSON.parse(JSON.stringify(original));
  const store={load:()=>state,save:next=>{state=JSON.parse(JSON.stringify(next));}};
  const result=commitAdventureCombatResultV1({store,envelope,bestiaryCards:cards,progressionCore:core.GensProgressionV1,now,random});
  assert.equal(result.persisted,true);
  return result;
 };
 const lost=persist(seven,()=>0.6999);
 assert.equal(lost.session.status,'finished');
 assert.equal(lost.session.party.active,null);
 assert.equal(lost.award.permanentLosses[0].riskPercent,70);
 assert.equal(lost.session.inventory.xpStones[0].xp,768);
 assert.match(projectAdventureCombatAwardV1({session:lost.session,award:lost.award,bestiaryCards:cards}).lossMessages[0],/Gemmor est mort définitivement.*70 %/);
 const survived=persist(seven,()=>0.70);
 assert.equal(survived.session.party.active.instanceId,'gemmor-encouraged');
 assert.equal(survived.award.permanentLosses,undefined);
 const ten=persist(makeResult(10),()=>assert.fail('100% must not roll'));
 assert.equal(ten.session.party.active,null);
 assert.equal(ten.award.permanentLosses[0].riskPercent,100);
 // Real new engine → scoped bridge → persisted save. All randomness happens in
 // native RosterSession; no Adventure mortality draw is permitted.
 const never=()=>assert.fail('native loss must not reroll in Adventure');
 let count=0;
 const lostNow=makeResult(2,{immediate:true,draw:()=>++count===1?0.10:0.19});
 assert.equal(count,2);
 const immediateLoss=persist(lostNow,never);
 assert.equal(immediateLoss.session.status,'finished');
 assert.equal(immediateLoss.award.permanentLosses[0].riskPercent,20);
 assert.equal(immediateLoss.award.permanentLosses[0].timing,'encourage');
 assert.equal(immediateLoss.session.inventory.xpStones[0].xp,768);
 const immediateSurvivor=persist(makeResult(7,{immediate:true}),never);
 assert.equal(immediateSurvivor.award.permanentLosses,undefined);
 assert.equal(immediateSurvivor.session.party.active.instanceId,'gemmor-encouraged');
 const guaranteed=persist(makeResult(10,{immediate:true}),never);
 assert.equal(guaranteed.award.permanentLosses[0].riskPercent,100);
});
