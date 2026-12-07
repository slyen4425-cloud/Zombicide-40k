import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRegisteredMatchFactory} from '../server/capture-arena/guardian-match.mjs';
test('the official Exploration bridge projects registered creatures and the friendly guardian into Combat',async()=>{
 const bundle=JSON.parse(await readFile(process.env.ENCOUNTER_BUNDLE,'utf8'));
 const species=JSON.parse(await readFile(process.env.STARTER_CATALOG,'utf8')).species.map(c=>c.species_id);
 const build=await loadRegisteredMatchFactory({combatRoot:process.env.COMBAT_ROOT,
  encounterBundle:process.env.ENCOUNTER_BUNDLE,combatSha:bundle.engineSha});
 const context={challengeId:'arena-test',phase:'ai',defender:null,challenger:'guest',
  combatSha:bundle.engineSha,rules:{combat:{hpMultiplier:0.25}},
  challengerTeam:[{instanceId:'owned',speciesId:species[0],level:4}],
  defense:{npc:{kind:'trainer',trainerRoster:[{creatureId:species[1],level:2},{creatureId:species[1],level:3}]}}};
 assert.throws(()=>build({...context,combatSha:'wrong'}),/indisponible/);
 const match=build(context);
 try{
  assert.deepEqual(match.actions('spectator'),[]);
  const skills=match.actions('guest');
  assert.ok(skills.length);
  assert.equal(match.snapshot().roster['opponent-1'].members.length,2);
  assert.equal(match.snapshot().roster['local-1'].members[0].creatureId,species[0]);
  match.useSkill('guest',skills[0]);
  for(let n=0;n<40&&!match.snapshot().verdict;n++)match.step();
  assert.ok(match.snapshot().time>0);
 }finally{match.dispose();}
 const defense=[{instanceId:'champion-one',speciesId:species[0],level:4},{instanceId:'champion-two',speciesId:species[1],level:5}];
 for(const phase of ['live','ai']){
  const duel=build({...context,phase,defender:'champion',defense});
  try{
   const state=duel.snapshot();
   assert.equal(state.combat.fighters['local-1'].maxHp,state.combat.fighters['opponent-1'].maxHp);
   assert.equal(state.roster['opponent-1'].members.length,2);
   if(phase==='live'){
    const championActions=duel.actions('champion'),guestActions=duel.actions('guest');
    const reserve=state.roster['opponent-1'].members.find(member=>!member.active);
    const switchAction='arena:switch:'+reserve.id;
    assert.deepEqual(championActions.filter(action=>!action.startsWith('arena:switch:')),guestActions);
    assert.deepEqual(championActions.filter(action=>action.startsWith('arena:switch:')),[switchAction]);
    assert.throws(()=>duel.useSkill('guest',switchAction),/indisponible/);
    assert.equal(duel.useSkill('champion',switchAction),true);
    for(let n=0;n<200;n++)duel.step();
    assert.equal(duel.snapshot().roster['opponent-1'].activeMemberId,reserve.id);
    assert.ok(duel.snapshot().roster['opponent-1'].voluntarySwitchCooldownRemainingMs>0);
   }else assert.deepEqual(duel.actions('champion'),[]);
   duel.step();
  }finally{duel.dispose();}
 }
});
