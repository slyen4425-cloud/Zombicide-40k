import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveCaptureSoloPlayWorldV1} from '../assets/gensrpg/capture-v2/adventure-play-world-revision-v1.mjs';
const session=(status='playing',mapRef='alpha')=>({sessionId:'session-a',status,world:{mapRef}});
const storage={getItem:()=>null};
const old={id:'alpha',areas:[{id:'old'}]},newer={id:'alpha',areas:[{id:'new'}]};
test('existing solo save uses native immutable revision without reading mutable author data',async()=>{
 const access={readDraft:async()=>{throw Error('mutable draft');},readPlayCandidates:async()=>{throw Error('mutable library');}};
 const resolved=await resolveCaptureSoloPlayWorldV1({session:session(),storage,access,universeId:'unv_test1234',
  resolveNative:async options=>{assert.equal(options.mode,'resume');assert.equal(options.sessionId,'session-a');assert.equal(options.worldId,'alpha');assert.equal(options.universeId,'unv_test1234');assert.equal(options.storage,storage);return old;}});
 assert.equal(resolved,old);
});
test('new game chooses current archive using native resolver; no activation or save write',async()=>{
 const access={readPlayCandidates:async id=>{assert.equal(id,'alpha');return [newer,old];},activate:()=>{throw Error('must not activate');}};
 const resolved=await resolveCaptureSoloPlayWorldV1({session:session('configured',null),selectedWorldId:'alpha',storage,access,
  resolveNative:async options=>{assert.equal(options.mode,'new');return (await options.loadCandidates(options.worldId))[0];}});
 assert.equal(resolved,newer);
});
test('mismatched saved world or returned native document is rejected',async()=>{
 await assert.rejects(resolveCaptureSoloPlayWorldV1({session:session(),selectedWorldId:'other',storage,resolveNative:()=>{throw Error('not called');}}),/autre monde/);
 await assert.rejects(resolveCaptureSoloPlayWorldV1({session:session(),storage,resolveNative:async()=>({id:'other'})}),/incompatible/);
 await assert.rejects(resolveCaptureSoloPlayWorldV1({session:session('playing',null),storage,resolveNative:async()=>old}),/Identité/);
});
test('legacy resume delegates exact candidate selection, never invents a world',async()=>{
 const access={readPlayCandidates:async()=>[newer,old]};
 const resolved=await resolveCaptureSoloPlayWorldV1({session:session(),storage,access,
  resolveNative:async options=>{const versions=await options.loadCandidates(options.worldId);return versions[1];}});
 assert.equal(resolved,old);
 await assert.rejects(resolveCaptureSoloPlayWorldV1({session:session(),storage,access,
  resolveNative:async()=>{throw Error('Version historique du monde introuvable');}}),/historique/);
});
