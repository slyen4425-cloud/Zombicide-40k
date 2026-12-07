import {normalizeAdventureTrainerRewardV1} from './adventure-contract-v1.mjs';
// Capture owns the title for this local AdventureSession. The canonical world
// supplies the placement; only an already validated Combat result opens a claim.
function sameArena(a,b) {
 return a.worldId===b.worldId && a.areaId===b.areaId && a.buildingId===b.buildingId;
}

export function recordArenaVictory(session,world,envelope) {
 if(!world || world.id!==session.world.mapRef || session.status!=='playing' ||
    envelope.result.outcome!=='victory' || envelope.snapshot.source!=='npc-trainer') return session;
 const {areaId:interiorId,trainerActorId}=envelope.snapshot.context;
 const placements=[];
 for(const area of world.areas){
  for(const building of area.objects??[]){
   const declaration=building.overrides?.championArena;
   if(declaration?.interiorId!==interiorId || declaration.guardianId!==trainerActorId) continue;
   if(!world.portals?.some(portal=>portal.enabled && portal.sourceAreaId===area.id &&
      portal.targetAreaId===interiorId && portal.trigger?.kind==='object-anchor' &&
      portal.trigger.objectId===building.id)) continue;
   const interval=declaration.rewardIntervalMinutes;
   const reward=envelope.snapshot.context.trainerReward;
   const periodic=Number.isSafeInteger(interval)&&interval>0&&reward?
    {rewardIntervalMinutes:interval,reward:normalizeAdventureTrainerRewardV1(reward)}:{};
   placements.push({...periodic,worldId:world.id,areaId:area.id,buildingId:building.id,
    protectionMinutes:declaration.protectionMinutes});
  }
 }
 if(placements.length!==1) return session;
 const arena=placements[0],titles=session.arenaTitles??[];
 if(titles.some(title=>sameArena(title,arena))) return session;
 const victoryKey=envelope.snapshot.encounterId+':'+envelope.snapshot.returnToken;
 return {...session,arenaTitles:[...titles,{...arena,victoryKey}]};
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

export function arenaRewardPeriods(title,now){
 if(!title.champion||!title.reward||!title.rewardIntervalMinutes)return 0;
 const completed=Math.floor((now-title.champion.acquiredAt)/(title.rewardIntervalMinutes*60000));
 return Math.max(0,completed-(title.champion.rewardPeriodsClaimed??0));
}

export function creditArenaReward(state,reward,periods,bestiaryCards){
 const grant=normalizeAdventureTrainerRewardV1(reward);
 if(!Number.isSafeInteger(periods)||periods<1)throw Error('Nombre de périodes invalide.');
 const add=(balance,quantity)=>{
  const total=balance+periods*quantity;
  if(!Number.isSafeInteger(total))throw Error('Capacité de l’inventaire dépassée.');
  return total;
 };
 const items={...state.inventory.items};
 const known=new Set(state.rules.loot.items.map(item=>item.id));
 for(const {itemId,quantity} of grant.items){
  const valid=itemId.startsWith('fragment:')?
   state.rules.fragmentRecruitment?.enabled&&bestiaryCards.some(card=>card.id===itemId.slice(9)):
   known.has(itemId);
  if(!valid)throw Error('Objet indisponible dans cette aventure : '+itemId);
  items[itemId]=add(Object.hasOwn(items,itemId)?items[itemId]:0,quantity);
 }
 return {...state.inventory,currency:add(state.inventory.currency,grant.currency),items};
}

export function collectSoloArenaReward({store,sessionId,worldId,areaId,buildingId,now,bestiaryCards}){
 const state=store.load();
 if(state?.status!=='playing'||state.sessionId!==sessionId||state.world.mapRef!==worldId)
  throw Error('La partie ou le monde a changé.');
 const title=state.arenaTitles?.find(entry=>sameArena(entry,{worldId,areaId,buildingId}));
 if(title?.champion?.sessionId!==sessionId)throw Error('Titre indisponible.');
 const periods=arenaRewardPeriods(title,now);
 if(!periods)return 0;
 const inventory=creditArenaReward(state,title.reward,periods,bestiaryCards);
 const claimed=(title.champion.rewardPeriodsClaimed??0)+periods;
 store.save({...state,inventory,updatedAt:new Date(now).toISOString(),
  arenaTitles:state.arenaTitles.map(entry=>entry===title?
   {...title,champion:{...title.champion,rewardPeriodsClaimed:claimed}}:entry)});
 return periods;
}
