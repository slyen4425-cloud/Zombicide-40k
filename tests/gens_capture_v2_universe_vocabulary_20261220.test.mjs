// Univers perso : vocabulaire (créature, allié, héros…) et composition « Héros seul ».
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createAdventureSessionV1} from '../assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {adventureWordsV1} from '../assets/gensrpg/capture-v2/adventure-vocabulary-v1.mjs';

const image={assetId:'pack:official',file:'capture/creatures/published.webp'};
const card=(id)=>Object.freeze({id,name:id,level:1,portrait:image,icon:image,
 skills:[{slot:'slot-1',state:'ready',name:'Frappe'}]});
const cards=Object.freeze(['hero','a1'].map(card));
const make=(team,heroCombatantId,heroAlone)=>createAdventureSessionV1({
 bestiaryCards:cards,starterId:team[0],starterIds:team,heroCombatantId,heroAlone,
 now:new Date('2026-12-20T08:00:00.000Z').toISOString(),
 ids:{sessionId:'s',instanceId:'i-0',reserveInstanceIds:team.slice(1).map((_,i)=>'i-'+(i+1))}
});

test('« Héros seul » : le héros jouable part sans compagnon',()=>{
 const session=make(['hero'],'hero',true);
 assert.equal(session.hero.combatantSpeciesId,'hero');
 assert.throws(()=>make(['hero'],'hero',false),/1 et 6/);
 assert.throws(()=>make(['a1'],null,true),/héros jouable est requis/);
});

test('Monster InvoC garde « créature », un univers peut dire « allié »',()=>{
 const def=adventureWordsV1(null);
 assert.equal(def.count(1),'1 créature');assert.equal(def.count(3),'3 créatures');
 assert.equal(def.a,'une créature');assert.equal(def.the,'la créature');
 assert.equal(def.agree('active','actif'),'active');
 const ally=adventureWordsV1({composition:'allies',singular:'Allié',plural:'Alliés',feminine:false});
 assert.equal(ally.count(2),'2 alliés');assert.equal(ally.ofMany,'d’alliés');assert.equal(def.ofMany,'de créatures');assert.equal(ally.the,'l’allié');assert.equal(ally.Many,'Alliés');
 assert.equal(adventureWordsV1({composition:'hero-only',singular:'Héros',plural:'Héros',feminine:false}).heroAlone,true);
});

test('les textes figés de la nouvelle partie et de la fiche passent par le vocabulaire',()=>{
 const app=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-app-v1.mjs',import.meta.url),'utf8');
 const view=fs.readFileSync(new URL('../assets/gensrpg/capture-v2/adventure-play-sheet-view-v1.mjs',import.meta.url),'utf8');
 assert.match(app,/applyAdventureVocabularyV1\(document,adventureWords\)/);
 assert.match(app,/universeVocabulary:universeVocabulary\?\?null/);
 assert.match(app,/words:adventureWords,/);
 assert.match(view,/words=adventureWordsV1\(null\)/);
});
