import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {loadNativeMatchFactory} from '../server/capture-arena/native-match.mjs';
const root=process.env.COMBAT_ROOT;
const create=await loadNativeMatchFactory(root);
const catalog=JSON.parse(await readFile(resolve(root,'data/combat/skills/catalog.v1.json'),'utf8'));
const {pathToFileURL}=await import('node:url');
const {normalizeSkillDefinition}=await import(pathToFileURL(resolve(root,'src/contracts/skill-definition.js')).href);
const {normalizeBattleFormatDefinition}=await import(pathToFileURL(resolve(root,'src/contracts/battle-format-definition.js')).href);
const fireball=normalizeSkillDefinition(catalog.entries.find(x=>x.id==='fireball').definition);
function source(){
 const fighter=id=>({id,maxHp:1,initialHp:1,maxEnergy:20,initialEnergy:20,
  energyChargeAmount:1,energyChargeIntervalMs:2000,movementEnergyPerStep:1,chargeTimeModifierPct:0});
 const member=id=>({id,creatureId:id,displayName:id,fighterConfigId:id});
 const team=(slotId,ids)=>({slotId,activeMemberId:ids[0],members:ids.map(member)});
 const actors=['player','opponent'];
 const teams={'player-team':['player'],'enemy-team':['opponent']};
 return {
  battleFormat:normalizeBattleFormatDefinition({id:'arena',localActorId:'player',teams,actors:actors.map((id,index)=>({
   ...member(id),actorId:id,teamId:index?'enemy-team':'player-team',controllerId:index?'ai':'human'}))}),
  fighters:actors.map(fighter),fighterConfigs:Object.fromEntries([...actors,'reserve'].map(id=>[id,fighter(id)])),
  roster:{teams:{player:team('player',['player']),opponent:team('opponent',['opponent','reserve'])}},
  skillIdsByActor:{player:['fireball'],opponent:['fireball']},skills:{fireball}
 };
}
function match(phase){return create({source:source(),challenger:'Léa',defender:'Noé',phase});}
function advance(game){for(let tick=0;tick<200;tick++)game.step();}
test('a live challenger must defeat the entire registered roster',()=>{
 const game=match('live');
 assert.throws(()=>game.useSkill('spectator','fireball'),/interdit/);
 assert.throws(()=>game.useSkill('Léa','unknown'),/indisponible/);
 assert.equal(game.useSkill('Léa','fireball'),true);
 advance(game);
 assert.equal(game.snapshot().verdict,null);
 assert.equal(game.snapshot().roster.opponent.activeMemberId,'reserve');
 assert.equal(game.useSkill('Léa','fireball'),true);
 advance(game);
 assert.equal(game.snapshot().verdict,'won');
 assert.throws(()=>game.useSkill('Noé','fireball'),/terminé/);
});
test('the registered defender can control its skills when the invitation is accepted',()=>{
 const game=match('live');
 assert.equal(game.useSkill('Noé','fireball'),true);
 advance(game);
 assert.equal(game.snapshot().verdict,'lost');
});
test('the native AI controls the defense following a refusal',()=>{
 const game=match('ai');
 assert.throws(()=>game.useSkill('Noé','fireball'),/interdit/);
 advance(game);
 assert.equal(game.snapshot().verdict,'lost');
});

test('arena defender can evade a native projectile with its authored charge and recharge',()=>{
 const data=source();
 const reaction={type:'dodge',maxCharges:1,rechargeMs:20000,activeWindowMs:10000};
 data.fighterConfigs.opponent={...data.fighterConfigs.opponent,defensiveReaction:reaction};
 data.fighters=data.fighters.map(fighter=>fighter.id==='opponent'?{...fighter,defensiveReaction:reaction}:fighter);
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 const action='capture-game-dodge:opponent';
 try{
  assert.ok(game.actions('Noé').includes(action));
  assert.ok(!game.actions('Léa').includes(action));
  assert.throws(()=>game.useSkill('spectator',action),/interdit/);
  assert.equal(game.useSkill('Léa','fireball'),true);
  assert.equal(game.useSkill('Noé',action),true);
  assert.equal(game.useSkill('Noé',action),false);
  assert.ok(!game.actions('Noé').includes(action));
  advance(game);
  assert.equal(game.snapshot().combat.fighters.opponent.hp,1);
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'opponent');
  assert.equal(game.snapshot().verdict,null);
  assert.ok(!game.actions('Noé').includes(action));
  advance(game);
  assert.ok(game.actions('Noé').includes(action));
  assert.equal(game.useSkill('Noé',action),true);
 }finally{game.dispose();}
});
test('legacy reaction options are native and a creature can explicitly disable them',()=>{
 const data=source();
 data.gameOptions={dodge:{enabled:true,maxCharges:2,rechargeMs:9000,activeWindowMs:500}};
 data.fighterConfigs.player={...data.fighterConfigs.player,defensiveReaction:{type:'none'}};
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(!game.actions('Léa').includes('capture-game-dodge'));
  assert.ok(game.actions('Noé').includes('capture-game-dodge'));
  assert.equal(game.useSkill('Noé','capture-game-dodge'),true);
  assert.ok(!game.actions('Noé').includes('capture-game-dodge'));
  for(let n=0;n<11;n++)game.step();
  assert.ok(game.actions('Noé').includes('capture-game-dodge'));
 }finally{game.dispose();}
 const ai=create({source:data,challenger:'Léa',defender:'Noé',phase:'ai'});
 try{
  assert.deepEqual(ai.actions('Noé'),[]);
  assert.throws(()=>ai.useSkill('Noé','capture-game-dodge'),/interdit/);
 }finally{ai.dispose();}
});

