// Capture launch policy only. Exploration owns immutable WorldDocuments,
// exact checkpoint validation, archives and all persistence of revisions.
// This seam is not activated until the certified Exploration main exposes
// resolveScopedPlayWorldV1 and readPlayCandidates.
import {assertOfficialAdventureWorldIdV1} from './adventure-world-choice-v1.mjs';
export async function resolveCaptureSoloPlayWorldV1({
 session,selectedWorldId=null,universeId=null,storage,legacyStorage=null,access,resolveNative
}={}){
 if(!session?.sessionId||!session.world||!['configured','playing'].includes(session.status)||
    typeof resolveNative!=='function'||!storage?.getItem)
  throw TypeError('Session Aventure et résolveur Exploration requis');
 const savedId=session.world.mapRef;
 if(savedId!==null)assertOfficialAdventureWorldIdV1(savedId);
 if(selectedWorldId!==null&&selectedWorldId!=='')assertOfficialAdventureWorldIdV1(selectedWorldId);
 if(savedId!==null&&selectedWorldId&&savedId!==selectedWorldId)
  throw Error('Cette partie utilise un autre monde : sauvegarde conservée');
 if(session.status==='playing'&&savedId===null)
  throw Error('Identité du monde de partie absente : conservation');
 let worldId=savedId??(selectedWorldId||null);
 // Compatibility for a new, unbound, legacy standalone draft only.
 // Existing sessions never consult the current draft before resolution.
 let compatibility=null;
 if(worldId===null){
  if(!access?.readDraft)throw Error('Bibliothèque Exploration indisponible');
  compatibility=await access.readDraft();
  if(!compatibility)throw Error('Aucun monde jouable : ouvre le World Builder officiel, crée ou importe une carte, puis sauvegarde-la.');
  worldId=assertOfficialAdventureWorldIdV1(compatibility.id);
 }
 const document=await resolveNative({storage,legacyStorage,universeId,sessionId:session.sessionId,
  worldId,mode:session.status==='playing'?'resume':'new',
  loadCandidates:async id=>{
   if(compatibility&&compatibility.id===id)return [compatibility];
   if(!access?.readPlayCandidates)throw Error('Archives Exploration indisponibles');
   return access.readPlayCandidates(id);
  }});
 if(document?.id!==worldId)throw Error('Révision Exploration incompatible : conservation');
 return document;
}
