import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

// combatRoot is the immutable release directory selected by the service.
export async function loadNativeMatchFactory(combatRoot,{createSpatialFrame=null}={}){
 if(createSpatialFrame!==null&&typeof createSpatialFrame!=='function')throw TypeError('Invalid server spatial frame factory');
 const load=file=>import(pathToFileURL(resolve(combatRoot,'src/core/combat',file+'.js')).href);
 const [{createCombatSession},{createCombatRuntime},{createRosterSession},{createBattleActorAiController,CAPTURE_AI_TACTICS_V1_DEFAULT}]=
  await Promise.all(['combat-session','combat-runtime','roster-session','battle-actor-ai-controller'].map(load));
 const {isSkillTargetAllowed}=await load('targeting');
 const {nearestBarrierSegmentContactV1,barrierContactAllowedForTrajectoryV1}=await load('combat-barrier-spatial-v1');
 const contract=file=>import(pathToFileURL(resolve(combatRoot,'src/contracts',file+'.js')).href);
 const [{normalizeCaptureGameOptionsV1,buildCaptureDodgeReactionSkillV1,captureDodgeActiveWindowMsV1},
  {normalizeCaptureCreatureDefensiveReactionV1,captureCreatureReactionActionIdV1}]=await Promise.all([
  contract('capture-game-options-v1'),contract('capture-creature-defensive-reaction-v1')]);

 const {normalizeCombatCommandDefinition,configureCombatRecallCommandsV1}=await contract('combat-command-definition');
 const {COMBAT_DISTANCES}=await contract('skill-definition');
 const switchDefinition=normalizeCombatCommandDefinition(JSON.parse(await readFile(resolve(combatRoot,'data/combat/commands/switch.command.json'),'utf8')));
 return function createMatch({source,challenger,defender,phase}){
  if(!challenger||!['ai','live'].includes(phase)||(phase==='live'&&(!defender||defender===challenger)))
   throw Error('Participants invalides');
  const local=source.battleFormat.localActorId;
  const enemy=source.battleFormat.teams['enemy-team'][0];
  if(!local||!enemy||local===enemy)throw Error('Format d’arène invalide');
  const session=createCombatSession({fighters:source.fighters,battleFormat:source.battleFormat,
   skillSpeedMultiplier:source.skillSpeedMultiplier});
  const options=normalizeCaptureGameOptionsV1(source.gameOptions);
  const switchCommand=configureCombatRecallCommandsV1({switch:switchDefinition},source.recallPreparationMs).switch;
  // The provider is installed by the trusted server, never by match commands.
  const spatial=createSpatialFrame?.({source})??null;
  if(spatial!==null&&typeof spatial.sampleBarrier!=='function')throw TypeError('Invalid server barrier sensor');
  function readBarrierContact(query){
   if(!spatial||query.sourceActorId===query.targetActorId)return null;
   const state=session.snapshot();
   const allowed=new Set((state.combatEntities??[]).filter(entity=>entity.kind==='barrier'&&entity.hp>0&&
    entity.protectedActorId===query.targetActorId&&entity.ownerActorId!==query.sourceActorId&&
    entity.interceptKinds.includes(query.kind)).map(entity=>entity.id));
   if(!allowed.size)return null;
   const sample=spatial.sampleBarrier({...query,state});
   if(!sample||!barrierContactAllowedForTrajectoryV1(sample.trajectoryMode)||!Array.isArray(sample.barriers))return null;
   return nearestBarrierSegmentContactV1({from:sample.from,to:sample.to,
    barriers:sample.barriers.filter(entry=>allowed.has(entry?.entityId))});
  }
  let time=0,tick=null,verdict=null,disposed=false;
  const pendingReserve=new Map();
  const runtime=createCombatRuntime({session,now:()=>time,
   setTimer:callback=>{tick=callback;return 1;},clearTimer:()=>{tick=null;},
   readBarrierContact,
   readMineSpatialContext:state=>spatial?.sampleMines?.(state)??null,
   readZoneSpatialContext:state=>spatial?.sampleZones?.(state)??null,
   onResolved(resolution){
    if(resolution.actionType==='command'&&resolution.commandKind==='switch'&&resolution.ok&&resolution.outcome==='completed')
     roster.applyCommandResolution(resolution.actorId,resolution);
    const intent=pendingReserve.get(resolution.actorId);
    if(intent&&resolution.actionType==='skill'&&resolution.skillId===intent.skill.id&&resolution.targetId===intent.targetId){
     pendingReserve.delete(resolution.actorId);
     if(resolution.ok&&resolution.outcome==='hit')roster.useSkillOnTarget({
      actorId:resolution.actorId,skill:intent.skill,targetRef:intent.targetRef,
      expectedActiveMemberId:intent.expectedActiveMemberId,completedResolution:resolution
     });
    }
    spatial?.sync?.(session.snapshot());
   },
   onInterrupted(result){pendingReserve.delete(result.action?.actorId);},
   onRelease({action}){
    if(phase==='ai'&&action.targetId===enemy&&action.actorId!==enemy)
     ensureController().observeRelease({action,elapsedMs:session.snapshot().elapsedMs});
   }
  });
  const roster=createRosterSession({combatSession:session,roster:source.roster,
   fighterConfigs:source.fighterConfigs,battleFormat:source.battleFormat,recallCooldownMs:options.recallCooldownMs,
   cancelActiveActionForForcedSwitch:actorId=>{pendingReserve.delete(actorId);runtime.cancelActionsForActor(actorId);}});
  const current=id=>roster.snapshot()[id].activeMemberId;
  const skills=id=>source.skillIdsByRosterMember?.[id]?.[current(id)]??source.skillIdsByActor[id];
  const legacySkill=buildCaptureDodgeReactionSkillV1(options);
  const actorFor=player=>player===challenger?local:phase==='live'&&player===defender?enemy:null;
  // A command identifies an equipped skill and a relative, permitted active
  // target. The original skill identifier remains valid for the default aim.
  function activeSkillCommands(actorId){
   const rival=actorId===local?enemy:local;
   const commands=new Map();
   for(const id of skills(actorId)){
    const skill=source.skills[id];
    if(!skill)continue;
    // Echo's effective target is resolved inside the native CombatSession,
    // from the actual received skill, not from its authored placeholder.
    if(skill.echoCopy){commands.set(id,{skill,targetId:rival});continue;}
    if(!(skill.targetLocations??['active']).includes('active'))continue;
    const allowed=targetId=>isSkillTargetAllowed({format:source.battleFormat,actorId,targetId,skill}).ok;
    const self=allowed(actorId),opponent=allowed(rival);
    if(opponent)commands.set(id,{skill,targetId:rival});
    if(self)commands.set(opponent?'arena:self:'+id:id,{skill,targetId:actorId});
   }
   return commands;
  }
  // Reserve permissions, cooldown and costs are checked by the native roster.
  // Wire identifiers are derived from existing skill and member identifiers.
  function reserveCommands(actorId){
   const commands=new Map();
   if(runtime.hasActiveActionFor(actorId))return commands;
   const teams=roster.snapshot();
   for(const id of skills(actorId)){
    const skill=source.skills[id];
    if(!skill?.targetLocations?.includes('reserve')||skill.echoCopy)continue;
    for(const teamId of [local,enemy]){
     for(const member of teams[teamId].members){
      if(member.id===teams[teamId].activeMemberId)continue;
      const targetRef={scope:'reserve',teamId,memberId:member.id};
      const staged=roster.prepareSkillOnTarget({actorId,targetRef,skill});
      if(!staged.ok)continue;
      const commandId='arena:reserve:'+encodeURIComponent(id)+':'+(actorId===teamId?'own':'enemy')+':'+encodeURIComponent(member.id);
      if(commandId.length<=200)commands.set(commandId,{skill,targetRef,staged});
     }
    }
   }
   return commands;
  }
  // Only expose neighboring distances, based on the current authoritative
  // state. Native preview and commit own energy, movement restrictions and
  // movement-triggered effects. This is the discrete Combat distance model,
  // not free movement or a geometry/collision claim.
  function movementCommands(actorId){
   const commands=new Map();
   const state=session.snapshot();
   if(runtime.hasActiveActionFor(actorId)||!(state.fighters[actorId]?.hp>0))return commands;
   const index=COMBAT_DISTANCES.indexOf(state.distance);
   for(const [id,delta] of [['arena:move:closer',-1],['arena:move:farther',1]]){
    const distance=COMBAT_DISTANCES[index+delta];
    if(distance&&session.previewMovement(actorId,distance).ok)commands.set(id,distance);
   }
   return commands;
  }
  // Only the native roster can permit a switch. Preparation and interruption
  // are owned by CombatRuntime; no actor is replaced before native completion.
  function switchCommands(actorId){
   const commands=new Map();
   if(runtime.hasActiveActionFor(actorId))return commands;
   for(const member of roster.snapshot()[actorId].members){
    if(!roster.previewSwitch(actorId,member.id).ok)continue;
    const command=normalizeCombatCommandDefinition({...switchCommand,
     effect:{...switchCommand.effect,rosterMemberId:member.id}});
    if(session.previewCommand({actorId,command}).ok)commands.set('arena:switch:'+member.id,command);
   }
   return commands;
  }
  // Resolve the current registered roster member's authored reaction; all
  // charge, activation and hit resolution still belong to Combat Runtime.
  function reactionFor(actorId){
   const team=source.roster.teams[actorId];
   const member=team.members.find(entry=>entry.id===current(actorId));
   if(!member)return null;
   const config=source.fighterConfigs[member.fighterConfigId];
   const personal=normalizeCaptureCreatureDefensiveReactionV1(config?.defensiveReaction);
   if(personal){
    if(personal.type==='none')return null;
    const actionId=captureCreatureReactionActionIdV1(member.creatureId,personal.type);
    const skill=personal.type==='dodge'?buildCaptureDodgeReactionSkillV1({...options,
     dodge:{enabled:true,maxCharges:personal.maxCharges,rechargeMs:personal.rechargeMs,
      activeWindowMs:personal.activeWindowMs}}):null;
    return {type:personal.type,skill,recharge:{actionId,maxCharges:personal.maxCharges,rechargeMs:personal.rechargeMs},
     activeWindowMs:personal.activeWindowMs};
   }
   return legacySkill?{type:'dodge',skill:legacySkill,recharge:{actionId:legacySkill.id,
    maxCharges:options.dodge.maxCharges,rechargeMs:options.dodge.rechargeMs},
    activeWindowMs:captureDodgeActiveWindowMsV1(options)}:null;
  }
  function reactionReady(actorId,reaction){
   if(!reaction||!(session.snapshot().fighters[actorId]?.hp>0)||runtime.hasActiveActionFor(actorId))return false;
   const availability=runtime.rechargeableActionAvailability({actorId,...reaction.recharge});
   const window=runtime.rechargeableReactionWindowStatus({actorId,recharge:reaction.recharge,
    activeWindowMs:reaction.activeWindowMs});
   return availability.charges>0&&!window.active;
  }
  for(const id of [local,enemy]){
   if(!current(id)||!skills(id)?.length||!(session.snapshot().fighters[id]?.hp>0))throw Error('Équipe invalide');
  }
  let controller=null,controlledMember=null,activeAiSkills=[];
  function ensureController(){
   const member=current(enemy);
   if(!controller||member!==controlledMember){
    // The native AI scores active skills. Reserve-only skills must NEVER be
    // resolved against an active slot: the explicit roster transaction owns them.
    const all=skills(enemy);
    activeAiSkills=all.filter(id=>source.skills[id]?.echoCopy||
     (source.skills[id]?.targetLocations??['active']).includes('active'));
    controller=createBattleActorAiController({session,runtime,actorId:enemy,
     targetIds:[local],skillIds:activeAiSkills.length?activeAiSkills:all,skillsById:source.skills,
     tactics:CAPTURE_AI_TACTICS_V1_DEFAULT,dodge:reactionFor(enemy)});
    controlledMember=member;
   }
   return controller;
  }
  function startReserve(actorId,{skill,targetRef,staged}){
   const intent={skill,targetRef,targetId:staged.targetId,expectedActiveMemberId:staged.expectedActiveMemberId};
   pendingReserve.set(actorId,intent);
   const result=runtime.startSkill({actorId,targetId:staged.targetId,skill:staged.skill});
   if(!result.ok&&pendingReserve.get(actorId)===intent)pendingReserve.delete(actorId);
   return result.ok;
  }
  function defend(){
   const ai=ensureController();
   const reaction=ai.maybeDodge({elapsedMs:session.snapshot().elapsedMs});
   if(reaction.status==='dodged'||reaction.status==='defended')return;
   if(runtime.hasActiveActionFor(enemy)){
    if(activeAiSkills.length)ai.takeTurn();
    return;
   }
   // Explicit bench targeting is a selection policy, not a second resolver.
   // Native previews reject unavailable members, costs, cooldown and relations.
   const teams=roster.snapshot();
   for(const command of reserveCommands(enemy).values()){
    if(command.skill.effects?.some(effect=>effect.kind==='ally_reserve_relay')){
     const member=teams[command.targetRef.teamId].members.find(entry=>entry.id===command.targetRef.memberId);
     if(!member||member.hp>=member.maxHp)continue;
    }
    if(startReserve(enemy,command))return;
   }
   if(activeAiSkills.length)ai.takeTurn();
  }
  function settle(){
   const eliminated=new Set();
   for(const id of [local,enemy]){
    if(session.snapshot().fighters[id].hp>0)continue;
    pendingReserve.delete(id);
    runtime.cancelActionsForActor(id);
    const result=roster.replaceKnockedOut(id);
    if(!result.ok)throw Error('Remplacement impossible');
    if(result.outcome==='team_defeated')eliminated.add(id);
   }
   if(eliminated.size){
    verdict=eliminated.has(local)?'lost':'won';
    runtime.dispose();
   }
  }
  runtime.start();
  return Object.freeze({
   // Only the worker advances the clock. Participants submit skill identifiers.
   step(){
    if(disposed||verdict)return verdict;
    time+=50;
    tick();
    settle();
    if(!verdict&&phase==='ai'){defend();settle();}
    return verdict;
   },
   useSkill(player,skillId){
    if(disposed||verdict)throw Error('Combat terminé');
    const actorId=actorFor(player);
    if(!actorId)throw Error('Participant interdit');
    const reaction=reactionFor(actorId);
    if(reaction&&skillId===reaction.recharge.actionId){
     const result=runtime.activateRechargeableReaction(reaction.skill,{actorId,
      recharge:reaction.recharge,activeWindowMs:reaction.activeWindowMs});
     settle();
     return result.ok;
    }
    if(skillId.startsWith('arena:move:')){
     const distance=movementCommands(actorId).get(skillId);
     if(!distance)throw Error('Déplacement indisponible');
     const result=session.move(actorId,distance);
     if(result.ok)spatial?.onMovement?.({actorId,result});
     settle();
     return result.ok;
    }
    if(skillId.startsWith('arena:switch:')){
     const command=switchCommands(actorId).get(skillId);
     if(!command)throw Error('Compétence indisponible');
     const result=runtime.startCommand({actorId,command});
     settle();
     return result.ok;
    }
    if(skillId.startsWith('arena:reserve:')){
     const command=reserveCommands(actorId).get(skillId);
     if(!command)throw Error('Compétence indisponible');
     const started=startReserve(actorId,command);
     settle();
     return started;
    }
    const command=activeSkillCommands(actorId).get(skillId);
    if(!command)throw Error('Compétence indisponible');
    const result=runtime.startSkill({actorId,...command});
    settle();
    return result.ok;
   },
   actions(player){
    if(disposed||verdict)return [];
    const actorId=actorFor(player);
    if(!actorId)return [];
    const reaction=reactionFor(actorId);
    return [...activeSkillCommands(actorId).keys(),...reserveCommands(actorId).keys(),...switchCommands(actorId).keys(),...movementCommands(actorId).keys(),...(reactionReady(actorId,reaction)?[reaction.recharge.actionId]:[])];
   },
   snapshot:()=>({time,verdict,sides:{challenger:local,defender:enemy},roster:roster.snapshot(),spatial:spatial?.snapshot?.()??null,combat:session.snapshot()}),
   dispose(){if(disposed)return;disposed=true;try{runtime.dispose();}finally{spatial?.dispose?.();}}
  });
 };
}