function healingSource(){
 const data=source();
 const makeHeal=(id,targetRelations)=>normalizeSkillDefinition({
  id,name:id,category:'defensive',form:'self',element:null,approachMode:'none',
  energyCost:0,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,
  maxUsesPerCombat:null,allowedDistances:['short','medium','long'],targetRelations,
  effect:{damage:0,heal:10,interruptsPreparation:false,stunMs:0,tags:[]}
 });
 const heal=makeHeal('heal-self',['self']), flexible=makeHeal('heal-choice',['self','enemy']);
 data.skills={...data.skills,[heal.id]:heal,[flexible.id]:flexible};
 data.skillIdsByActor={player:['fireball',heal.id,flexible.id],opponent:['fireball',heal.id,flexible.id]};
 data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:25}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
 return data;
}
test('both participants can use their personal heal without healing the opponent',()=>{
 for(const [player,actor,other] of [['Léa','player','opponent'],['Noé','opponent','player']]){
  const game=create({source:healingSource(),challenger:'Léa',defender:'Noé',phase:'live'});
  try{
   assert.ok(game.actions(player).includes('heal-self'));
   assert.equal(game.useSkill(player,'heal-self'),true);
   for(let n=0;n<10;n++)game.step();
   assert.equal(game.snapshot().combat.fighters[actor].hp,35);
   assert.equal(game.snapshot().combat.fighters[other].hp,25);
  }finally{game.dispose();}
 }
});
test('a dual-target skill permits an explicit self target but rejects forged targets',()=>{
 const game=create({source:healingSource(),challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(game.actions('Léa').includes('heal-choice'));
  assert.ok(game.actions('Léa').includes('arena:self:heal-choice'));
  assert.ok(!game.actions('Léa').includes('arena:self:fireball'));
  assert.throws(()=>game.useSkill('Léa','arena:self:fireball'),/indisponible/);
  assert.throws(()=>game.useSkill('Léa','arena:self:unknown'),/indisponible/);
  assert.throws(()=>game.useSkill('spectator','arena:self:heal-choice'),/interdit/);
  assert.equal(game.useSkill('Léa','arena:self:heal-choice'),true);
  for(let n=0;n<10;n++)game.step();
  assert.equal(game.snapshot().combat.fighters.player.hp,35);
  assert.equal(game.snapshot().combat.fighters.opponent.hp,25);
  assert.equal(game.useSkill('Léa','heal-choice'),true);
  for(let n=0;n<10;n++)game.step();
  assert.equal(game.snapshot().combat.fighters.opponent.hp,35);
 }finally{game.dispose();}
});

test('native voluntary switch waits for the authored preparation and preserves cooldown and roster ownership',()=>{
 const data=source();
 data.gameOptions={recallCooldownMs:45000,dodge:{enabled:false,maxCharges:1,rechargeMs:1000,activeWindowMs:250}};
 data.recallPreparationMs=2000;
 data.roster.teams.player.members.push({id:'local-reserve',creatureId:'reserve',displayName:'Réserve locale',fighterConfigId:'reserve'});
 data.skillIdsByRosterMember={player:{player:['fireball'],'local-reserve':['fireball']},opponent:{opponent:['fireball'],reserve:['fireball']}};
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(game.actions('Léa').includes('arena:switch:local-reserve'));
  assert.ok(game.actions('Noé').includes('arena:switch:reserve'));
  assert.ok(!game.actions('Léa').includes('arena:switch:reserve'));
  assert.throws(()=>game.useSkill('Léa','arena:switch:reserve'),/indisponible/);
  assert.throws(()=>game.useSkill('spectator','arena:switch:local-reserve'),/interdit/);
  assert.equal(game.useSkill('Léa','arena:switch:local-reserve'),true);
  assert.equal(game.useSkill('Noé','arena:switch:reserve'),true);
  assert.equal(game.snapshot().roster.player.activeMemberId,'player');
  for(let n=0;n<39;n++)game.step();
  assert.equal(game.snapshot().roster.player.activeMemberId,'player');
  for(let n=0;n<3;n++)game.step();
  assert.equal(game.snapshot().roster.player.activeMemberId,'local-reserve');
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'reserve');
  assert.ok(game.snapshot().roster.player.voluntarySwitchCooldownRemainingMs>44000);
  assert.ok(!game.actions('Léa').includes('arena:switch:player'));
  assert.ok(game.actions('Léa').includes('fireball'));
  for(let n=0;n<900;n++)game.step();
  assert.ok(game.actions('Léa').includes('arena:switch:player'));
 }finally{game.dispose();}
});

