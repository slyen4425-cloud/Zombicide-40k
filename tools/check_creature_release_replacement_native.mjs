import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const [combatRoot,out]=process.argv.slice(2);
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog=json(path.join(out,'candidate-catalog.json'));
const report=json(path.join(out,'media-proof.json')).filter(x=>x.activeCandidate);
assert.equal(report.length,18);
assert.equal(new Set(catalog.assets.map(a=>a.id)).size,catalog.assets.length);
const {normalizeCreaturePresentationBinding}=await import(pathToFileURL(path.resolve(combatRoot,'src/contracts/creature-presentation-binding.js')));
const {adaptCaptureExportToNativeVisualSourceV1}=await import(pathToFileURL(path.resolve(combatRoot,'src/adapters/input/capture/capture-export-to-native-visual-source-v1.js')));
const {globalVisualAssetUrl}=await import(pathToFileURL(path.resolve(combatRoot,'src/assets/global-visual-library.js')));
for(const row of report)assert.equal(globalVisualAssetUrl(row.resource.file),'https://slyen4425-cloud.github.io/Zombicide-40k/preview/capture-v2-pr225/vendor/exploration-lab/capture-assets/assets/library/'+row.resource.file);
const candidates=[];
for(const name of ['crea_dracendre','crea_mossback']){
 const source=json(path.join(combatRoot,'data/capture/showcase',name+'.capture-creature-transfer-v1.json'));
 const candidate=structuredClone(source);
 const binding=candidate.draft.presentation,v=binding.visual;
 const expected=new Map(report.map(r=>[r.id,r]));
 for(const key of ['movement','movementBack','rangedAttack','rangedAttackBack']){
  const slot=v[key],r=expected.get(slot?.assetId);
  if(!r)continue;
  assert.equal(slot.frameCount,r.resource.frameCount,'Owner must declare the exact frame count: '+name+'/'+key);
  assert.equal(slot.rotationTurns,0,'Owner must remove old rotation: '+name+'/'+key);
 }
 const normalized=normalizeCreaturePresentationBinding(binding);
 assert.equal(normalized.subjectId,name);
 for(const key of ['front','back','icon','idle','dodge'])assert.deepEqual(v[key],source.draft.presentation.visual[key]);
 assert.deepEqual(candidate.statValues,source.statValues);
 assert.deepEqual(candidate.loadout,source.loadout);
 assert.deepEqual(candidate.draft.combat,source.draft.combat);
 assert.deepEqual(candidate.draft.skillIds,source.draft.skillIds);
 const combat={maxHp:100,initialHp:100,maxEnergy:10,initialEnergy:10,energyChargeAmount:0,energyChargeIntervalMs:1000,movementEnergyPerStep:0,chargeTimeModifierPct:0};
 const exported={schema:'capture-combat-export-v1',battle:{id:name+'-release-test',localActorId:'local-1'},teams:{local:['local-1'],enemy:['enemy-1']},actors:[{actorId:'local-1',teamId:'local',creatureId:name,displayName:source.draft.displayName,controllerId:'human-local'},{actorId:'enemy-1',teamId:'enemy',creatureId:name,displayName:source.draft.displayName,controllerId:'ai-enemy'}],creatures:[{id:name,displayName:source.draft.displayName,combat,skillIds:[],presentationId:binding.id,metadata:{}}],skills:[],rosters:[],presentation:{creatures:{[binding.id]:binding}},metadata:{}};
 const result=adaptCaptureExportToNativeVisualSourceV1({exported,assetCatalog:catalog,profiles:[{id:binding.profileId,idle:{},attack:{},hit:{},ko:{}}],assetUrlForFile:file=>'https://release-preview.invalid/'+file});
 const meta=result.creatureMetas.find(m=>m.id===name);assert.ok(meta);
 for(const view of ['player','opponent']){
  const staticId=(view==='player'?v.back:v.front).assetId;
  assert.equal(meta.views[view],'https://release-preview.invalid/'+expected.get(staticId).resource.file);
  const idle=meta.idleFxByView[view];assert.equal(idle.animatedImageMime,'image/webp');assert.equal(idle.animatedGif,false);assert.equal(idle.url,'https://release-preview.invalid/'+expected.get(idle.assetId).resource.file);
  const move=meta.movementFxByView[view],r=expected.get(move.assetId);
  assert.equal(move.url,'https://release-preview.invalid/'+r.resource.file);
  assert.equal(move.frameCount,r.resource.frameCount);assert.equal(move.frameMs,r.resource.frameMs);assert.equal(move.rotationTurns,0);
  const ko=meta.koFxByView[view];assert.ok(ko);
  const proof=expected.get(ko.assetId);assert.ok(proof);
  assert.equal(ko.url,'https://release-preview.invalid/'+proof.resource.file);
  assert.equal(ko.frameCount,name==='crea_dracendre'?32:36);
  assert.equal(ko.frameMs,name==='crea_dracendre'?50:45);
  assert.equal(ko.playbackMode,'hold-last');assert.equal(ko.equalFrameIntervals,true);
  const attack=view==='player'?meta.rangedAttackBackFx:meta.rangedAttackFx;
  if(name==='crea_dracendre'){const a=expected.get(attack.assetId);assert.equal(attack.frameCount,a.resource.frameCount);assert.equal(attack.frameMs,a.resource.frameMs);assert.equal(attack.url,'https://release-preview.invalid/'+a.resource.file);}
  else assert.ok(!expected.has(attack.assetId));
 }
 candidates.push({name,binding});
 console.log('NATIVE_ADAPTER_OK '+name);
}
fs.writeFileSync(path.join(out,'candidate-bindings.json'),JSON.stringify(candidates,null,2)+'\n');
