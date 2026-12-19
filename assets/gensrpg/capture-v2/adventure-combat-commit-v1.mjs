import {assertOwnArenaChampionChallengeV1,recordArenaVictory} from './adventure-arena-v1.mjs';
// GenSRPG Capture owns the durable AdventureSession commit; Exploration and
// Combat own the snapshot and battle result. This adapter never determines an
// outcome, damage, level, loot roll, encounter location or movement position.
// An external bridge may acknowledge/consume its pending handoff ONLY after
// this function returns persisted:true.
import {ADVENTURE_SAVE_SCHEMA_V1,applyAdventureCombatResultV1} from './adventure-contract-v1.mjs';

export function commitAdventureCombatResultV1({
 store,envelope,bestiaryCards,progressionCore,random,now,world,composeQuestResult
}={}){
 if(typeof store?.load!=='function'||typeof store?.save!=='function')
  throw new TypeError('Authoritative GenSRPG Adventure Core Storage required');
 const state=store.load();
 const key=envelope?.snapshot?.encounterId+':'+envelope?.snapshot?.returnToken;
 const alreadyCommitted=state?.processedEncounterKeys?.includes(key);
 if(state?.schema!==ADVENTURE_SAVE_SCHEMA_V1||(state.status!=='playing'&&!alreadyCommitted))
  throw new Error('Playing AdventureSession is required before committing CombatResult');
 // Never acknowledge a result created for the static Exploration Tester,
 // another profile, or any different AdventureSession even if species match.
 const partyRef='adventure-party:'+state.sessionId;
 if(envelope?.snapshot?.player?.partyRef!==partyRef)
  throw new Error('Combat snapshot partyRef does not match Adventure session');
 const instanceId=envelope.result?.partyState?.activeInstanceId;
 // A previous commit may already have removed the fighter or replaced the active slot.
 if(!alreadyCommitted&&instanceId!==undefined&&instanceId!==state.party.active.instanceId)
  throw new Error('Combat result instance does not match the saved Adventure fighter');
 // Solo rematch against the own arena title: verify it before any write.
 if(!alreadyCommitted&&envelope.snapshot?.context?.arenaChampionChallenge===true)
  assertOwnArenaChampionChallengeV1(state,world,envelope.snapshot);
 // Delegate ALL rules, random loot, level and HP projection to the existing
 // GenSRPG Aventure authority; no second reward path is permitted.
 let result=applyAdventureCombatResultV1({
  session:state,envelope,bestiaryCards,progressionCore,random,now
 });
 if(result.applied&&composeQuestResult)result=composeQuestResult({previous:state,result,envelope,now:Date.parse(now)});
 if(result.applied){
  // If Core Storage throws, this method must throw too; it must NEVER
  // delete/consume Combat's pending result or mark a success elsewhere.
  store.save(recordArenaVictory(result.session,world,envelope));
 }
 // Verify the same canonical Core Storage service can actually reopen the
 // committed record. If write succeeded but readback fails, caller will not
 // acknowledge; retry will take the already-processed no-op branch.
 const stored=store.load();
 if(stored?.sessionId!==state.sessionId||
    !stored.processedEncounterKeys?.includes(key)||
    (result.applied&&result.session.questProgression&&JSON.stringify(stored.questProgression)!==JSON.stringify(result.session.questProgression)))
  throw new Error('CombatResult Core Storage commit not confirmed; leave pending handoff intact');
 return Object.freeze({
  persisted:true,applied:result.applied,
  session:stored,award:result.applied?result.award:null
 });
}
