import {applyAdventureObjectInteractionV1} from './adventure-contract-v1.mjs';
import {ADVENTURE_QUEST_SCHEMAS_V1 as questSchemas} from './adventure-quest-bridge-v1.mjs';
// Only the authenticated frame supplies placement identity. The parent uses
// the frozen revision and its already-committed native navigation checkpoint.
export function resolveAdventureObjectInteractionV1({world,navigation,areaId,objectId,sampleLevel}={}){
 if(!world||navigation?.worldId!==world.id||navigation.currentAreaId!==areaId)
  throw Error('Zone de partie incompatible');
 const area=world.areas.find(a=>a.id===areaId),placement=area?.objects?.find(o=>o.id===objectId);
 const i=placement?.overrides?.interaction,t=placement?.transform;
 if(!i?.enabled||!t||!Number.isFinite(i.radius)||i.radius<16||i.radius>240)throw Error('Objet non activable');
 if(!Number.isFinite(navigation.x)||!Number.isFinite(navigation.y)||Math.hypot(t.x-navigation.x,t.y-navigation.y)>i.radius)
  throw Error('Objet trop éloigné');
 const level=sampleLevel(area,navigation.x,navigation.y);
 if(!Number.isFinite(level)||sampleLevel(area,t.x,t.y)!==level)throw Error('Objet sur un autre niveau');
 return placement;
}
export function commitAdventureObjectInteractionV1({store,world,navigation,areaId,objectId,sampleLevel,sessionId,now}={}){
 const state=store.load();
 if(state?.sessionId!==sessionId||state.status!=='playing'||state.world.mapRef!==world?.id||navigation?.sessionId!==sessionId)
  throw Error('Partie incompatible');
 const placement=resolveAdventureObjectInteractionV1({world,navigation,areaId,objectId,sampleLevel});
 const result=applyAdventureObjectInteractionV1({session:state,areaId,placement,now});
 if(result.session!==state)store.save(result.session);
 const stored=store.load();
 if(stored?.sessionId!==sessionId||placement.overrides.interaction.once&&!stored.objectInteractions?.some(e=>e.areaId===areaId&&e.objectId===objectId)||
   placement.overrides.interaction.action==='rest'&&[stored.party.active,...(stored.party.reserve??[])].some(member=>member&&member.hp!==null))
  throw Error('Enregistrement non confirmé');
 return Object.freeze({applied:result.applied,committed:result.applied&&placement.overrides.interaction.once,receipt:result.receipt,currencyLabel:stored.rules.economy?.currency.plural??'pièces',
  message:result.applied?result.message:'Objet déjà utilisé.',
  reward:result.applied?result.reward:null,consumed:stored.objectInteractions??[]});
}
export function installAdventureObjectInteractionV1({window,frame,context,store,readNavigation,sampleLevel,hasPendingCombat,afterSave,resolveArrival,afterQuestReward}){
 const request='gensrpg.exploration.object-interaction.request.v1',stateRequest='gensrpg.exploration.object-interaction.state.request.v1';
 const reply='gensrpg.capture.v2.object-interaction.response.v1';
 const onMessage=async event=>{
  const data=event.data,active=context();
  if(event.origin!==window.location.origin||event.source!==frame.contentWindow||frame.hidden||!active||
     ![request,stateRequest,questSchemas.command,questSchemas.arrival].includes(data?.schema)||data.sessionId!==active.sessionId||
     typeof data.requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(data.requestId))return;
  const send=payload=>{if(context()===active&&!frame.hidden)frame.contentWindow?.postMessage({schema:data.schema===questSchemas.command||data.schema===questSchemas.arrival?questSchemas.reply:reply,requestId:data.requestId,sessionId:active.sessionId,...payload},window.location.origin);};
  try{
   if(!window.navigator.locks?.request)throw Error('Verrou de sauvegarde indisponible');
   await window.navigator.locks.request('gensrpg.capture.v2.adventure-combat:'+active.sessionId,()=>{
    if(context()!==active||frame.hidden)throw Error('Partie modifiée');
    const current=store();const saved=current.load();
    if(saved?.sessionId!==active.sessionId||saved.status!=='playing')throw Error('Partie inactive');
    const quest=active.questBridge,now=Date.now();
    if(data.schema===stateRequest){
     if(data.questProgression===true){
      if(!quest)throw Error('Progression indisponible dans cette partie.');
      if(hasPendingCombat(active.sessionId))throw Error('Combat en cours');
      const progression=quest.read({store:current,data,now,navigation:readNavigation(active),resolveArrival});
      send({ok:true,consumed:current.load().objectInteractions??[],progression});return;
     }
     send({ok:true,consumed:saved.objectInteractions??[]});return;
    }
    if(hasPendingCombat(active.sessionId))throw Error('Combat en cours');
    if(data.schema===questSchemas.command||data.schema===questSchemas.arrival||data.action==='pickup'){
     if(!quest)throw Error('Progression indisponible dans cette partie.');
     const input={store:current,data,navigation:readNavigation(active),sampleLevel,now};
     const result=data.schema===questSchemas.command?quest.command(input):
      data.schema===questSchemas.arrival?quest.arrival({...input,resolveArrival}):quest.pickup(input);
     // Recruitable heroes join the team inside the SAME save lock as the reward.
     let recruited=[];
     if(result.ok&&typeof afterQuestReward==='function'){
      try{recruited=afterQuestReward({store:current,effects:result.effects??[]})??[];}
      catch(error){console.error('Recrue de quête',error);}
     }
     const stored=current.load(),pickup=data.action==='pickup';
     const itemRewards=pickup&&result.ok?result.effects.filter(e=>e.kind==='grantPickup').flatMap(e=>e.items):[];
     send({ok:result.ok,progression:result.progression,consumed:stored.objectInteractions??[],
      ...(result.ok?{committed:true,applied:true,...(pickup?{
       receipt:{areaId:data.areaId,objectId:data.objectId},message:'Objet récupéré.',
       reward:{currency:0,items:itemRewards}
      }:{})}:{error:result.reason,message:result.reason==='blocked'?'Les conditions ne sont pas remplies.':'Action indisponible.'})});
     if(result.ok)try{afterSave?.({recruited});}catch(error){console.error('Actualisation après quête',error);}
     return;
    }
    const result=commitAdventureObjectInteractionV1({store:current,world:active.world,navigation:readNavigation(active),areaId:data.areaId,objectId:data.objectId,sampleLevel,sessionId:active.sessionId,now:new Date().toISOString()});
    send({ok:true,...result});
    // Future quests subscribe to the official owner after confirmed Core
    // persistence, not to a speculative click or a Tester simulation.
    if(result.committed)try{
     window.dispatchEvent(new window.CustomEvent('gensrpg.capture.v2.object-interaction.committed.v1',{detail:Object.freeze({sessionId:active.sessionId,worldId:active.world.id,...result.receipt})}));
    }catch(error){console.error('Notification interaction enregistrée',error);}
    if(result.applied)try{afterSave?.();}catch(error){console.error('Actualisation après interaction',error);}
   });
  }catch(error){send({ok:false,error:String(error.message).slice(0,240)});}
 };
 window.addEventListener('message',onMessage);
 return Object.freeze({dispose:()=>window.removeEventListener('message',onMessage)});
}