test('native hit interruption cancels a preparing voluntary switch without starting its cooldown',()=>{
 const data=source();
 data.recallPreparationMs=3000;
 data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
 const interrupt=normalizeSkillDefinition({
  id:'interrupt-switch',name:'Interruption',category:'offensive',form:'projectile',element:null,
  approachMode:'none',energyCost:0,preparationMs:0,travelMs:100,recoveryMs:0,cooldownMs:0,
  maxUsesPerCombat:null,allowedDistances:['short','medium','long'],targetRelations:['enemy'],
  effect:{damage:1,heal:0,interruptsPreparation:true,stunMs:0,tags:[]}
 });
 data.skills={...data.skills,[interrupt.id]:interrupt};
 data.skillIdsByActor={...data.skillIdsByActor,player:[interrupt.id]};
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.equal(game.useSkill('Noé','arena:switch:reserve'),true);
  assert.equal(game.useSkill('Léa',interrupt.id),true);
  for(let n=0;n<80;n++)game.step();
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'opponent');
  assert.equal(game.snapshot().roster.opponent.voluntarySwitchCooldownRemainingMs,0);
  assert.ok(game.actions('Noé').includes('arena:switch:reserve'));
 }finally{game.dispose();}
});

function reserveSource({dodge=false,change=false}={}){
 const data=source();
 data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100,energyChargeAmount:0}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f])),
  reserve:{...data.fighterConfigs.reserve,maxHp:100,initialHp:100,energyChargeAmount:0},
  ally:{...data.fighterConfigs.reserve,id:'ally',maxHp:100,initialHp:0,energyChargeAmount:0}};
 data.roster.teams.player.members.push({id:'ally',creatureId:'ally',displayName:'Allié',fighterConfigId:'ally'});
 const base={form:'beam',approachMode:'none',energyCost:6,preparationMs:2200,travelMs:800,recoveryMs:0,cooldownMs:0,
  maxUsesPerCombat:1,allowedDistances:['short','medium','long'],targetLocations:['reserve'],
  effect:{damage:0,heal:0,interruptsPreparation:false,stunMs:0,tags:[]}};
 const vine=normalizeSkillDefinition({...base,id:'vine-test',name:'Liane',category:'offensive',element:'nature',
  targetRelations:['enemy'],effects:[{kind:'force_reserve_switch',targetScope:'target'},
   {kind:'apply_marker',targetScope:'target',marker:{id:'ronce-test',name:'Ronce',polarity:'detrimental',permanent:true,maxStacks:5},charges:2}]});
 const relay=normalizeSkillDefinition({...base,id:'relay-test',name:'Relève',category:'heal',form:'self',element:'light',
  preparationMs:1200,travelMs:0,energyCost:8,targetRelations:['ally'],effects:[{kind:'ally_reserve_relay',targetScope:'target',
  healAmount:100,outgoingDamagePct:20,durationMs:30000}]});
 data.skills={...data.skills,[vine.id]:vine,[relay.id]:relay};
 data.skillIdsByActor={player:[vine.id,relay.id,'fireball'],opponent:['fireball']};
 data.skillIdsByRosterMember={player:{player:data.skillIdsByActor.player,ally:['fireball']},opponent:{opponent:['fireball'],reserve:['fireball']}};
 if(dodge)data.gameOptions={dodge:{enabled:true,maxCharges:1,rechargeMs:20000,activeWindowMs:10000}};
 if(change)data.recallPreparationMs=1000;
 return data;
}
const vineCommand='arena:reserve:vine-test:enemy:reserve';
const relayCommand='arena:reserve:relay-test:own:ally';
test('reserve force switch is paid once, takes the native cast time and rejects forged or own targets',()=>{
 const game=create({source:reserveSource(),challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(game.actions('Léa').includes(vineCommand));
  assert.ok(!game.actions('Léa').includes('vine-test'));
  assert.ok(!game.actions('Noé').includes(vineCommand));
  assert.throws(()=>game.useSkill('Noé',vineCommand),/indisponible/);
  assert.throws(()=>game.useSkill('Léa','arena:reserve:vine-test:own:ally'),/indisponible/);
  assert.throws(()=>game.useSkill('Léa','arena:reserve:vine-test:enemy:fake'),/indisponible/);
  assert.equal(game.useSkill('Léa',vineCommand),true);
  assert.equal(game.snapshot().combat.fighters.player.energy,14);
  for(let n=0;n<59;n++)game.step();
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'opponent');
  game.step();
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'reserve');
  const state=game.snapshot().combat;
  assert.equal(state.fighters.player.energy,14);
  assert.equal(state.fighters.player.skillUseCounts['vine-test'],1);
  assert.equal(state.fighters.opponent.statusEffects.find(x=>x.definition.id==='marker:ronce-test')?.stacks,2);
  assert.equal(game.snapshot().roster.opponent.voluntarySwitchCooldownRemainingMs,0);
 }finally{game.dispose();}
});
test('native dodge or a changed active anchor prevents a pending reserve cast from forcing a switch',()=>{
 for(const mode of ['dodge','change']){
  const game=create({source:reserveSource({[mode]:true}),challenger:'Léa',defender:'Noé',phase:'live'});
  try{
   assert.equal(game.useSkill('Léa',vineCommand),true);
   assert.equal(game.useSkill('Noé',mode==='dodge'?'capture-game-dodge':'arena:switch:reserve'),true);
   for(let n=0;n<70;n++)game.step();
   assert.equal(game.snapshot().roster.opponent.activeMemberId,mode==='dodge'?'opponent':'reserve');
   assert.ok(!game.snapshot().combat.fighters.opponent.statusEffects.some(x=>x.definition.id==='marker:ronce-test'));
  }finally{game.dispose();}
 }
});
test('native allied reserve relay revives only the selected own reserve and preserves its authored buff',()=>{
 const game=create({source:reserveSource(),challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(game.actions('Léa').includes(relayCommand));
  assert.ok(!game.actions('Léa').includes('arena:switch:ally'));
  assert.throws(()=>game.useSkill('Léa','arena:reserve:relay-test:enemy:reserve'),/indisponible/);
  assert.equal(game.useSkill('Léa',relayCommand),true);
  for(let n=0;n<23;n++)game.step();
  assert.equal(game.snapshot().roster.player.activeMemberId,'player');
  for(let n=0;n<10;n++)game.step();
  assert.equal(game.snapshot().roster.player.activeMemberId,'ally');
  assert.equal(game.snapshot().combat.fighters.player.hp,100);
  assert.equal(game.snapshot().combat.fighters.player.statusEffects.find(x=>x.definition.kind==='outgoing_damage_modifier')?.definition.modifierPct,20);
  assert.ok(game.snapshot().roster.player.voluntarySwitchCooldownRemainingMs>0);
  assert.ok(!game.actions('Léa').includes(relayCommand));
 }finally{game.dispose();}
});

test('AI champion uses the same timed reserve cast and does not apply the marker to the original active fighter',()=>{
 const data=reserveSource();
 data.fighterConfigs.ally={...data.fighterConfigs.ally,initialHp:100};
 data.skillIdsByRosterMember.opponent.opponent=['vine-test','fireball'];
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'ai'});
 try{
  game.step();
  assert.equal(game.snapshot().combat.fighters.opponent.energy,14);
  for(let n=0;n<59;n++)game.step();
  assert.equal(game.snapshot().roster.player.activeMemberId,'player');
  game.step();
  assert.equal(game.snapshot().roster.player.activeMemberId,'ally');
  assert.equal(game.snapshot().combat.fighters.player.statusEffects.find(x=>x.definition.id==='marker:ronce-test')?.stacks,2);
  assert.deepEqual(game.actions('Noé'),[]);
 }finally{game.dispose();}
});
test('AI champion revives its own KO reserve using the native allied relay',()=>{
 const data=reserveSource();
 data.fighterConfigs.reserve={...data.fighterConfigs.reserve,initialHp:0};
 data.skillIdsByRosterMember.opponent.opponent=['relay-test','fireball'];
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'ai'});
 try{
  game.step();
  assert.equal(game.snapshot().combat.fighters.opponent.energy,12);
  for(let n=0;n<23;n++)game.step();
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'opponent');
  game.step();
  assert.equal(game.snapshot().roster.opponent.activeMemberId,'reserve');
  assert.equal(game.snapshot().combat.fighters.opponent.hp,100);
  assert.equal(game.snapshot().combat.fighters.opponent.statusEffects.find(x=>x.definition.kind==='outgoing_damage_modifier')?.definition.modifierPct,20);
 }finally{game.dispose();}
});
test('AI can use a native personal heal, while a live defender never acts autonomously',()=>{
 for(const phase of ['ai','live']){
  const data=healingSource();
  data.skillIdsByActor.opponent=['heal-self'];
  const game=create({source:data,challenger:'Léa',defender:'Noé',phase});
  try{
   for(let n=0;n<10;n++)game.step();
   assert.equal(game.snapshot().combat.fighters.player.hp,25);
   if(phase==='ai')assert.ok(game.snapshot().combat.fighters.opponent.hp>25);
   else assert.equal(game.snapshot().combat.fighters.opponent.hp,25);
  }finally{game.dispose();}
 }
});

