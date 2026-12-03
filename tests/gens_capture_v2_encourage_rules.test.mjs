import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {
 DEFAULT_ADVENTURE_ENCOURAGE_V1, DEFAULT_ADVENTURE_RULES_V1,
 normalizeAdventureRulesV1,createAdventureSessionV1,createAdventureStoreV1,
 applyAdventureCombatResultV1,useAdventureXpStoneV1
} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {commitAdventureCombatResultV1} from '../assets/gensrpg/capture-v2/adventure-combat-commit-v1.mjs';
import {ADVENTURE_COMBAT_REQUEST_V1,connectAdventureCombatHostV1} from '../assets/gensrpg/capture-v2/adventure-combat-host-v1.mjs';
import {projectAdventureCombatAwardV1} from '../assets/gensrpg/capture-v2/adventure-result-presentation-v1.mjs';
import {adventurePlaySheetSnapshotV1} from '../assets/gensrpg/capture-v2/adventure-play-sheet-v1.mjs';

test('legacy rules retain their layout and Encourager starts disabled',()=>{
 const legacy=normalizeAdventureRulesV1(DEFAULT_ADVENTURE_RULES_V1);
 assert.equal(Object.hasOwn(legacy,'encourage'),false);
 assert.deepEqual(DEFAULT_ADVENTURE_ENCOURAGE_V1,{
  enabled:false,reviveHpPercent:50,lossRiskPerUsePercent:10,xpStoneSharePercent:50
 });
});

test('each game can persist its own Encourager policy, including a full-HP return',()=>{
 const encourage={enabled:true,reviveHpPercent:100,lossRiskPerUsePercent:30,xpStoneSharePercent:75};
 const rules=normalizeAdventureRulesV1({...DEFAULT_ADVENTURE_RULES_V1,encourage});
 assert.deepEqual(normalizeAdventureRulesV1(JSON.parse(JSON.stringify(rules))).encourage,encourage);
 const disabled=normalizeAdventureRulesV1({...rules,encourage:{...encourage,enabled:false}});
 assert.deepEqual(disabled.encourage,{...encourage,enabled:false});
});

test('Encourager accepts zero risk or XP and rejects invalid percentages',()=>{
 const normalize=overrides=>normalizeAdventureRulesV1({
  ...DEFAULT_ADVENTURE_RULES_V1,encourage:{...DEFAULT_ADVENTURE_ENCOURAGE_V1,...overrides}
 });
 assert.equal(normalize({lossRiskPerUsePercent:0,xpStoneSharePercent:0}).encourage.xpStoneSharePercent,0);
 assert.throws(()=>normalize({reviveHpPercent:0}),/reviveHpPercent/);
 assert.throws(()=>normalize({lossRiskPerUsePercent:101}),/lossRiskPerUsePercent/);
 assert.throws(()=>normalize({xpStoneSharePercent:-1}),/xpStoneSharePercent/);
 assert.throws(()=>normalize({enabled:'true'}),/enabled/);
});

const core={};
for(const name of ['progression','storage']){
 runInNewContext(readFileSync(new URL('../assets/gensrpg/core/'+name+'-v1.js',import.meta.url),'utf8'),core);
}
const cards=[
 {id:'starter',name:'Créature du héros',level:1,skills:[{state:'ready'}]},
 {id:'wild',name:'Créature errante',level:1,skills:[{state:'ready'}]},
 {id:'backup',name:'Autre créature',level:1,skills:[{state:'ready'}]}
];
const now='2026-12-01T08:00:00Z';
const newGame=(policy={},defeatPolicy='restore')=>{
 const session=createAdventureSessionV1({
  bestiaryCards:cards,starterId:'starter',ids:{sessionId:'adventure',instanceId:'owned-starter'},now,
  rules:{...DEFAULT_ADVENTURE_RULES_V1,
   combat:{...DEFAULT_ADVENTURE_RULES_V1.combat,defeatPolicy},
   encourage:{...DEFAULT_ADVENTURE_ENCOURAGE_V1,enabled:true,...policy}}
 });
 return {...session,status:'playing',party:{...session.party,active:{...session.party.active,xp:1537,level:2}}};
};
const backup=(id,hp=null)=>({instanceId:id,speciesId:'backup',level:1,xp:350,hp});
const receipt=(state,{uses=2,outcome='defeat'}={})=>{
 const ids={encounterId:'wild-encounter',returnToken:'native-return'};
 return {version:1,
  snapshot:{schema:'capture-encounter-snapshot-v1',version:1,...ids,source:'npc-wild',
   context:{areaId:'woods',wildActorId:'wandering-actor'},
   player:{partyRef:'adventure-party:'+state.sessionId},opponents:[{creatureId:'wild',level:2}]},
  result:{schema:'capture-combat-result-v1',version:1,...ids,outcome,
   partyState:{activeCreatureId:state.party.active.speciesId,
    activeInstanceId:state.party.active.instanceId,hp:0,
    members:[state.party.active,...state.party.reserve].map((member,index)=>({
     instanceId:member.instanceId,speciesId:member.speciesId,hp:0,
     ...(index===0&&uses?{encourageUses:uses}:{})
    }))}}
 };
};
const request={bestiaryCards:cards,progressionCore:core.GensProgressionV1,now};
const resolve=(state,random=()=>0.19,envelope=receipt(state))=>applyAdventureCombatResultV1({
 ...request,session:state,envelope,random
});

