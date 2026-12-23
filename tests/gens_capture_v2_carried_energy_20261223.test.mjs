// Universes whose skill resource is kept between combats: the save holds what
// is left, rest and restore refill it, an authored potion gives some back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs,{readFileSync} from 'node:fs';
import vm from 'node:vm';
import {DEFAULT_ADVENTURE_RULES_V1,normalizeAdventureRulesV1,createAdventureSessionV1,
 applyAdventureCombatResultV1,useAdventureConsumableV1} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';

const read=name=>readFileSync(new URL('../assets/gensrpg/capture-v2/'+name,import.meta.url),'utf8');

test('the kept resource is saved, transported, refilled and authorable',()=>{
 const contract=read('adventure-contract-v1.mjs');
 assert.match(contract,/effect\.type==='energy'\)exact\(effect,\['type','amount'\]/);
 assert.match(contract,/carryEnergy\(progressed\.get\(member\.instanceId\),recover\?null:nativeMembers\[index\]\)/);
 assert.match(contract,/\{\.\.\.withoutEnergy\(member\),hp:null\}/);
 assert.match(read('adventure-playing-party-grant-v1.mjs'),/Number\.isFinite\(saved\.energy\)\?\{energy:saved\.energy\}/);
 assert.match(read('adventure.html'),/<option value="energy">/);
});

const createCore=(path,key)=>{const context={};vm.runInNewContext(
 fs.readFileSync(new URL(path,import.meta.url),'utf8'),context);
 return context[key];};
const progression=createCore('../assets/gensrpg/core/progression-v1.js','GensProgressionV1');
const storageCore=createCore('../assets/gensrpg/core/storage-v1.js','GensStorageV1');
const image={assetId:'pack:official',file:'capture/creatures/published.webp'};
const published=Object.freeze([
 Object.freeze({id:'crea_nat_1',name:'Grainou',level:1,portrait:image,icon:image,
  skills:[{slot:'slot-1',state:'ready',name:'Feuille'}]}),
 Object.freeze({id:'crea_dracendre',name:'Dracendre',level:2,portrait:image,icon:image,
  skills:[{slot:'slot-1',state:'ready',name:'Braise'}]}),
 Object.freeze({id:'crea_mossback',name:'Moussados',level:1,portrait:image,icon:image,
  skills:[{slot:'slot-1',state:'unpublished'}]})
]);

const ids=()=>({sessionId:'session-test-1',instanceId:'owned-instance-test-1'});
const time=()=>new Date('2026-11-03T08:00:00.000Z').toISOString();
const newGame=(starter='crea_nat_1',rules=DEFAULT_ADVENTURE_RULES_V1)=>
 createAdventureSessionV1({bestiaryCards:published,starterId:starter,rules,ids:ids(),now:time()});
const combatEnvelope=({enemy='crea_dracendre',outcome='victory',encounterId='real-encounter-1'}={})=>({
 version:1,
 snapshot:{schema:'capture-encounter-snapshot-v1',version:1,encounterId,
  returnToken:'return-correlated-1',opponents:[{creatureId:enemy}]},
 result:{schema:'capture-combat-result-v1',version:1,encounterId,
  returnToken:'return-correlated-1',outcome,
  partyState:{activeCreatureId:'crea_nat_1',hp:85},rewards:[]}
});


test('energy left is saved below the maximum, then a potion and a defeat restore give it back',()=>{
 const rules=normalizeAdventureRulesV1({...DEFAULT_ADVENTURE_RULES_V1,loot:{...DEFAULT_ADVENTURE_RULES_V1.loot,
  items:[{id:'ether',name:'Éther',saleValue:1,kind:'usable',useEffect:{type:'energy',amount:4}}]}});
 const fight=(state,energy,outcome='victory',encounterId='e1')=>{
  const envelope=combatEnvelope({outcome,encounterId});
  envelope.result.partyState={activeCreatureId:'crea_nat_1',hp:outcome==='defeat'?0:50,energy,energyMax:10};
  return applyAdventureCombatResultV1({session:state,envelope,bestiaryCards:published,
   progressionCore:progression,random:()=>0.5,now:time()}).session;
 };
 let state=fight({...newGame('crea_nat_1',rules),status:'playing'},3);
 assert.equal(state.party.active.energy,3);
 assert.equal(fight(state,10,'victory','e2').party.active.energy,undefined,'full = nothing saved');
 const use=id=>useAdventureConsumableV1({session:{...state,inventory:{...state.inventory,items:{ether:2}}},
  itemId:'ether',instanceId:state.party.active.instanceId,actionId:id,now:time(),
  projectCombatVitals:()=>({maxHp:100})});
 const used=use('use-1');
 assert.deepEqual([used.receipt.beforeEnergy,used.receipt.afterEnergy,used.receipt.maxEnergy],[3,7,10]);
 assert.equal(used.session.party.active.hp,50);
 state=used.session;
 assert.equal(use('use-2').session.party.active.energy,undefined);
 assert.equal(fight(state,1,'defeat','e3').party.active.energy,undefined,'restore policy refills');
});
