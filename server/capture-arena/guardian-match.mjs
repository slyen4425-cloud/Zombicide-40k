import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadNativeMatchFactory} from './native-match.mjs';

// The service installs the Exploration bridge next to the exact Combat release.
export async function loadGuardianMatchFactory({combatRoot,encounterBundle,combatSha}){
 const json=async path=>JSON.parse(await readFile(path,'utf8'));
 const [{buildExplorationNativeCombatSourceV1},nativeSkillCatalog,statRegistry,progressionRules,
  baseFighterRules,bundle,createMatch]=await Promise.all([
  import(pathToFileURL(resolve(combatRoot,'examples/dom-demo/exploration-native-source-v1.js')).href),
  json(resolve(combatRoot,'data/combat/skills/catalog.v1.json')),
  json(resolve(combatRoot,'data/capture/monster-capture-stat-registry.v1.json')),
  json(resolve(combatRoot,'data/capture/monster-capture-progression-rules.v1.json')),
  json(resolve(combatRoot,'data/combat/fighters/maraileron.combat.json')),
  json(encounterBundle),loadNativeMatchFactory(combatRoot)
 ]);
 if(!/^[a-f0-9]{40}$/.test(combatSha)||bundle.schema!=='capture-author-encounter-bundle-v1'||
  bundle.version!==1||bundle.authorSha!==combatSha||bundle.engineSha!==combatSha)
  throw Error('Livraison Combat incompatible');
 return function createGuardianMatch(context){
  if(context?.combatSha!==combatSha||context.phase!=='ai'||context.defender!==null||
     context.defense?.npc?.kind!=='trainer')throw Error('Défi du gardien indisponible');
  const partyRef='adventure-party:'+context.challengeId;
  const [active,...reserve]=context.challengerTeam;
  const opponents=context.defense.npc.trainerRoster;
  if(!active||!Array.isArray(opponents)||!opponents.length)throw Error('Équipe du défi absente');
  const source=buildExplorationNativeCombatSourceV1({
   snapshot:{schema:'capture-encounter-snapshot-v1',version:1,source:'npc-trainer',
    player:{partyRef},opponents,rules:context.rules},
   party:{id:partyRef,activeCreatureId:active.speciesId},
   adventureParty:{partyRef,active,reserve,combatHpMultiplier:context.rules.combat?.hpMultiplier??1},
   showcaseCreatureTransfers:bundle.creatureTransfers,showcaseSkillTransfers:bundle.skillTransfers,
   nativeSkillCatalog,statRegistry,progressionRules,baseFighterRules
  });
  return createMatch({source,challenger:context.challenger,defender:null,phase:'ai'});
 };
}