test('a hero against a wild creature may lose its own twice-encouraged creature at 20% on defeat',()=>{
 const state=newGame();
 const ledger=new Map();
 const store=createAdventureStoreV1({coreStorage:core.GensStorageV1,storage:{
  getItem:key=>ledger.get(key)??null,setItem:(key,value)=>ledger.set(key,value)
 }});
 store.create(state);
 const envelope=receipt(state);
 const lost=commitAdventureCombatResultV1({...request,store,envelope,random:()=>0.19});
 assert.equal(lost.session.status,'finished');
 assert.deepEqual(lost.session.party,{active:null,reserve:[]});
 assert.deepEqual(lost.award.permanentLosses,[
  {instanceId:'owned-starter',speciesId:'starter',riskPercent:20,xp:768}
 ]);
 assert.deepEqual(store.load().inventory.xpStones,[
  {sourceInstanceId:'owned-starter',sourceSpeciesId:'starter',xp:768}
 ]);
 const view=projectAdventureCombatAwardV1({session:lost.session,award:lost.award,bestiaryCards:cards});
 assert.equal(view.title,'Partie terminée');
 assert.match(view.rows.find(row=>row.label==='Perte définitive').value,/768 XP/);
 assert.deepEqual(view.lossMessages,['Créature du héros est mort définitivement au combat. Risque à la défaite : 20 %. Une pierre de 768 XP a été placée dans ton inventaire.']);
 const retry=commitAdventureCombatResultV1({...request,store,envelope,random:()=>assert.fail('risk rerolled')});
 assert.equal(retry.persisted,true);
 assert.equal(retry.applied,false);
 assert.equal(retry.session.inventory.xpStones.length,1);
});

test('defeat with surviving ownership stays playable, including when all survivors are KO',()=>{
 const round=newGame({},'game-over');
 const survived=resolve(round,()=>0.20);
 assert.equal(survived.session.status,'playing');
 assert.equal(survived.session.party.active.hp,0);
 assert.equal(survived.session.inventory.xpStones,undefined);
 const state={...round,party:{...round.party,reserve:[backup('owned-reserve')]},
  storedCreatures:[backup('owned-stored')]};
 const lost=resolve(state);
 assert.equal(lost.session.status,'playing');
 assert.equal(lost.session.party.active.instanceId,'owned-reserve');
 assert.equal(lost.session.party.active.hp,0);
 assert.equal(lost.session.storedCreatures[0].instanceId,'owned-stored');
});

test('ownership in storage prevents game over and rejoins an empty party without duplication',()=>{
 const state={...newGame(),storedCreatures:[backup('stored-ko',0),backup('stored-ready')]};
 const lost=resolve(state);
 assert.equal(lost.session.status,'playing');
 assert.equal(lost.session.party.active.instanceId,'stored-ready');
 assert.deepEqual(lost.session.storedCreatures,[backup('stored-ko',0)]);
 const onlyKo=resolve({...state,storedCreatures:[backup('stored-ko',0)]});
 assert.equal(onlyKo.session.status,'playing');
 assert.equal(onlyKo.session.party.active.instanceId,'stored-ko');
 assert.equal(onlyKo.session.party.active.hp,0);
 assert.deepEqual(onlyKo.session.storedCreatures,[]);
});

