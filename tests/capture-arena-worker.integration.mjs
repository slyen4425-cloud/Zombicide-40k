import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {arbitrate} from '../server/capture-arena/worker.mjs';
import {loadRegisteredMatchFactory} from '../server/capture-arena/guardian-match.mjs';

// Disposable CI database. Each call goes through the production role and RPC.
const player='22222222-2222-4222-8222-222222222222';
function rpc(role,name,args){
 const flags=['-X','-qAt','-v','ON_ERROR_STOP=1'];
 const expressions=Object.entries(args).map(([key,value])=>{
  flags.push('-v',key+'='+(typeof value==='object'?JSON.stringify(value):String(value)));
  return key+" => :'"+key+"'";
 });
 const query='begin; set local role '+role+'; set local "request.jwt.claim.sub"=\''+player+'\';\n'+
  'select to_jsonb(public.gensrpg_capture_arena_'+name+'('+expressions.join(',')+')); commit;';
 const result=spawnSync('psql',flags,{input:query,encoding:'utf8'});
 if(result.status!==0)throw Error(result.stderr);
 const line=result.stdout.trim();
 return line?JSON.parse(line):null;
}
const dir=process.env.ARENA_RUNTIME_ROOT;
const {combatSha}=JSON.parse(await readFile(resolve(dir,'manifest.json'),'utf8'));
const createMatch=await loadRegisteredMatchFactory({combatSha,combatRoot:resolve(dir,'combat'),encounterBundle:resolve(dir,'encounter-bundle.json')});
const service=(name,args)=>rpc('service_role',name,args);
const client=(name,args)=>rpc('authenticated',name,args);
const ticket=service('take_match',{p_sha:combatSha});
assert.ok(ticket);
assert.equal(service('take_match',{p_sha:combatSha}),null);
const id=ticket.context.challengeId;
let clock=0,turn=0;
const verdict=await arbitrate({ticket,createMatch,now:()=>clock,wait:async()=>{
 clock+=5000;
 assert.ok(clock<1800000,'le combat doit aboutir');
 const view=client('match_view',{p_challenge:id});
 const skill=view.skills[turn++%view.skills.length];
 if(!skill)return;
 const args={p_challenge:id,p_request:randomUUID(),p_skill:skill};
 let seq;
 try{seq=client('command',args);}catch(error){
  if(error.message.includes('Action en attente'))return;
  throw error;
 }
 assert.equal(client('command',args),seq);
},rpc:service});
assert.ok(['won','lost'].includes(verdict));
const view=client('match_view',{p_challenge:id});
assert.equal(view.phase,verdict);
const ids=ticket.context.challengerTeam.map(member=>member.instanceId);
if(verdict==='lost'){
 assert.throws(()=>client('claim',{p_challenge:id,p_members:'{'+ids[0]+'}'}),/Victoire vérifiée requise/);
}else assert.ok(client('claim',{p_challenge:id,p_members:'{'+ids[0]+'}'}));
console.log('Verdict natif enregistré',verdict,'après',clock,'ms de simulation');
