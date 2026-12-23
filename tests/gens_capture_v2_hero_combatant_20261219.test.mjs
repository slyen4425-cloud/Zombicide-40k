// Univers perso : le héros jouable mène l'équipe (héros + 6 alliés = 7 au plus).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createAdventureSessionV1,adventurePartyCapacityV1}
 from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';

const image={assetId:'pack:official',file:'capture/creatures/published.webp'};
const card=(id)=>Object.freeze({id,name:id,level:1,portrait:image,icon:image,
 skills:[{slot:'slot-1',state:'ready',name:'Frappe'}]});
const cards=Object.freeze(['am_kaito','a1','a2','a3','a4','a5','a6','a7'].map(card));
const now=new Date('2026-12-19T08:00:00.000Z').toISOString();
const make=(team,heroCombatantId)=>createAdventureSessionV1({
 bestiaryCards:cards,starterId:team[0],starterIds:team,heroCombatantId,now,
 ids:{sessionId:'s-hero',instanceId:'i-0',reserveInstanceIds:team.slice(1).map((_,i)=>'i-'+(i+1))}
});

test('a playable hero leads a team of up to 7 and raises the party capacity',()=>{
 const session=make(['am_kaito','a1','a2','a3','a4','a5','a6'],'am_kaito');
 assert.equal(session.hero.combatantSpeciesId,'am_kaito');
 assert.equal(adventurePartyCapacityV1(session),7);
 assert.throws(()=>make(['am_kaito','a1','a2','a3','a4','a5','a6','a7'],'am_kaito'),/1 et 6/);
 assert.throws(()=>make(['a1','am_kaito'],'am_kaito'),/héros jouable mène/i);
 assert.throws(()=>make(['am_kaito'],'am_kaito'),/1 et 6/);
});

test('without a hero the classic 6-creature limit is unchanged',()=>{
 const session=make(['a1','a2'],null);
 assert.equal(session.hero.combatantSpeciesId,undefined);
 assert.equal(adventurePartyCapacityV1(session),6);
 assert.throws(()=>make(['a1','a2','a3','a4','a5','a6','a7'],null),/1 et 6/);
});

test('own universes offer their heroes instead of the Monster Capture hero gallery',()=>{
 const app=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure.html',import.meta.url),'utf8');
 assert.match(html,/id="adventure-hero-combatant"/);
 assert.match(app,/heroCreatureIds/);
 assert.match(app,/function fillHeroCombatants\(/);
 assert.match(app,/const starterIds=getStarterSpeciesIds\(heroCombatantId\);/);
});

test('a universe team maximum, hero included, limits the start and every later recruit',()=>{
 const create=(team,heroCombatantId,teamMaxMembers)=>createAdventureSessionV1({
  bestiaryCards:cards,starterId:team[0],starterIds:team,heroCombatantId,teamMaxMembers,now,
  heroAlone:heroCombatantId!==null&&team.length===1,
  ids:{sessionId:'s-max',instanceId:'i-0',reserveInstanceIds:team.slice(1).map((_,i)=>'i-'+(i+1))}
 });
 const three=create(['am_kaito','a1','a2'],'am_kaito',3);
 assert.equal(three.teamMaxMembers,3);
 assert.equal(adventurePartyCapacityV1(three),3);
 assert.throws(()=>create(['am_kaito','a1','a2','a3'],'am_kaito',3),/limite l’équipe à 3/);
 assert.equal(adventurePartyCapacityV1(create(['am_kaito'],'am_kaito',1)),1);
 // Without a hero the historical 6 stays the ceiling.
 assert.equal(adventurePartyCapacityV1(create(['a1'],null,7)),6);
 assert.equal(Object.hasOwn(create(['a1'],null,null),'teamMaxMembers'),false);
});