test('the Sac offers a stone to another owned instance and transfers its XP exactly once',()=>{
 const initial=newGame();
 const state={...initial,party:{...initial.party,reserve:[backup('owned-reserve')]},
  storedCreatures:[backup('owned-stored')]};
 const {session}=resolve(state);
 const sheet=adventurePlaySheetSnapshotV1({session,bestiaryCards:cards,
  statRegistry:{schema:'capture-stat-registry-v1',stats:[]}});
 const stone=sheet.inventory.items.find(item=>item.xpStone);
 assert.equal(stone.xpStone.xp,768);
 assert.deepEqual(stone.xpStone.targets.map(target=>target.instanceId),['owned-reserve','owned-stored']);
 const event={...request,session,sourceInstanceId:'owned-starter',
  instanceId:'owned-stored',actionId:'consume-stone'};
 assert.throws(()=>useAdventureXpStoneV1({...event,instanceId:'wild'}),/absente/);
 assert.equal(session.inventory.xpStones.length,1);
 const used=useAdventureXpStoneV1(event);
 assert.equal(used.receipt.xpGained,768);
 assert.equal(used.session.storedCreatures[0].xp,1118);
 assert.equal(used.session.storedCreatures[0].level,2);
 assert.equal(used.session.party.active.xp,350);
 assert.deepEqual(used.session.inventory.xpStones,[]);
 assert.equal(useAdventureXpStoneV1({...event,session:used.session}).applied,false);
 assert.throws(()=>useAdventureXpStoneV1({...event,session:used.session,actionId:'reuse'}),/indisponible/);
});

test('only an owned combatant in an enabled game may report a use, and only defeat rolls risk',()=>{
 const state=newGame();
 const invalid=receipt(state);
 invalid.result.partyState.members[0]={instanceId:'wild-actor',speciesId:'wild',hp:0,encourageUses:2};
 assert.throws(()=>resolve(state,()=>assert.fail('unknown actor rolled'),invalid),/differs/);
 assert.throws(()=>resolve(newGame({enabled:false})),/disabled/);
 for(const outcome of ['victory','fled']){
  const result=resolve(state,()=>assert.fail('non-defeat rolled'),receipt(state,{outcome}));
  assert.equal(result.session.party.active.instanceId,'owned-starter');
  assert.equal(result.award.permanentLosses,undefined);
 }
 const zeroRisk=newGame({lossRiskPerUsePercent:0});
 assert.equal(resolve(zeroRisk,()=>assert.fail('zero risk rolled')).session.status,'playing');
 const noUses=resolve(state,()=>assert.fail('unencouraged creature rolled'),receipt(state,{uses:0}));
 assert.equal(noUses.session.party.active.instanceId,'owned-starter');
});

test('the Adventure host acknowledges the terminal result after the saved roster is empty',async()=>{
 const original=newGame({lossRiskPerUsePercent:100});
 const state={...original,world:{mapRef:'real-world',position:null}};
 const playUrl='https://example.test/vendor/exploration-lab/sculpt-lab.html?play=1&adventureSession=adventure';
 const pending={...receipt(state),returnState:{returnUrl:playUrl}};
 const frame=Object.assign(new EventTarget(),{isConnected:true,contentWindow:{location:{href:playUrl}}});
 let current=state,writes=0,ended=null;
 const host=connectAdventureCombatHostV1({...request,frame,playUrl,sessionId:state.sessionId,
  worldId:state.world.mapRef,store:{load:()=>current,save:next=>{writes++;current=next;}},
  locks:{request:(_key,fn)=>fn()},readPending:()=>pending,
  refreshParty:()=>assert.fail('an empty team must never receive a playing grant'),
  onGameOver:session=>{ended=session;}
 });
 const send=kind=>new Promise(resolve=>{
  const event=new Event(ADVENTURE_COMBAT_REQUEST_V1,{cancelable:true});
  event.detail={kind,sessionId:state.sessionId,respond:resolve};
  assert.equal(frame.dispatchEvent(event),false);
 });
 try{
  assert.deepEqual(await send('ready'),{ready:true});
  const finished=await send('commit');
  assert.equal(finished.gameOver,true);
  assert.equal(finished.receipt.persisted,true);
  assert.deepEqual(finished.receipt.session.processedEncounterKeys,['wild-encounter:native-return']);
  assert.equal(ended.party.active,null);
  const retry=await send('commit');
  assert.equal(retry.receipt.applied,false);
  assert.equal(writes,1);
  assert.match((await send('ready')).error,/partie ou le monde/);
 }finally{host.dispose();}
});

