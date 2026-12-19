// Solo resume only: offer to move a saved game to the newer version of its
// world saved in "Mes mondes". Exploration owns revisions and the checkpoint;
// Aventure owns the save. Nothing happens without the player's confirmation.
import {prepareAdventureQuestOwnerV1} from './adventure-quest-bridge-v1.mjs';
const EXPLORATION='../../../vendor/exploration-lab/src/play/exploration-play-world-resolution-v1.js';
export async function offerAdventureWorldUpgradeV1({
 session,world,access,storage,universeId=null,fingerprint,confirm,store,locks,hasPendingCombat,
 fragmentSpeciesIds,now=()=>Date.now(),
 loadExploration=()=>import(EXPLORATION),prepareOwner=prepareAdventureQuestOwnerV1
}={}){
 if(session?.status!=='playing'||!world?.id||typeof access?.load!=='function'||typeof fingerprint!=='function')return null;
 let candidate;
 try{candidate=await access.load(world.id);}catch{return null;}
 if(!candidate||candidate.id!==world.id||fingerprint(candidate)===fingerprint(world))return null;
 const exploration=await loadExploration();
 if(typeof exploration?.inspectScopedPlayWorldUpgradeV1!=='function')return null; // Older certified Exploration.
 const scope={storage,universeId,sessionId:session.sessionId};
 const plan=await exploration.inspectScopedPlayWorldUpgradeV1({...scope,candidate});
 if(!plan.available)return {upgraded:false,reason:plan.reason};
 if(!confirm('Une version plus récente du monde « '+(candidate.label??candidate.id)+' » est enregistrée dans Mes mondes.\n\n'+
  'Mettre à jour cette partie ? Ta position, ton équipe, ton inventaire et tes quêtes sont conservés. '+
  'Les nouveaux verrous et changements de carte s’appliqueront.'))return {upgraded:false,reason:'declined'};
 const owner=await prepareOwner({world:candidate,worldFingerprint:fingerprint(candidate),fragmentSpeciesIds});
 let result=null;
 const run=async()=>{
  const current=store.load();
  if(current?.sessionId!==session.sessionId||current.status!=='playing')throw Error('Partie changée pendant la mise à jour : rien n’a été modifié.');
  if(hasPendingCombat?.(session.sessionId))throw Error('Un combat est en attente : termine-le avant de mettre à jour le monde.');
  let next;
  if(owner){next=owner.adoptRevision({session:current,now:now()}).session;}
  else{const {questProgression:_old,...rest}=current;next=rest;}
  await exploration.upgradeScopedPlayWorldV1({...scope,candidate,expectedFingerprint:plan.fromFingerprint});
  try{
   store.save({...next,updatedAt:new Date(now()).toISOString()});
   const saved=store.load();
   if(saved?.sessionId!==session.sessionId||JSON.stringify(saved.questProgression??null)!==JSON.stringify(next.questProgression??null))
    throw Error('Sauvegarde de la mise à jour non confirmée');
  }catch(error){
   // Put the game back on its previous revision and its previous save.
   try{store.save(current);}catch{}
   await exploration.upgradeScopedPlayWorldV1({...scope,candidate:world,expectedFingerprint:plan.toFingerprint});
   throw error;
  }
  result={upgraded:true,world:candidate};
 };
 if(locks?.request)await locks.request('gensrpg.capture.v2.adventure-combat:'+session.sessionId,run);
 else await run();
 return result;
}