test('AI reacts to a released native attack using its configured dodge window',()=>{
 for(const enabled of [false,true]){
  const data=healingSource();
  data.fighters=data.fighters.map(f=>f.id==='opponent'?{...f,initialHp:100,initialEnergy:0,energyChargeAmount:0}:f);
  data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
  data.skillIdsByActor.opponent=['fireball'];
  data.gameOptions={dodge:{enabled,maxCharges:1,rechargeMs:30000,activeWindowMs:250}};
  const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'ai'});
  try{
   assert.equal(game.useSkill('Léa','fireball'),true);
   for(let n=0;n<65;n++)game.step();
   // The official deterministic tactic seed selects dodge on this first threat.
   const hp=game.snapshot().combat.fighters.opponent.hp;
   if(enabled)assert.equal(hp,100);
   else assert.ok(hp<100);
  }finally{game.dispose();}
 }
});

test('arena movement uses the native distance and energy for both authenticated camps',()=>{
 const data=healingSource();
 data.fighters=data.fighters.map(f=>({...f,energyChargeAmount:0,movementEnergyPerStep:3}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.equal(game.snapshot().combat.distance,'medium');
  assert.ok(game.actions('Léa').includes('arena:move:closer'));
  assert.ok(game.actions('Noé').includes('arena:move:farther'));
  assert.throws(()=>game.useSkill('spectator','arena:move:closer'),/interdit/);
  assert.throws(()=>game.useSkill('Léa','arena:move:teleport'),/indisponible/);
  assert.equal(game.useSkill('Léa','arena:move:closer'),true);
  assert.equal(game.snapshot().combat.distance,'short');
  assert.equal(game.snapshot().combat.fighters.player.energy,17);
  assert.equal(game.snapshot().combat.fighters.opponent.energy,20);
  assert.ok(!game.actions('Noé').includes('arena:move:closer'));
  assert.throws(()=>game.useSkill('Noé','arena:move:closer'),/indisponible/);
  assert.equal(game.useSkill('Noé','arena:move:farther'),true);
  assert.equal(game.useSkill('Noé','arena:move:farther'),true);
  assert.equal(game.snapshot().combat.distance,'long');
  assert.equal(game.snapshot().combat.fighters.opponent.energy,14);
  assert.ok(!game.actions('Léa').includes('arena:move:farther'));
  assert.equal(game.useSkill('Léa','fireball'),true);
  assert.ok(!game.actions('Léa').some(id=>id.startsWith('arena:move:')));
  assert.throws(()=>game.useSkill('Léa','arena:move:closer'),/indisponible/);
 }finally{game.dispose();}
});
test('native range, movement energy and immobilization are enforced in the arena',()=>{
 const data=healingSource();
 data.fighters=data.fighters.map(f=>({...f,energyChargeAmount:0,movementEnergyPerStep:f.id==='opponent'?21:3}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
 const close=normalizeSkillDefinition({id:'close-test',name:'Contact',category:'offensive',form:'contact',element:null,
  approachMode:'none',energyCost:0,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,maxUsesPerCombat:null,
  allowedDistances:['short'],targetRelations:['enemy'],effect:{damage:0,heal:0,interruptsPreparation:false,stunMs:0,tags:[]},
  effects:[{kind:'apply_status',targetScope:'target',status:{id:'arena-root',kind:'immobilize',polarity:'detrimental',
    durationModel:'time_ms',durationMs:3000,stacking:'refresh',maxStacks:1}}]});
 data.skills={...data.skills,[close.id]:close};
 data.skillIdsByActor={player:[close.id],opponent:['fireball']};
 const poor=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(!poor.actions('Noé').some(id=>id.startsWith('arena:move:')));
  assert.throws(()=>poor.useSkill('Noé','arena:move:farther'),/indisponible/);
  assert.equal(poor.snapshot().combat.fighters.opponent.energy,20);
 }finally{poor.dispose();}
 data.fighters=data.fighters.map(f=>({...f,movementEnergyPerStep:3}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
 const game=create({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.ok(game.actions('Noé').includes('arena:move:farther'));
  assert.equal(game.useSkill('Léa',close.id),false);
  assert.equal(game.useSkill('Léa','arena:move:closer'),true);
  assert.equal(game.useSkill('Léa',close.id),true);
  game.step();
  assert.ok(game.snapshot().combat.fighters.opponent.statusEffects.some(x=>x.definition.kind==='immobilize'));
  assert.ok(!game.actions('Noé').includes('arena:move:farther'));
  assert.throws(()=>game.useSkill('Noé','arena:move:farther'),/indisponible/);
  for(let n=0;n<65;n++)game.step();
  assert.ok(game.actions('Noé').includes('arena:move:farther'));
 }finally{game.dispose();}
});

test('native arena barrier intercepts only a valid server-observed travelled segment',async()=>{
 for(const mode of ['contact','off-lane','skyfall','under_target','unknown','missing']){
  const data=healingSource();
  data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100,statValuesById:{glace:80}}));
  data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
  const wall=normalizeSkillDefinition({...fireball,id:'test-wall',name:'Mur de glace',form:'self',category:'defensive',
   energyCost:0,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,projectileClash:{power:0},
   targetRelations:['self'],targetLocations:['active'],effect:{damage:0,heal:0,stunMs:0,interruptsPreparation:false,tags:[]},
   effects:[{kind:'summon_entity',targetScope:'self',entityKind:'barrier',statId:'glace',hpPerStatPoint:1,interceptKinds:['beam','projectile','contact']}]});
  const beam=normalizeSkillDefinition({...fireball,id:'test-beam',name:'Rayon',form:'beam',
   preparationMs:100,travelMs:200,recoveryMs:0,projectileClash:{power:0}});
  data.skills={...data.skills,[wall.id]:wall,[beam.id]:beam};
  data.skillIdsByActor={player:[beam.id],opponent:[wall.id]};
  let queries=0;
  const factory=await loadNativeMatchFactory(root,{createSpatialFrame:()=>({
   sampleBarrier({state,sourceActorId,targetActorId,kind,skillId}){
    queries++;
    assert.equal(sourceActorId,'player');
    assert.equal(targetActorId,'opponent');
    assert.equal(kind,'beam');
    assert.equal(skillId,beam.id);
    if(mode==='missing')return null;
    return {from:{x:0,y:50},to:{x:100,y:50},
     trajectoryMode:['skyfall','under_target'].includes(mode)?mode:'direct',
     barriers:[{entityId:mode==='unknown'?'fake':state.combatEntities[0].id,
      rect:{left:60,top:mode==='off-lane'?80:20,width:10,height:30+(mode==='off-lane'?0:20)}}]};
   }
  })});
  const game=factory({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
  try{
   assert.equal(game.useSkill('Noé',wall.id),true);
   game.step();
   assert.equal(game.snapshot().combat.combatEntities[0].hp,80);
   assert.equal(game.useSkill('Léa',beam.id),true);
   for(let n=0;n<8;n++)game.step();
   const state=game.snapshot().combat;
   assert.equal(queries,1);
   assert.equal(state.fighters.opponent.hp,mode==='contact'?100:70);
   assert.equal(state.combatEntities[0].hp,mode==='contact'?50:80);
  }finally{game.dispose();}
 }
});

test('server reference scene projects official wall placement without any client geometry',async()=>{
 const {loadArenaReferenceSceneFactory}=await import('../server/capture-arena/reference-scene.mjs');
 const createSpatialFrame=await loadArenaReferenceSceneFactory(root);
 const make=await loadNativeMatchFactory(root,{createSpatialFrame});
 for(const mode of ['front','behind','skyfall']){
  const data=healingSource();
  data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100,statValuesById:{glace:80}}));
  data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
  const wall=normalizeSkillDefinition({...fireball,id:'reference-wall',name:'Mur',form:'self',category:'defensive',
   energyCost:0,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,projectileClash:{power:0},
   targetRelations:['self'],targetLocations:['active'],effect:{damage:0,heal:0,stunMs:0,interruptsPreparation:false,tags:[]},
   effects:[{kind:'summon_entity',targetScope:'self',entityKind:'barrier',statId:'glace',hpPerStatPoint:1,
    visualScale:4,interceptKinds:['beam','projectile','contact'],...(mode==='behind'?{placementMode:'behind'}:{})}]});
  const beam=normalizeSkillDefinition({...fireball,id:'reference-beam',name:'Rayon',form:'beam',
   preparationMs:100,travelMs:200,recoveryMs:0,projectileClash:{power:0}});
  data.skills={...data.skills,[wall.id]:wall,[beam.id]:beam};
  data.skillIdsByActor={player:[beam.id],opponent:[wall.id]};
  if(mode==='skyfall')data.skillPresentations={[beam.id]:{visual:{travel:{trajectoryMode:'skyfall'}}}};
  const game=make({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
  try{
   assert.equal(game.useSkill('Noé',wall.id),true);
   game.step();
   assert.equal(game.useSkill('Léa',beam.id),true);
   for(let n=0;n<8;n++)game.step();
   const state=game.snapshot().combat;
   assert.equal(state.fighters.opponent.hp,mode==='front'?100:70);
   assert.equal(state.combatEntities[0].hp,mode==='front'?50:80);
  }finally{game.dispose();}
 }
});
test('reference scene follows the native moved camp, and does not share position across matches',async()=>{
 const {loadArenaReferenceSceneFactory}=await import('../server/capture-arena/reference-scene.mjs');
 const createSpatialFrame=await loadArenaReferenceSceneFactory(root);
 const data=healingSource();
 const a=createSpatialFrame({source:data}),b=createSpatialFrame({source:data});
 try{
  const initial=a.snapshot();
  assert.deepEqual(initial,b.snapshot());
  a.onMovement({actorId:'player',result:{ok:true,outcome:'moved',events:[{type:'distance-changed',from:'medium',to:'short'}]}});
  assert.ok(a.snapshot().actors.player.x>initial.actors.player.x);
  assert.deepEqual(a.snapshot().actors.opponent,initial.actors.opponent);
  assert.deepEqual(b.snapshot(),initial);
 }finally{a.dispose();b.dispose();}
});

test('reference mine is pinned on creation, hits only at native expiry and can be avoided by moving',async()=>{
 const {loadArenaReferenceSceneFactory}=await import('../server/capture-arena/reference-scene.mjs');
 const make=await loadNativeMatchFactory(root,{createSpatialFrame:await loadArenaReferenceSceneFactory(root)});
 for(const mode of ['stay','leave','return']){
  const data=healingSource();
  data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100,energyChargeAmount:0}));
  data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
  const mine=normalizeSkillDefinition({id:'mine-test',name:'Mine',category:'offensive',form:'area',element:'ice',
   approachMode:'none',energyCost:4,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,
   allowedDistances:['short','medium','long'],targetRelations:['enemy'],
   effect:{damage:0,heal:0,stunMs:0,interruptsPreparation:false,tags:[]},
   effects:[{kind:'scheduled_effect',targetScope:'target',visualCue:'ground_mine',trigger:{type:'after_ms',delayMs:2000},
    effects:[{kind:'damage',targetScope:'target',amount:15,channel:'ice'}]}]});
  data.skills={...data.skills,[mine.id]:mine};data.skillIdsByActor={player:[mine.id],opponent:['fireball']};
  const game=make({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
  try{
   assert.equal(game.useSkill('Léa',mine.id),true);
   game.step();
   assert.equal(game.snapshot().combat.scheduledEffects.length,1);
   const pinned=game.snapshot().spatial.mines[0];
   assert.ok(pinned);
   if(mode!=='stay')assert.equal(game.useSkill('Noé','arena:move:farther'),true);
   if(mode==='return')assert.equal(game.useSkill('Noé','arena:move:closer'),true);
   assert.deepEqual(game.snapshot().spatial.mines[0],pinned);
   for(let n=0;n<38;n++)game.step();
   assert.equal(game.snapshot().combat.fighters.opponent.hp,100);
   for(let n=0;n<4;n++)game.step();
   assert.equal(game.snapshot().combat.fighters.opponent.hp,mode==='leave'?100:85);
   assert.equal(game.snapshot().combat.scheduledEffects.length,0);
   assert.deepEqual(game.snapshot().spatial.mines,[]);
   for(let n=0;n<50;n++)game.step();
   assert.equal(game.snapshot().combat.fighters.opponent.hp,mode==='leave'?100:85);
  }finally{game.dispose();}
 }
});

test('native zone ticks depend on server-observed bounds, not an asserted hit',async()=>{
 for(const inside of [true,false]){
  const data=healingSource();
  data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100,energyChargeAmount:0}));
  data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
  const zone=normalizeSkillDefinition({id:'zone-arena-test',name:'Zone',category:'offensive',form:'aura',element:'fire',
   approachMode:'none',energyCost:0,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,
   allowedDistances:['short','medium','long'],targetRelations:['enemy'],effect:{damage:0,tags:[]},
   effects:[{kind:'persistent_zone',targetScope:'all_enemies',zoneId:'zone',radius:'short',durationMs:5000,
    tickIntervalMs:1000,reactivation:'refresh',maxActivations:1,radiusGrowthSteps:0,
    tickEffect:{kind:'damage',targetScope:'all_enemies',amount:5,channel:'fire'}}]});
  data.skills={...data.skills,[zone.id]:zone};data.skillIdsByActor={player:[zone.id],opponent:['fireball']};
  let queries=0;
  const make=await loadNativeMatchFactory(root,{createSpatialFrame:()=>({
   sampleBarrier:()=>null,
   sampleZones(state){
    queries++;
    return {zones:state.persistentZones.map(z=>({zoneId:z.id,sourceActorId:z.sourceActorId,radius:z.radius,
     bounds:{left:0,top:0,width:100,height:100}})),
     actors:[{actorId:'player',bounds:{left:10,top:10,width:10,height:10}},
      {actorId:'opponent',bounds:{left:inside?45:200,top:45,width:10,height:10}}]};
   }
  })});
  const game=make({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
  try{
   assert.equal(game.useSkill('Léa',zone.id),true);
   for(let n=0;n<41;n++)game.step();
   assert.ok(queries>0);
   assert.equal(game.snapshot().combat.distance,'medium');
   assert.equal(game.snapshot().combat.fighters.opponent.hp,inside?90:100);
  }finally{game.dispose();}
 }
});

test('reference scene pins fixed zones, follows moving sources and removes expired bounds',async()=>{
 const {loadArenaReferenceSceneFactory}=await import('../server/capture-arena/reference-scene.mjs');
 const make=await loadArenaReferenceSceneFactory(root);
 const data=healingSource();
 data.skillPresentations={
  fixed:{visual:{aura:{assetId:'test-aura',attachment:'fixed-source',displayScale:1}}},
  follow:{visual:{aura:{assetId:'test-aura',attachment:'source',displayScale:1}}},
  trail:{visual:{aura:{assetId:'test-aura',attachment:'fixed-source'}}}
 };
 const scene=make({source:data});
 const makeZone=(id,skillId,more={})=>({id,skillId,sourceActorId:'player',targetScope:'all_enemies',radius:'short',...more});
 const zones=[makeZone('fixed','fixed'),makeZone('follow','follow'),makeZone('long','follow',{radius:'long'}),
  makeZone('trail','trail',{trailIndex:1,trailCount:3}),makeZone('missing','absent')];
 const state={persistentZones:zones,scheduledEffects:[]};
 try{
  scene.sync(state);
  const a=scene.sampleZones(state);
  const byId=(sample,id)=>sample.zones.find(z=>z.zoneId===id)?.bounds;
  assert.equal(a.zones.length,3);
  assert.deepEqual(byId(a,'long'),{left:0,top:0,width:1280,height:576});
  scene.onMovement({actorId:'player',result:{ok:true,outcome:'moved',events:[{type:'distance-changed',from:'medium',to:'short'}]}});
  const b=scene.sampleZones(state);
  assert.deepEqual(byId(b,'fixed'),byId(a,'fixed'));
  assert.ok(byId(b,'follow').left>byId(a,'follow').left);
  const detached={...state,persistentZones:zones.map(z=>z.id==='follow'?{...z,detachedFromSource:true}:z)};
  scene.sync(detached);
  scene.onMovement({actorId:'player',result:{ok:true,outcome:'moved',events:[{type:'distance-changed',from:'short',to:'medium'}]}});
  assert.deepEqual(byId(scene.sampleZones(detached),'follow'),byId(b,'follow'));
  scene.sync({persistentZones:[],scheduledEffects:[]});
  assert.deepEqual(scene.snapshot().zones,[]);
 }finally{scene.dispose();}
});
test('reference scene native zone ticks follow actual movement into and out of its bounds',async()=>{
 const {loadArenaReferenceSceneFactory}=await import('../server/capture-arena/reference-scene.mjs');
 const make=await loadNativeMatchFactory(root,{createSpatialFrame:await loadArenaReferenceSceneFactory(root)});
 const data=healingSource();
 data.fighters=data.fighters.map(f=>({...f,maxHp:100,initialHp:100,energyChargeAmount:0}));
 data.fighterConfigs={...data.fighterConfigs,...Object.fromEntries(data.fighters.map(f=>[f.id,f]))};
 const zone=normalizeSkillDefinition({id:'reference-zone-test',name:'Zone',category:'offensive',form:'aura',element:'fire',
  approachMode:'none',energyCost:0,preparationMs:0,travelMs:0,recoveryMs:0,cooldownMs:0,allowedDistances:['short','medium','long'],
  targetRelations:['enemy'],effect:{damage:0,tags:[]},effects:[{kind:'persistent_zone',targetScope:'all_enemies',zoneId:'zone',
   radius:'short',durationMs:5000,tickIntervalMs:1000,reactivation:'refresh',maxActivations:1,radiusGrowthSteps:0,
   tickEffect:{kind:'damage',targetScope:'all_enemies',amount:5,channel:'fire'}}]});
 data.skills={...data.skills,[zone.id]:zone};data.skillIdsByActor={player:[zone.id],opponent:['fireball']};
 data.skillPresentations={[zone.id]:{visual:{aura:{assetId:'test-aura',attachment:'fixed-source',displayScale:3.5}}}};
 const game=make({source:data,challenger:'Léa',defender:'Noé',phase:'live'});
 try{
  assert.equal(game.useSkill('Léa',zone.id),true);
  for(let n=0;n<21;n++)game.step();
  assert.equal(game.snapshot().combat.fighters.opponent.hp,100);
  assert.equal(game.useSkill('Noé','arena:move:closer'),true);
  for(let n=0;n<20;n++)game.step();
  assert.equal(game.snapshot().combat.fighters.opponent.hp,95);
  assert.equal(game.useSkill('Noé','arena:move:farther'),true);
  for(let n=0;n<20;n++)game.step();
  assert.equal(game.snapshot().combat.fighters.opponent.hp,95);
 }finally{game.dispose();}
});