// The saved game rule is additive; historical navigation stays byte-compatible.
test('maximum zoom-out is per-party, round trips, and old navigation remains valid',()=>{
 const old=normalizeAdventureRulesV1(DEFAULT_ADVENTURE_RULES_V1);
 assert.deepEqual(old.navigation,{moveSpeed:90});
 for(const limit of [100,150,200,250,300]){
  const rules=normalizeAdventureRulesV1({...old,navigation:{moveSpeed:90,maxDezoomPercent:limit}});
  assert.equal(normalizeAdventureRulesV1(JSON.parse(JSON.stringify(rules))).navigation.maxDezoomPercent,limit);
  const state=createAdventureSessionV1({bestiaryCards:cards,starterId:'starter',ids:{sessionId:'adventure',instanceId:'owned-starter'},now,rules});
  assert.equal(state.rules.navigation.maxDezoomPercent,limit);
 }
 for(const invalid of [90,310,155,NaN,'200'])assert.throws(()=>normalizeAdventureRulesV1({...old,navigation:{moveSpeed:90,maxDezoomPercent:invalid}}),/maxDezoomPercent/);
});
test('Encourager has a separate advanced accordion and the native launch carries the saved limit',()=>{
 const html=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 const panel=html.slice(html.indexOf('id="adventure-encourage-panel"'),html.indexOf('id="adventure-rules-panel"'));
 for(const id of ['enabled','hp','risk','xp'])assert.ok(panel.includes('id="adventure-encourage-'+id+'"'));
 assert.ok(html.includes('id="adventure-camera-max-dezoom"'));
 assert.ok(app.includes("url.searchParams.set('cameraMaxDezoom',String(result.session.rules.navigation?.maxDezoomPercent??200))"));
});

test('seven successful uses on defeat produce exactly 70% loss risk, not seven independent rolls',()=>{
 const state=newGame();
 const lost=resolve(state,()=>0.6999,receipt(state,{uses:7}));
 assert.equal(lost.session.party.active,null);
 assert.equal(lost.award.permanentLosses[0].riskPercent,70);
 const survivor=resolve(state,()=>0.70,receipt(state,{uses:7}));
 assert.equal(survivor.session.party.active.instanceId,'owned-starter');
 assert.deepEqual(projectAdventureCombatAwardV1({session:survivor.session,award:survivor.award,bestiaryCards:cards}).lossMessages,[]);
 const certain=resolve(state,()=>assert.fail('100% requires no random draw'),receipt(state,{uses:10}));
 assert.equal(certain.award.permanentLosses[0].riskPercent,100);
 assert.equal(certain.session.status,'finished');
});

test('native immediate loss is committed on victory, defeat or flee without a second mortality draw',()=>{
 const initial=newGame();
 const state={...initial,party:{...initial.party,reserve:[backup('owned-reserve')]}};
 for(const outcome of ['victory','defeat','fled']){
  const envelope=receipt(state,{uses:2,outcome});
  const members=envelope.result.partyState.members;
  members[0]={...members[0],encourageRiskResolved:true,permanentLoss:{riskPercent:20}};
  members[1]={...members[1],encourageRiskResolved:true,hp:outcome==='defeat'?0:20};
  const lost=resolve(state,()=>0.99,envelope);
  assert.equal(lost.session.party.active.instanceId,'owned-reserve');
  assert.equal(lost.award.permanentLosses[0].timing,'encourage');
  assert.equal(lost.award.permanentLosses[0].riskPercent,20);
  assert.equal(lost.session.inventory.xpStones[0].xp,768);
  assert.match(projectAdventureCombatAwardV1({session:lost.session,award:lost.award,bestiaryCards:cards}).lossMessages[0],/Risque lors de l’encouragement : 20 %/);
 }
 const survived=receipt(initial,{uses:7});
 survived.result.partyState.members[0].encourageRiskResolved=true;
 const safe=resolve(initial,()=>assert.fail('native survivor must not reroll'),survived);
 assert.equal(safe.session.party.active.instanceId,'owned-starter');
 assert.equal(safe.award.permanentLosses,undefined);
 const certain=receipt(initial,{uses:10});
 Object.assign(certain.result.partyState.members[0],{encourageRiskResolved:true,permanentLoss:{riskPercent:100}});
 assert.equal(resolve(initial,()=>assert.fail('native death must not reroll'),certain).session.status,'finished');
});
