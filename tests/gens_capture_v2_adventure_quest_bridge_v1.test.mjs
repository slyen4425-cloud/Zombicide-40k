import test from 'node:test';
import assert from 'node:assert/strict';
import {
 hasAdventureQuestWorldV1,prepareAdventureQuestOwnerV1,createAdventureQuestBridgeV1,
 createAdventureQuestItemViewV1
} from '../assets/gensrpg/capture-v2/adventure-quest-bridge-v1.mjs';
const world={id:'world',questProgression:{quests:[{id:'q'}],gates:[]},areas:[
 {id:'forest',actors:[{id:'giver',x:10,y:10,npc:{movement:{mode:'static'}}},
 {id:'walker',x:20,y:10,npc:{movement:{mode:'wander'}}}]},
 {id:'mountain',actors:[]}],
 portals:[{id:'north',enabled:true,sourceAreaId:'forest',targetAreaId:'mountain'}]};
const nav=(currentAreaId='forest',x=10,y=10)=>({sessionId:'save-a',worldId:'world',worldFingerprint:'finger',currentAreaId,x,y});
const data={sessionId:'save-a',worldId:'world',worldFingerprint:'finger',requestId:'action1',areaId:'forest'};
test('legacy worlds do not load unpinned progression code; shared and missing engine fail closed',async()=>{
 let loads=0;const load=async()=>{loads++;return {createAdventureQuestOwnerAdapterV1:input=>input};};
 assert.equal(hasAdventureQuestWorldV1({areas:[]}),false);
 assert.equal(await prepareAdventureQuestOwnerV1({world:{areas:[]},worldFingerprint:'finger',load}),null);
 assert.equal(loads,0);
 await assert.rejects(prepareAdventureQuestOwnerV1({world,worldFingerprint:'finger',online:true,load}),/parties partagées/);
 assert.equal(loads,0);
 assert.deepEqual(await prepareAdventureQuestOwnerV1({world,worldFingerprint:'finger',load}),{world,worldFingerprint:'finger'});
 await assert.rejects(prepareAdventureQuestOwnerV1({world,worldFingerprint:'finger',load:async()=>{throw Error('missing');}}),/non certifié/);
});
test('bridge reconciles native receipt after reload and later movement, rejects foreign commands',()=>{
 const calls=[],events=new Set();
 const owner={enabled:true,readConfirmed:input=>{calls.push(input);return {revision:1};},
  transact:input=>{
   calls.push(input);
   if(input.kind==='confirmedArrival'){
    const duplicate=events.has(input.eventId);events.add(input.eventId);
    return {ok:!duplicate,progression:{state:{eventIds:[...events]}}};
   }
   return {ok:true};
  }};
 const args={owner,world,worldFingerprint:'finger',sessionId:'save-a'};
 const bridge=createAdventureQuestBridgeV1({...args,initialNavigation:nav()});
 const store={},sampleLevel=(area,x,y)=>area.id==='forest'?0:1;
 const base={store,data,navigation:nav(),sampleLevel,now:100};
 assert.equal(bridge.read(base).revision,1);
 assert.throws(()=>bridge.command({...base,data:{...data,sessionId:'alien'}}),/incompatible/);
 assert.throws(()=>bridge.pickup({...base,navigation:nav('mountain')}),/Transition/);
 bridge.command({...base,data:{...data,command:{kind:'accept',actorId:'giver'},x:999,y:999}});
 const request=calls.at(-1);
 assert.equal(request.navigation.x,10);
 assert.deepEqual(request.actorViews.map(a=>a.id),['giver']);
 assert.equal(request.sampleLevel(10,10),0);
 const receipt={requestId:'arrival1',portalId:'north',fromAreaId:'forest',toAreaId:'mountain'};
 const arrival={...base,data:{...data,...receipt},
  navigation:{...nav('mountain',900,900),questArrival:receipt},
  resolveArrival:()=>({currentAreaId:'mountain',x:100,y:200})};
 assert.throws(()=>bridge.arrival({...arrival,data:{...arrival.data,requestId:'fake'}}),/Reçu/);
 assert.throws(()=>bridge.read({...arrival,navigation:nav('mountain')}),/Transition/);
 const confirmed=bridge.read(arrival);
 assert.deepEqual(confirmed.state.eventIds,['arrival1']);
 assert.equal(calls.at(-1).arrival.confirmed,true);
 assert.equal(calls.at(-1).arrival.portalId,'north');
 assert.deepEqual(bridge.read(arrival),confirmed);
 const restarted=createAdventureQuestBridgeV1({...args,initialNavigation:arrival.navigation});
 assert.deepEqual(restarted.read(arrival),confirmed);
 assert.equal(events.size,1);
 assert.throws(()=>bridge.command(base),/Transition/);
});
test('quest asset inventory reuses one existing definition and same-origin sprite, never an external URL',()=>{
 const definition={pickups:[{itemId:'asset:flower',objectDefinitionId:'flower'}]};
 const project=createAdventureQuestItemViewV1({definition,resolveDefinition:id=>({label:'Fleur bleue',visual:{assetId:id}}),
 resolveAsset:()=>({path:'./assets/exploration/objects/flower.png'}),baseUrl:'https://example.test/vendor/exploration-lab/'});
 assert.deepEqual(project('asset:flower'),{name:'Fleur bleue',iconUrl:'https://example.test/vendor/exploration-lab/assets/exploration/objects/flower.png'});
 assert.equal(project('item.potion'),null);
 const invalid=createAdventureQuestItemViewV1({definition,resolveDefinition:id=>({label:'Fleur',visual:{assetId:id}}),
 resolveAsset:()=>({path:'./assets/../../escape.png'}),baseUrl:'https://example.test/vendor/exploration-lab/'});
 assert.equal(invalid('asset:flower').iconUrl,null);
});

test('quest owner receives the host bestiary IDs and bag uses world alias without changing asset identity',async()=>{
 const input=await prepareAdventureQuestOwnerV1({world,worldFingerprint:'finger',fragmentSpeciesIds:['official.species'],load:async()=>({createAdventureQuestOwnerAdapterV1:args=>args})});
 assert.deepEqual(input.fragmentSpeciesIds,['official.species']);
 const view=createAdventureQuestItemViewV1({definition:{pickups:[{itemId:'asset:flower',objectDefinitionId:'flower'}],assetLabels:[{definitionId:'flower',label:'Fleur lunaire'}]},resolveDefinition:id=>({label:'Fleur bleue',visual:{assetId:id}}),resolveAsset:()=>({path:'./assets/flower.png'}),baseUrl:'https://example.test/vendor/exploration-lab/'});
 assert.deepEqual(view('asset:flower'),{name:'Fleur lunaire',iconUrl:'https://example.test/vendor/exploration-lab/assets/flower.png'});
});

test('a destructible obstacle alone opens the quest owner and receives the team skills',async()=>{
 const obstacle={id:'w',areas:[{objects:[{overrides:{interaction:{enabled:true,action:'destroy'}}}]}]};
 const memberSkillIds=()=>['quake'];
 const input=await prepareAdventureQuestOwnerV1({world:obstacle,worldFingerprint:'finger',memberSkillIds,
  load:async()=>({createAdventureQuestOwnerAdapterV1:args=>args})});
 assert.equal(input.memberSkillIds,memberSkillIds);
});
