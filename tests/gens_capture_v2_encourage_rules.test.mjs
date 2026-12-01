import test from 'node:test';
import assert from 'node:assert/strict';
import {
 DEFAULT_ADVENTURE_ENCOURAGE_V1, DEFAULT_ADVENTURE_RULES_V1, normalizeAdventureRulesV1
} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';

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
