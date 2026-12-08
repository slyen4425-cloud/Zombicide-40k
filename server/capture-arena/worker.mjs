import {setTimeout as delay} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {loadRegisteredMatchFactory} from './guardian-match.mjs';
import {loadArenaReferenceSceneFactory} from './reference-scene.mjs';

export function createArenaRpc({url,key,fetcher=fetch}){
 const base=new URL('/rest/v1/rpc/',url);
 return async function rpc(operation,args){
  const response=await fetcher(new URL('gensrpg_capture_arena_'+operation,base),{
   method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify(args),signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)throw Error('RPC '+operation+' HTTP '+response.status);
  const body=await response.text();
  return body?JSON.parse(body):null;
 };
}

export function projectArenaDisplay(game,context){
 const state=game.snapshot();
 const actions={[context.challenger]:game.actions(context.challenger)};
 if(context.phase==='live')actions[context.defender]=game.actions(context.defender);
 return {
    time:state.time,combatSha:context.combatSha,distance:state.combat.distance,spatial:state.spatial??null,
    mines:(state.combat.scheduledEffects??[]).filter(record=>record.visualCue==='ground_mine').map(({id,sourceActorId,targetActorId,sourceSkillId,scheduledAtMs,dueAtMs})=>({id,sourceActorId,targetActorId,sourceSkillId,scheduledAtMs,dueAtMs})),
    zones:(state.combat.persistentZones??[]).map(({id,skillId,sourceActorId,targetId,radius,appliedAtMs,expiresAtMs})=>({id,skillId,sourceActorId,targetId,radius,appliedAtMs,expiresAtMs})),
    entities:(state.combat.combatEntities??[]).map(({id,kind,protectedActorId,hp,maxHp,label})=>({id,kind,protectedActorId,hp,maxHp,label})),
    actions,sides:state.sides,roster:Object.fromEntries(Object.entries(state.roster??{}).map(([id,team])=>[id,{
     activeMemberId:team.activeMemberId,voluntarySwitchCooldownRemainingMs:team.voluntarySwitchCooldownRemainingMs,
     members:team.members.map(({id,creatureId,displayName,hp,maxHp})=>({id,creatureId,displayName,hp,maxHp}))
    }])),fighters:Object.fromEntries(Object.entries(state.combat.fighters)
     .map(([id,f])=>[id,{hp:f.hp,maxHp:f.maxHp,energy:f.energy,maxEnergy:f.maxEnergy}]))
   };
}

export async function arbitrate({ticket,createMatch,rpc,signal,now=()=>performance.now(),wait=delay}){
 const {context,lease}=ticket;
 const identity={p_challenge:context.challengeId,p_lease:lease};
 let game,consumed=0,started=false,clock=now();
 try{
  game=createMatch(context);
  while(!signal?.aborted){
   const commands=await rpc('exchange',{...identity,p_consumed:consumed,p_display:projectArenaDisplay(game,context)});
   for(const command of commands){
    if(command.seq<=consumed)continue;
    if(game.actions(command.player).includes(command.skill)){
     game.useSkill(command.player,command.skill);
     if(!started){clock=now();started=true;}
    }
    consumed=command.seq;
   }
   const until=now();
   while(started&&clock+50<=until&&!game.snapshot().verdict){clock+=50;game.step();}
   const verdict=game.snapshot().verdict;
   if(verdict){
    await rpc('finish_match',{...identity,p_verdict:verdict});
    return verdict;
   }
   await wait(150,undefined,{signal});
  }
 }finally{game?.dispose();}
}

// Each lane owns one leased native match; the database remains the single
// authority for assignment and verdict. No match state is shared between lanes.
export async function runWorker({rpc,createMatch,combatSha,signal,concurrency=4}){
 if(!Number.isSafeInteger(concurrency)||concurrency<1||concurrency>16)
  throw RangeError('Capacité de concurrence invalide (1 à 16)');
 async function expire(ticket){
  try{await rpc('finish_match',{p_challenge:ticket.context.challengeId,p_lease:ticket.lease,p_verdict:'expired'});}
  catch{/* A lost lease expires on the next pickup. */}
 }
 async function pause(){
  try{await delay(1000,undefined,{signal});}
  catch(error){if(!signal.aborted)throw error;}
 }
 async function lane(){
  while(!signal.aborted){
   let ticket;
   try{
    ticket=await rpc('take_match',{p_sha:combatSha});
    if(!ticket){await pause();continue;}
    const verdict=await arbitrate({ticket,createMatch,rpc,signal});
    // An interrupted in-memory match cannot be resumed by another process.
    if(!verdict)await expire(ticket);
   }catch(error){
    if(ticket)await expire(ticket);
    if(signal.aborted)return;
    console.error(error.message);
    await pause();
   }
  }
 }
 await Promise.all(Array.from({length:concurrency},()=>lane()));
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,ARENA_RUNTIME_ROOT:root}=process.env;
 if(!url||!key||!root)throw Error('Configuration du service d’arbitrage incomplète');
 const manifest=JSON.parse(await readFile(resolve(root,'manifest.json'),'utf8'));
 const spatialMode=process.env.ARENA_SPATIAL_MODE??'disabled';
 if(!['disabled','reference-v1'].includes(spatialMode))throw Error('Mode spatial serveur inconnu');
 const combatRoot=resolve(root,'combat');
 const createSpatialFrame=spatialMode==='reference-v1'?await loadArenaReferenceSceneFactory(combatRoot):null;
 const createMatch=await loadRegisteredMatchFactory({combatRoot,
  encounterBundle:resolve(root,'encounter-bundle.json'),combatSha:manifest.combatSha,createSpatialFrame});
 const stop=new AbortController();
 process.once('SIGTERM',()=>stop.abort());
 process.once('SIGINT',()=>stop.abort());
 await runWorker({rpc:createArenaRpc({url,key}),createMatch,combatSha:manifest.combatSha,signal:stop.signal,
  concurrency:process.env.ARENA_WORKER_CONCURRENCY===undefined?4:Number(process.env.ARENA_WORKER_CONCURRENCY)});
}
