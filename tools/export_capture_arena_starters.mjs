// Export only the starter eligibility fields from the staged official release.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=resolve(process.argv[2]);
const combat='vendor/combat-lab/';
const exploration='vendor/exploration-lab/';
const capture='assets/gensrpg/capture-v2/';
const json=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));
const moduleAt=path=>import(pathToFileURL(resolve(root,path)).href);
const [bundle,assetCatalog,statRegistry,skills,delivery,{captureBestiaryCardsV1},{publishedAdventureSpeciesV1}]=await Promise.all([
 json(exploration+'combat-preview/data/capture/showcase/encounter-bundle.v1.json'),
 json(exploration+'capture-assets/data/assets/catalog/global-visual-assets.v1.json'),
 json(combat+'data/capture/monster-capture-stat-registry.v1.json'),
 json(combat+'data/combat/skills/catalog.v1.json'),
 json(capture+'delivery-manifest.json'),
 moduleAt(combat+'src/ui/capture-bestiary-cards-v1.js'),
 moduleAt(capture+'adventure-contract-v1.mjs')
]);
const sha=delivery.combat.sha;
if(!/^[a-f0-9]{40}$/.test(sha)||bundle.schema!=='capture-author-encounter-bundle-v1'||
 bundle.authorSha!==sha||bundle.engineSha!==sha)throw Error('Incompatible Combat delivery');
const cards=publishedAdventureSpeciesV1(captureBestiaryCardsV1({
 creatureTransfers:bundle.creatureTransfers,skillTransfers:bundle.skillTransfers,
 assetCatalog,statRegistry,nativeSkills:skills.entries??[]
}));
const species=cards.filter(card=>card.skills?.some(skill=>skill.state==='ready'))
 .map(card=>({species_id:card.id,rarity:card.rarity??'rare'}));
if(!species.length||new Set(species.map(card=>card.species_id)).size!==species.length)
 throw Error('Invalid published starter catalog');
const catalog={combat_sha:sha,species};
await writeFile(process.argv[3],JSON.stringify(catalog,null,2)+'\n');
console.log('Published starter species',species.length,'Combat',sha);

// The deployment operator applies this statement alongside the matching release.
const literal=JSON.stringify(catalog).replaceAll("'","''");
await writeFile(process.argv[3]+'.sql',
 "set standard_conforming_strings=on;\nselect gensrpg_capture_private.activate_starter_catalog('"+literal+"'::jsonb);\n");
