import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadNativeMatchFactory} from './native-match.mjs';

// The service installs the Exploration bridge next to the exact Combat release.
export async function loadRegisteredMatchFactory({combatRoot,encounterBundle,combatSha,createSpatialFrame=null}){
 const json=async path=>JSON.parse(await readFile(path,'utf8'));
 const [{buildExplorationNativeCombatSourceV1},nativeSkillCatalog,statRegistry,progressionRules,
  baseFighterRules,bundle,createMatch]=await Promise.all([
  import(pathToFileURL(resolve(combatRoot,'examples/dom-demo/exploration-native-source-v1.js')).href),
  json(resolve(combatRoot,'data/combat/skills/catalog.v1.json')),
  json(resolve(combatRoot,'data/capture/monster-capture-stat-registry.v1.json')),
  json(resolve(combatRoot,'data/capture/monster-capture-progression-rules.v1.json')),
  json(resolve(combatRoot,'data/combat/fighters/maraileron.combat.json')),
  json(encounterBundle),loadNativeMatchFactory(combatRoot,{createSpatialFrame})
 ]);
 if(!/^[a-f0-9]{40}$/.test(combatSha)||bundle.schema!=='capture-author-encounter-bundle-v1'||
  bundle.version!==1||bundle.authorSha!==combatSha||bundle.engineSha!==combatSha)
  throw Error('Livraison Combat incompatible');
 return function createRegisteredMatch(context){
  if(context?.combatSha!==combatSha||!Array.isArray(context.challengerTeam)||!context.challengerTeam.length)
   throw Error('Défi indisponible');
  const partyRef='adventure-party:'+context.challengeId;
  function project(partyMembers,opponents){
   const [active,...reserve]=partyMembers;
   if(!Array.isArray(opponents)||!opponents.length)throw Error('Équipe du défi absente');
   return buildExplorationNativeCombatSourceV1({
    snapshot:{schema:'capture-encounter-snapshot-v1',version:1,source:'npc-trainer',
     player:{partyRef},opponents,rules:context.rules},
    party:{id:partyRef,activeCreatureId:active.speciesId},
    adventureParty:{partyRef,active,reserve,combatHpMultiplier:context.rules.combat?.hpMultiplier??1},
    showcaseCreatureTransfers:bundle.creatureTransfers,showcaseSkillTransfers:bundle.skillTransfers,
    nativeSkillCatalog,statRegistry,progressionRules,baseFighterRules
   });
  }
  let source;
  if(context.defender===null){
   if(context.phase!=='ai'||context.defense?.npc?.kind!=='trainer'||
      context.defense.npc.trainerEngagement==='aggressive')throw Error('Gardien indisponible');
   source=project(context.challengerTeam,context.defense.npc.trainerRoster);
  }else{
   const enemies=members=>members.map(member=>({creatureId:member.speciesId,level:member.level}));
   const challenger=project(context.challengerTeam,enemies(context.defense));
   const champion=project(context.defense,enemies(context.challengerTeam));
   source=withChampionDefense(challenger,champion);
  }
  return createMatch({source,challenger:context.challenger,defender:context.defender,phase:context.phase});
 };
}

// Combat projects an owned party in the local slot. Bind that exact projection
// to the opposing slot, including each reserve member's individual loadout.
function withChampionDefense(challenger,champion){
 const local=champion.battleFormat.localActorId,enemy=challenger.battleFormat.teams['enemy-team'][0];
 const owned=champion.roster.teams[local],target=challenger.roster.teams[enemy];
 if(owned.members.length!==target.members.length)throw Error('Défense incomplète');
 const fighterConfigs={...challenger.fighterConfigs};
 const memberSkills={};
 const members=target.members.map((member,index)=>{
  const original=owned.members[index];
  if(original.creatureId!==member.creatureId)throw Error('Défense désordonnée');
  const key='champion/'+member.id;
  fighterConfigs[key]=champion.fighterConfigs[original.fighterConfigId];
  memberSkills[member.id]=champion.skillIdsByRosterMember?.[local]?.[original.id]??champion.skillIdsByActor[local];
  return {...member,fighterConfigId:key};
 });
 const active=champion.fighters.find(fighter=>fighter.id===local);
 return {...challenger,fighterConfigs,skills:{...challenger.skills,...champion.skills},
  fighters:challenger.fighters.map(fighter=>fighter.id===enemy?{...active,id:enemy}:fighter),
  roster:{teams:{...challenger.roster.teams,[enemy]:{...target,members}}},
  skillIdsByActor:{...challenger.skillIdsByActor,[enemy]:champion.skillIdsByActor[local]},
  skillIdsByRosterMember:{...challenger.skillIdsByRosterMember,[enemy]:memberSkills}
 };
}
