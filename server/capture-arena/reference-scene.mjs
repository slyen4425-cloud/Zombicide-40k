import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// A deterministic reference scene for isolated server recipes. This uses the
// existing discrete distance presenter and wall projections, NOT sprite alpha
// masks or a second damage engine. No client coordinates are accepted.
export async function loadArenaReferenceSceneFactory(combatRoot){
 const load=file=>import(pathToFileURL(resolve(combatRoot,'src/adapters/renderer',file+'.js')).href);
 const [{createDomDistancePresenter},{
  projectCombatArenaBarrierVisualSizeV1,resolveCombatArenaBarrierPlacementForSideV1,
  projectCombatArenaBarrierXForSideV1
 }]=await Promise.all([load('dom-distance-presenter'),load('combat-entity-overlay-v1')]);
 const width=1280,height=576,authorScale=1;
 return function createSpatialFrame({source}){
  const local=source.battleFormat.localActorId,enemy=source.battleFormat.teams['enemy-team'][0];
  const slotFor=id=>id===local?'player':id===enemy?'opponent':null;
  // The presenter's existing pure snapshot is the layout owner. Its style
  // sink is deliberately not a browser or an independently authored layout.
  const sink=()=>({style:{setProperty(){}}});
  const presenter=createDomDistancePresenter({fighters:{player:sink(),opponent:sink()}});
  function actorBoxes(){
   const p=presenter.snapshot();
   // Reference viewport uses the standalone demo's 22rem/18rem containers
   // at a 16px root size. These are container bounds, not alpha-mask bounds.
   return Object.fromEntries([[local,'player',352],[enemy,'opponent',288]].map(([id,slot,base])=>{
    const scale=p[slot+'Scale'],size=base*scale;
    return [id,{x:p[slot]*width,y:p[slot+'Y']*height,width:size,height:size}];
   }));
  }
  function wallRect(entity,actors){
   const owner=actors[entity.protectedActorId];
   if(!owner)return null;
   const opponent=entity.protectedActorId===enemy;
   const placement=resolveCombatArenaBarrierPlacementForSideV1(entity,opponent);
   const size=projectCombatArenaBarrierVisualSizeV1(entity,authorScale,opponent);
   let x,y;
   if(placement.placementMode==='arena'){
    const pct=placement.explicitOpponentArenaX?placement.arenaXPct:
     projectCombatArenaBarrierXForSideV1({authoredXPct:placement.arenaXPct,ownerCenterXPct:100*owner.x/width,
      opponentSide:opponent,visualWidthPct:100*size.width/width});
    x=width*pct/100;y=height*placement.arenaYPct/100;
   }else{
    const rival=actors[opponent?local:enemy];
    const facing=rival.x>=owner.x?1:-1;
    const side=placement.placementMode==='behind'?-facing:facing;
    x=owner.x+side*(owner.width*.6+placement.offsetForwardPx*authorScale);
    y=owner.y-placement.offsetUpPx*authorScale;
   }
   return {left:x-size.width/2,top:y-size.height/2,width:size.width,height:size.height};
  }
  function snapshot(){return {mode:'reference-v1',width,height,actors:actorBoxes()};}
  return Object.freeze({
   onMovement({actorId,result}){
    const actorSlot=slotFor(actorId);
    if(actorSlot&&result?.ok&&result.outcome==='moved')presenter.presentMovement({result,actorSlot});
   },
   sampleBarrier({state,sourceActorId,targetActorId,skillId,kind}){
    const actors=actorBoxes(),from=actors[sourceActorId],to=actors[targetActorId];
    if(!from||!to||sourceActorId===targetActorId)return null;
    const skill=source.skills[skillId];
    if(!skill||['aerial','teleport','burrow'].includes(skill.approachMode))return null;
    const trajectoryMode=source.skillPresentations?.[skillId]?.visual?.travel?.trajectoryMode??'direct';
    // Curved / targeted / multi-projectile paths require the real spatial
    // renderer. Do not fabricate a straight hit for them.
    if(!['direct','linear'].includes(trajectoryMode)||
      (kind==='projectile'&&skill.projectileTargeting&&skill.projectileTargeting!=='direct'))return null;
    return {from:{x:from.x,y:from.y},to:{x:to.x,y:to.y},trajectoryMode,
     barriers:(state.combatEntities??[]).filter(e=>e.kind==='barrier'&&e.hp>0)
      .map(e=>({entityId:e.id,rect:wallRect(e,actors)})).filter(e=>e.rect)};
   },
   snapshot,
   dispose(){}
  });
 };
}
