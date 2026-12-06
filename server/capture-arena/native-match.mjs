import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// combatRoot is the immutable release directory selected by the service.
export async function loadNativeMatchFactory(combatRoot){
 const load=file=>import(pathToFileURL(resolve(combatRoot,'src/core/combat',file+'.js')).href);
 const [{createCombatSession},{createCombatRuntime},{createRosterSession},{createBattleActorAiController}]=
  await Promise.all(['combat-session','combat-runtime','roster-session','battle-actor-ai-controller'].map(load));

 return function createMatch({source,challenger,defender,phase}){
  if(!challenger||!['ai','live'].includes(phase)||(phase==='live'&&(!defender||defender===challenger)))
   throw Error('Participants invalides');
  const local=source.battleFormat.localActorId;
  const enemy=source.battleFormat.teams['enemy-team'][0];
  if(!local||!enemy||local===enemy)throw Error('Format d’arène invalide');
  const session=createCombatSession({fighters:source.fighters,battleFormat:source.battleFormat,
   skillSpeedMultiplier:source.skillSpeedMultiplier});
  let time=0,tick=null,verdict=null,disposed=false;
  const runtime=createCombatRuntime({session,now:()=>time,
   setTimer:callback=>{tick=callback;return 1;},clearTimer:()=>{tick=null;}});
  const roster=createRosterSession({combatSession:session,roster:source.roster,
   fighterConfigs:source.fighterConfigs,battleFormat:source.battleFormat,
   cancelActiveActionForForcedSwitch:actorId=>runtime.cancelActionsForActor(actorId)});
  const current=id=>roster.snapshot()[id].activeMemberId;
  const skills=id=>source.skillIdsByRosterMember?.[id]?.[current(id)]??source.skillIdsByActor[id];
  for(const id of [local,enemy]){
   if(!current(id)||!skills(id)?.length||!(session.snapshot().fighters[id]?.hp>0))throw Error('Équipe invalide');
  }
  let controller=null,controlledMember=null;
  function defend(){
   const member=current(enemy);
   if(member!==controlledMember){
    controller=createBattleActorAiController({session,runtime,actorId:enemy,
     targetIds:[local],skillIds:skills(enemy),skillsById:source.skills});
    controlledMember=member;
   }
   controller.takeTurn();
  }
  function settle(){
   const eliminated=new Set();
   for(const id of [local,enemy]){
    if(session.snapshot().fighters[id].hp>0)continue;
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
    const actorId=player===challenger?local:phase==='live'&&player===defender?enemy:null;
    if(!actorId)throw Error('Participant interdit');
    if(!skills(actorId).includes(skillId))throw Error('Compétence indisponible');
    const skill=source.skills[skillId];
    const result=runtime.startSkill({actorId,targetId:actorId===local?enemy:local,skill});
    settle();
    return result.ok;
   },
   actions(player){
    if(disposed||verdict)return [];
    const actorId=player===challenger?local:phase==='live'&&player===defender?enemy:null;
    return actorId?[...skills(actorId)]:[];
   },
   snapshot:()=>({time,verdict,roster:roster.snapshot(),combat:session.snapshot()}),
   dispose(){disposed=true;runtime.dispose();}
  });
 };
}
