// Aventure owns the save; the certified Exploration vendor owns progression
// rules. No copied engine, no independent storage key, no alternate listener.
const SCHEMAS=Object.freeze({
 command:'gensrpg.exploration.quest-progression.command.v1',
 arrival:'gensrpg.exploration.quest-progression.area-changed.v1',
 reply:'gensrpg.capture.v2.quest-progression.response.v1'
});
export const ADVENTURE_QUEST_SCHEMAS_V1=SCHEMAS;
export function hasAdventureQuestWorldV1(world){
 return !!(world?.questProgression?.quests?.length||world?.questProgression?.gates?.length||
  world?.areas?.some(a=>a.objects?.some(o=>['pickup','destroy'].includes(o.overrides?.interaction?.action))));
}
export async function prepareAdventureQuestOwnerV1({world,worldFingerprint,online=false,fragmentSpeciesIds,memberSkillIds,
 load=()=>import('../../../vendor/exploration-lab/src/play/adventure-quest-owner-adapter-v1.js')}){
 if(!hasAdventureQuestWorldV1(world))return null;
 if(online)throw Error('Les quêtes de ce monde ne sont pas encore compatibles avec les parties partagées.');
 let module;
 try{module=await load();}catch{throw Error('Moteur de quêtes Exploration non certifié dans cette version. Sauvegarde conservée.');}
 if(typeof module?.createAdventureQuestOwnerAdapterV1!=='function')throw Error('Contrat de progression Exploration incompatible.');
 return module.createAdventureQuestOwnerAdapterV1({world,worldFingerprint,...(fragmentSpeciesIds===undefined?{}:{fragmentSpeciesIds}),
  ...(memberSkillIds===undefined?{}:{memberSkillIds})});
}
// Context is the live, scoped Aventure launch. Do not accept client-supplied
// coordinates, item quantities, balances, result or an arbitrary world.
export function createAdventureQuestBridgeV1({owner,world,worldFingerprint,initialNavigation,sessionId,resolveActors=actors=>actors}){
 if(!owner?.enabled||!initialNavigation||initialNavigation.sessionId!==sessionId)
  throw Error('Contexte de progression invalide.');
 let lastAreaId=initialNavigation.questArrival?.fromAreaId??initialNavigation.currentAreaId;
 function assertIdentity(data){
  if(data.sessionId!==sessionId||data.worldId!==world.id||data.worldFingerprint!==worldFingerprint)
   throw Error('Monde ou partie de quête incompatible.');
 }
 function assertNavigation(navigation){
  if(navigation?.sessionId!==sessionId||navigation.worldId!==world.id||navigation.worldFingerprint!==worldFingerprint||
    !Number.isFinite(navigation.x)||!Number.isFinite(navigation.y))throw Error('Position de partie non confirmée.');
 }
 function actorViews(areaId){
  // V1 uses actual authored coordinates for stationary PNJs only. Moving
  // actors require a separately certified runtime projection from Exploration.
  return resolveActors(world.areas.find(a=>a.id===areaId)?.actors??[]).filter(a=>a.npc&&
   (a.npc.movement?.mode??'static')==='static');
 }
 function inputFor(data,navigation,sampleLevel,now){
  assertIdentity(data);assertNavigation(navigation);
  if(data.areaId!==lastAreaId||navigation.currentAreaId!==lastAreaId)
   throw Error('Transition de zone non confirmée.');
  const area=world.areas.find(a=>a.id===data.areaId);
  if(!area)throw Error('Carte inconnue.');
  return {areaId:data.areaId,eventId:data.requestId,now,navigation,
   sampleLevel:(x,y)=>sampleLevel(area,x,y),actorViews:actorViews(area.id)};
 }
 function reconcileArrival({store,navigation,now,resolveArrival}){
  assertNavigation(navigation);
  const receipt=navigation.questArrival;
  if(!receipt){
   if(navigation.currentAreaId!==lastAreaId)throw Error('Transition de zone non confirmée.');
   return null;
  }
  const portal=world.portals.find(p=>p.id===receipt.portalId&&p.enabled===true&&
    p.sourceAreaId===receipt.fromAreaId&&p.targetAreaId===receipt.toAreaId);
  if(!portal||receipt.toAreaId!==navigation.currentAreaId||typeof resolveArrival!=='function'||
    !resolveArrival(world,{currentAreaId:receipt.fromAreaId},portal))throw Error('Reçu de passage invalide.');
  if(lastAreaId!==receipt.fromAreaId&&lastAreaId!==receipt.toAreaId)throw Error('Transition de zone non confirmée.');
  // Native checkpoint validated spawn when the receipt was written. Later
  // ordinary movement preserves it, so do not compare the current XY to spawn.
  const result=owner.transact({store,kind:'confirmedArrival',eventId:receipt.requestId,now,navigation,
   arrival:{confirmed:true,sessionId,worldFingerprint,portalId:portal.id,fromAreaId:receipt.fromAreaId,toAreaId:receipt.toAreaId}});
  if(!result.ok&&!result.progression?.state?.eventIds?.includes(receipt.requestId))throw Error('Progression du passage non confirmée.');
  lastAreaId=receipt.toAreaId;
  return result.progression;
 }
 return Object.freeze({
  owner,worldFingerprint,
  read({store,data,navigation,now,resolveArrival}){
   assertIdentity(data);
   const progression=reconcileArrival({store,navigation,now,resolveArrival});
   return progression??owner.readConfirmed({store,now,eventId:'state:'+data.requestId});
  },
  pickup({store,data,navigation,sampleLevel,now}){
   const input=inputFor(data,navigation,sampleLevel,now);
   return owner.transact({store,...input,kind:'pickup',objectId:data.objectId});
  },
  command({store,data,navigation,sampleLevel,now}){
   const input=inputFor(data,navigation,sampleLevel,now);
   return owner.transact({store,...input,kind:'command',command:data.command});
  },
  arrival({store,data,navigation,now,resolveArrival}){
   assertIdentity(data);assertNavigation(navigation);
   const receipt=navigation.questArrival;
   if(!receipt||receipt.requestId!==data.requestId||receipt.fromAreaId!==data.fromAreaId||
     receipt.toAreaId!==data.toAreaId||receipt.portalId!==data.portalId)
    throw Error('Reçu de passage non confirmé.');
   return {ok:true,progression:reconcileArrival({store,navigation,now,resolveArrival}),effects:[]};
  }
 });
}

// Read-only inventory presentation: resolve the existing asset definition
// rather than creating duplicate loot definitions or media. Native catalog
// assets are supported now; personal asset resolvers can be injected by owner.
export function createAdventureQuestItemViewV1({definition,resolveDefinition,resolveAsset,baseUrl}){
 const byId=new Map((definition?.pickups??[]).map(p=>[p.itemId,p.objectDefinitionId]));
 const aliases=new Map((definition?.assetLabels??[]).map(a=>[a.definitionId,a.label]));
 return id=>{
  const definitionId=byId.get(id);
  if(!definitionId)return null;
  const item=resolveDefinition(definitionId);
  const asset=item?.visual?.assetId?resolveAsset(item.visual.assetId):null;
  let iconUrl=null;
  if(typeof asset?.path==='string'&&asset.path.startsWith('./assets/')){
   const url=new URL(asset.path,baseUrl),base=new URL('./assets/',baseUrl);
   if(url.origin===base.origin&&url.pathname.startsWith(base.pathname))iconUrl=url.href;
  }
  return Object.freeze({name:aliases.get(definitionId)??item?.label??definitionId,iconUrl});
 };
}
