// Capture owns the title for this local AdventureSession. The canonical world
// supplies the placement; only an already validated Combat result opens a claim.
function sameArena(a,b) {
 return a.worldId===b.worldId && a.areaId===b.areaId && a.buildingId===b.buildingId;
}

function arenaPlacements(world,interiorId,trainerActorId) {
 const placements=[];
 for(const area of world.areas){
  for(const building of area.objects??[]){
   const declaration=building.overrides?.championArena;
   if(declaration?.interiorId!==interiorId || declaration.guardianId!==trainerActorId) continue;
   if(!world.portals?.some(portal=>portal.enabled && portal.sourceAreaId===area.id &&
      portal.targetAreaId===interiorId && portal.trigger?.kind==='object-anchor' &&
      portal.trigger.objectId===building.id)) continue;
   placements.push({worldId:world.id,areaId:area.id,buildingId:building.id,
    protectionMinutes:declaration.protectionMinutes});
  }
 }
 return placements;
}

export function recordArenaVictory(session,world,envelope) {
 if(!world || world.id!==session.world.mapRef || session.status!=='playing' ||
    envelope.result.outcome!=='victory' || envelope.snapshot.source!=='npc-trainer' ||
    envelope.snapshot.context?.arenaChampionChallenge===true) return session;
 const {areaId:interiorId,trainerActorId}=envelope.snapshot.context;
 const placements=arenaPlacements(world,interiorId,trainerActorId);
 if(placements.length!==1) return session;
 const arena=placements[0],titles=session.arenaTitles??[];
 if(titles.some(title=>sameArena(title,arena))) return session;
 const victoryKey=envelope.snapshot.encounterId+':'+envelope.snapshot.returnToken;
 return {...session,arenaTitles:[...titles,{...arena,victoryKey}]};
}

// Solo: the saved defense, with the current level of each creature still in the team.
export function arenaChampionOpponentsV1(session,title) {
 const party=[session.party?.active,...(session.party?.reserve??[])].filter(Boolean);
 return title.champion.defense.map(entry=>({creatureId:entry.speciesId,
  level:party.find(member=>member.instanceId===entry.instanceId)?.level??entry.level}));
}

// Arenas this solo game holds, as Exploration needs them to show the own hero.
export function heldArenaChampionsV1(session,worldId) {
 return (session.arenaTitles??[]).filter(title=>title.worldId===worldId &&
   title.champion?.sessionId===session.sessionId && title.champion.defense?.length)
  .map(title=>({areaId:title.areaId,buildingId:title.buildingId,
   opponents:arenaChampionOpponentsV1(session,title)}));
}

// A rematch against the own title: same authored placement, held title, saved defense.
export function assertOwnArenaChampionChallengeV1(session,world,snapshot) {
 if(!world || world.id!==session.world?.mapRef)
  throw new Error('Le défi de ton propre titre n’existe qu’en partie solo.');
 if(snapshot?.source!=='npc-trainer') throw new Error('Défi de champion invalide.');
 const placements=arenaPlacements(world,snapshot.context?.areaId,snapshot.context?.trainerActorId);
 if(placements.length!==1) throw new Error('Cette arène n’existe plus dans ce monde.');
 const title=(session.arenaTitles??[]).find(entry=>sameArena(entry,placements[0]));
 if(!title?.champion || title.champion.sessionId!==session.sessionId)
  throw new Error('Tu ne détiens pas le titre de cette arène.');
 const expected=arenaChampionOpponentsV1(session,title);
 const opponents=snapshot.opponents??[];
 if(opponents.length!==expected.length || opponents.some((member,index)=>member?.creatureId!==expected[index].creatureId))
  throw new Error('L’équipe du champion ne correspond plus à ta défense enregistrée.');
 return title;
}

export function arenaProtectionRemaining(title,now) {
 return Math.max(0,(title.champion?.protectedUntil??0)-now);
}

export function confirmArenaDefense({store,sessionId,worldId,areaId,buildingId,victoryKey,instanceIds,now}) {
 const state=store.load();
 if(!state || state.status!=='playing' || state.sessionId!==sessionId || state.world.mapRef!==worldId)
  throw new Error('La partie ou le monde a changé.');
 const titles=state.arenaTitles??[];
 const title=titles.find(entry=>sameArena(entry,{worldId,areaId,buildingId}));
 if(!title || !victoryKey || title.victoryKey!==victoryKey || !state.processedEncounterKeys.includes(victoryKey))
  throw new Error('Cette victoire ne permet plus de prendre le titre.');
 const defense=selectedDefense(state,instanceIds);
 const protectedUntil=now+title.protectionMinutes*60000;
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(protectedUntil)||protectedUntil<now)
  throw new RangeError('Échéance de protection invalide.');
 const {victoryKey:claimed,...arena}=title;
 const updated={...arena,champion:{sessionId,defense,acquiredAt:now,protectedUntil}};
 store.save({...state,arenaTitles:titles.map(entry=>entry===title?updated:entry),updatedAt:new Date(now).toISOString()});
 return updated;
}

function selectedDefense(state,instanceIds) {
 const party=[state.party.active,...(state.party.reserve??[])].filter(Boolean);
 if(!Array.isArray(instanceIds) || !instanceIds.length || instanceIds.length>party.length ||
    new Set(instanceIds).size!==instanceIds.length) throw new Error('Choisis une équipe de défense valide.');
 return instanceIds.map(id=>{
  const member=party.find(entry=>entry.instanceId===id);
  if(!member)throw new Error('Cette créature ne fait plus partie de ton équipe.');
  return {instanceId:id,speciesId:member.speciesId,level:member.level};
 });
}

export function updateArenaDefense({store,sessionId,worldId,areaId,buildingId,instanceIds,now}) {
 const state=store.load();
 if(state?.status!=='playing'||state.sessionId!==sessionId||state.world.mapRef!==worldId)
  throw new Error('La partie ou le monde a changé.');
 const title=state.arenaTitles?.find(entry=>sameArena(entry,{worldId,areaId,buildingId}));
 if(!title?.champion || title.champion.sessionId!==sessionId)throw new Error('Le titre a changé de détenteur.');
 const defense=selectedDefense(state,instanceIds);
 const updated={...title,champion:{...title.champion,defense}};
 store.save({...state,updatedAt:new Date(now).toISOString(),
  arenaTitles:state.arenaTitles.map(entry=>entry===title?updated:entry)});
 return updated;
}
