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
