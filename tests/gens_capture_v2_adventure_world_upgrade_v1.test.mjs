import test from 'node:test';
import assert from 'node:assert/strict';
import {offerAdventureWorldUpgradeV1} from '../assets/gensrpg/capture-v2/adventure-world-upgrade-v1.mjs';
const fp=w=>w.rev;
const v1={id:'monde',rev:'v1'},v2={id:'monde',rev:'v2',label:'Monde test'};
function setup({inspect={available:true,fromFingerprint:'v1',toFingerprint:'v2'},failSave=false}={}){
 const calls=[];let saved={sessionId:'s1',status:'playing',questProgression:{worldFingerprint:'v1'}};
 const exploration={inspectScopedPlayWorldUpgradeV1:async()=>inspect,
  upgradeScopedPlayWorldV1:async input=>{calls.push([input.candidate.rev,input.expectedFingerprint]);}};
 let saves=0;
 const store={load:()=>structuredClone(saved),save:next=>{saves++;if(failSave&&saves===1)throw Error('disk');saved=structuredClone(next);}};
 const owner={adoptRevision:({session})=>({session:{...session,questProgression:{worldFingerprint:'v2'}}})};
 const base={session:{sessionId:'s1',status:'playing'},world:v1,access:{load:async()=>v2},storage:{},fingerprint:fp,
  store,locks:{request:async(name,fn)=>{calls.push(name);return fn();}},hasPendingCombat:()=>false,now:()=>5,
  loadExploration:async()=>exploration,prepareOwner:async()=>owner,confirm:()=>true};
 return {base,calls,read:()=>saved};
}
test('no offer when the game already uses the latest version or is not playing',async()=>{
 const {base}=setup();
 assert.equal(await offerAdventureWorldUpgradeV1({...base,access:{load:async()=>v1}}),null);
 assert.equal(await offerAdventureWorldUpgradeV1({...base,session:{sessionId:'s1',status:'configured'}}),null);
});
test('declined or impossible upgrade leaves the save untouched',async()=>{
 let {base,calls,read}=setup();
 assert.deepEqual(await offerAdventureWorldUpgradeV1({...base,confirm:()=>false}),{upgraded:false,reason:'declined'});
 assert.deepEqual(calls,[]);assert.equal(read().questProgression.worldFingerprint,'v1');
 ({base,calls}=setup({inspect:{available:false,reason:'position'}}));
 assert.equal((await offerAdventureWorldUpgradeV1(base)).reason,'position');
 assert.deepEqual(calls,[]);
});
test('confirmed upgrade moves checkpoint and quest save together under the Adventure lock',async()=>{
 const {base,calls,read}=setup();
 const result=await offerAdventureWorldUpgradeV1(base);
 assert.equal(result.upgraded,true);assert.equal(result.world,v2);
 assert.deepEqual(calls,['gensrpg.capture.v2.adventure-combat:s1',['v2','v1']]);
 assert.equal(read().questProgression.worldFingerprint,'v2');
});
test('pending combat refuses; failed save puts the game back on its old version',async()=>{
 let {base,calls}=setup();
 await assert.rejects(offerAdventureWorldUpgradeV1({...base,hasPendingCombat:()=>true}),/combat/);
 assert.equal(calls.length,1);
 let read;({base,calls,read}=setup({failSave:true}));
 await assert.rejects(offerAdventureWorldUpgradeV1(base),/disk/);
 assert.deepEqual(calls.slice(1),[['v2','v1'],['v1','v2']]);
 assert.equal(read().questProgression.worldFingerprint,'v1');
});
