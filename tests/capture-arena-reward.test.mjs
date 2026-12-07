import test from 'node:test';
import assert from 'node:assert/strict';
import {arenaRewardPeriods,collectSoloArenaReward} from '../assets/gensrpg/capture-v2/adventure-arena-v1.mjs';

test('a solo reward credits complete intervals once in the same inventory commit',()=>{
 const title={worldId:'map',areaId:'ville',buildingId:'tour',rewardIntervalMinutes:2,
  reward:{currency:3,items:[{itemId:'potion',quantity:1}]},champion:{sessionId:'save',acquiredAt:100,protectedUntil:999999}};
 let state={status:'playing',sessionId:'save',world:{mapRef:'map'},rules:{loot:{items:[{id:'potion'}]}},
  inventory:{currency:1,items:{}},arenaTitles:[title]};
 const store={load:()=>state,save:value=>{state=value;}};
 const collect=now=>collectSoloArenaReward({store,sessionId:'save',...title,now,bestiaryCards:[]});
 assert.equal(collect(120099),0);
 assert.equal(collect(240100),2);
 assert.deepEqual(state.inventory,{currency:7,items:{potion:2}});
 assert.equal(collect(240100),0);
 assert.equal(arenaRewardPeriods(state.arenaTitles[0],360100),1);
 assert.equal(state.arenaTitles[0].champion.protectedUntil,999999);
});