import test from 'node:test';
import assert from 'node:assert/strict';
import {createCaptureRoomTransportV1} from '../assets/gensrpg/capture-v2/adventure-multiplayer-transport-v1.mjs';

test('initial grant sends only species and room, preserves issued identity and handles older servers',async()=>{
 const roomId='11111111-1111-4111-8111-111111111111';
 const instanceId='22222222-2222-4222-8222-222222222222';
 const team=[{instanceId,speciesId:'frog',level:3}];
 let response={data:team};
 const transport=createCaptureRoomTransportV1({client:{
  auth:{getSession(){},signInAnonymously(){}},from(){},channel(){},removeChannel(){},
  async rpc(name,args){
   assert.equal(name,'gensrpg_capture_issue_starters');
   assert.deepEqual(args,{p_room:roomId,p_species:['frog']});
   return response;
  }
 }});
 const issue=()=>transport.issueStarters({roomId,speciesIds:['frog']});
 assert.deepEqual(await issue(),team);
 response={error:{code:'PGRST202'}};
 assert.equal(await issue(),null);
 response={data:null};
 assert.equal(await issue(),null);
 response={data:[{instanceId,speciesId:'bird',level:3}]};
 await assert.rejects(issue,/incohérente/);
 response={error:{message:'Salon fermé'}};
 await assert.rejects(issue,/Salon fermé/);
});
