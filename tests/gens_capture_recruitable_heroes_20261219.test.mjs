import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeAdventureFragmentRulesV1,adventureFragmentSpeciesRulesV1}
 from '../assets/gensrpg/capture-v2/adventure-fragments-v1.mjs';
test('a species can be marked as a recruitable hero (editable, strictly typed)',()=>{
 const rules=normalizeAdventureFragmentRulesV1({enabled:true,
  perSpecies:{mage_aiko:{required:1,dropChancePercent:0,autoRecruit:true},golem:{autoRecruit:false}}});
 assert.equal(rules.perSpecies.mage_aiko.autoRecruit,true);
 assert.equal(rules.perSpecies.golem.autoRecruit,undefined,'false is the default, not stored');
 assert.equal(adventureFragmentSpeciesRulesV1(rules,'mage_aiko').required,1);
 assert.throws(()=>normalizeAdventureFragmentRulesV1({perSpecies:{x:{autoRecruit:'yes'}}}),/boolean/);
 assert.throws(()=>normalizeAdventureFragmentRulesV1({perSpecies:{x:{joins:true}}}),/Unknown/);
});
test('the editor exposes the recruit settings and the quest reward hook recruits under the save lock',()=>{
 const html=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure.html',import.meta.url),'utf8');
 assert.match(html,/id="adventure-monster-fragments-auto-recruit"/);
 assert.match(html,/id="adventure-monster-fragments-required"/);
 const app=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 assert.match(app,/afterQuestReward:recruitHeroesAfterQuestV1/);
 assert.match(app,/autoRecruit:\$\('adventure-monster-fragments-auto-recruit'\)\.checked/);
 const hook=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-object-interaction-v1.mjs',import.meta.url),'utf8');
 const lock=hook.indexOf("locks.request('gensrpg.capture.v2.adventure-combat:'");
 assert.ok(lock>0&&hook.indexOf('afterQuestReward({store:current')>lock,'recruit runs inside the save lock');
});
