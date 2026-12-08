const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.join(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');
const exists=rel=>fs.existsSync(path.join(root,rel));
const stripQuery=v=>String(v||'').replace(/\?.*$/,'');
const manifest=JSON.parse(read('docs/GENSRPG_PHASE2_NONPRODUCTION_FILES.json'));

const targets=[
  'assets/gensrpg/dungeon/progression-runtime-v1.js',
  'assets/gensrpg/gens-dungeon-ingame-hero-art-167898.js',
  'assets/gensrpg/gens-dungeon-sheet-art-stability-167899.js',
  'assets/gensrpg/gens-rpg-tactical-hotfix-1678114.js',
  'assets/gensrpg/gens-rpg-tactical-session-guard-16781144.js',
  'assets/gensrpg/gens-rpg-tactical-wall-dice-stats-16781145.js',
  'assets/gensrpg/gens-stat-manual-cost-167898.js'
];
for(const rel of targets)assert.equal(exists(rel),true,'expected physical file missing: '+rel);

const index=read('index.html');
const preview=read('preview.html');
const workflow=read('.github/workflows/main.yml');
const rawDirect=[...index.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
  .map(m=>m[1]).filter(src=>/^assets\/(?:gensrpg|dungeon)\//.test(src)).map(stripQuery);
const workflowBlock=(workflow.match(/modules = \[(.*?)\n\s*\]/s)||[])[1];
const previewBlock=(preview.match(/const tags=\[(.*?)\n\s*\];/s)||[])[1];
assert.ok(workflowBlock&&previewBlock);
const injected=[...workflowBlock.matchAll(/<script src=\\?"([^"\\]+)[^>]*>/g)].map(m=>stripQuery(m[1]));
const previewInjected=[...previewBlock.matchAll(/<script src=\\?"([^"\\]+)[^>]*>/g)].map(m=>stripQuery(m[1]));
const CORE_STORAGE='assets/gensrpg/core/storage-v1.js';
assert.equal(rawDirect.filter(x=>x===CORE_STORAGE).length,1,'Core storage must be loaded exactly once by source index.html');
assert.equal(injected[0],CORE_STORAGE,'Pages fallback must keep Core storage first');
assert.equal(previewInjected.includes(CORE_STORAGE),false,'Preview must inherit Core storage from source index instead of injecting a duplicate');
assert.deepEqual(previewInjected,injected.filter(x=>x!==CORE_STORAGE),'Preview and Pages must otherwise share the same external module order');
const buildPrelude=require('./helpers/gens_profile_repair_build_prelude_20261027.cjs');
const productionDirect=buildPrelude.includeBuildPrelude([
  ...rawDirect.filter(x=>![
    'assets/gensrpg/gens-mobile-combat-performance-16781022.js',
    'assets/gensrpg/shell/module-launch-final-authority-v1.js'
  ].includes(x)),
  ...injected
],workflow);
const assetRefs=source=>[...source.matchAll(/assets\/(?:gensrpg|dungeon)\/[^"'\s)]+\.js(?:\?[^"'\s)]*)?/g)]
  .map(m=>stripQuery(m[0])).filter(exists);
const reachable=new Set(),queue=[...productionDirect];
while(queue.length){
  const rel=queue.shift();
  if(reachable.has(rel))continue;
  reachable.add(rel);
  for(const dep of assetRefs(read(rel)))if(!reachable.has(dep))queue.push(dep);
}
const CAPTURE_SESSION_START='assets/gensrpg/capture/session-start-v1.js';
const CAPTURE_SCREEN_RETURN='assets/gensrpg/capture/screen-return-v1.js';
const CAPTURE_HUB='assets/gensrpg/capture/hub-entry-v1.js';
const captureR06Files=fs.readdirSync(path.join(root,'assets/gensrpg/capture/legacy-patches'))
  .filter(name=>name.endsWith('-v1.js'))
  .map(name=>'assets/gensrpg/capture/legacy-patches/'+name);
assert.equal(captureR06Files.length,18,'R06 must expose exactly eighteen physical legacy Capture scripts');
for(const rel of captureR06Files)
  assert.equal(reachable.has(rel),true,'R06 Capture owner must be production-reachable: '+rel);
const R09_SURVIVAL_WAVE='assets/gensrpg/survival/legacy-wave-presets-spawn-v1.js';
assert.equal(rawDirect.filter(x=>x===R09_SURVIVAL_WAVE).length,1,
  'R09 Survival wave owner must be loaded exactly once from index.html');
assert.equal(reachable.has(R09_SURVIVAL_WAVE),true,
  'R09 Survival wave owner must remain reachable in the real production graph');
const R13_BUILDERS_ENEMY='assets/gensrpg/builders/legacy-enemy-editor-v1.js';
assert.equal(reachable.size,117+captureR06Files.length,
  'R16 graph retains its owners and includes the explicit Core profile repair build prelude');
assert.equal(reachable.has(buildPrelude.MODULE),true,'the shipped profile repair must be classified as production');
assert.equal(reachable.has('assets/gensrpg/dungeon/core303-timeline-single-authority-v1.js'),true,
  'R16 live Dungeon Core303 timeline must not be classified as a non-production file');
assert.equal(rawDirect.filter(x=>x===R13_BUILDERS_ENEMY).length,1,
  'R13 Builders enemy editor must be loaded once in the real production index');
assert.equal(reachable.has('assets/gensrpg/builders/legacy-character-entity-editors-v1.js'),true,'R15 Builders must be production-reachable');
assert.equal(reachable.has('assets/gensrpg/builders/legacy-rpg-universe-editor-v1.js'),true,'R14 editor must enter graph exactly once');
assert.equal(reachable.has(R13_BUILDERS_ENEMY),true,
  'R13 Builders enemy editor must enter the production graph exactly once');
assert.equal(reachable.has('assets/gensrpg/dungeon/legacy-rpg-rules-talents-v1.js'),true,
  'R12 Dungeon RPG owner must be genuinely reachable in the production graph');
assert.equal(reachable.has('assets/gensrpg/capture/legacy-monolith-functions-v1.js'),true,
  'R10 Capture legacy owner must be active and classified rather than an unreachable artifact');
assert.equal(reachable.has('assets/gensrpg/dungeon/core01-session-ui-v1.js'),true,
  'Phase 12 extracted Dungeon Core01 must remain physically reachable exactly once');
assert.equal(reachable.has('assets/gensrpg/capture/combat-core-v1.js'),true,
  'Capture battle core owner must enter the production graph exactly once');
assert.equal(reachable.has('assets/gensrpg/capture/world-exploration-v1.js'),true,
  'Capture world owner must enter the production graph');
assert.equal(reachable.has('assets/gensrpg/capture/team-roster-v1.js'),true,
  'Capture team/reserve owner must enter the production graph');
assert.equal(reachable.has(CAPTURE_SESSION_START),true,
  'new Capture session-start owner must be reachable from the real production graph');
assert.equal([...reachable].filter(x=>x===CAPTURE_SESSION_START).length,1,
  'Capture session-start owner must enter the production graph exactly once');
assert.equal(reachable.has(CAPTURE_SCREEN_RETURN),true,
  'new Capture screen-return owner must be reachable from the real production graph');
assert.equal([...reachable].filter(x=>x===CAPTURE_SCREEN_RETURN).length,1,
  'Capture screen-return owner must enter the production graph exactly once');
assert.equal(reachable.has(CAPTURE_HUB),true,'Hub entry owner must be reachable');
assert.equal([...reachable].filter(x=>x===CAPTURE_HUB).length,1,'Hub entry must be loaded exactly once');
for(const rel of targets)assert.equal(reachable.has(rel),false,rel+' unexpectedly entered production graph');

const textExt=new Set(['.js','.cjs','.mjs','.html','.md','.json','.yml','.yaml','.txt','.webmanifest']);
function walk(dir,out=[]){
  for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
    if(['.git','node_modules'].includes(ent.name))continue;
    const abs=path.join(dir,ent.name);
    if(ent.isDirectory())walk(abs,out);
    else out.push(abs);
  }
  return out;
}
const files=walk(root).filter(abs=>textExt.has(path.extname(abs).toLowerCase()));
const self='tests/gens_phase2_unreachable_files_characterization_v11411.test.cjs';
const manifestPath='docs/GENSRPG_PHASE2_NONPRODUCTION_FILES.json';
// Match a complete filename token, not a suffix of an unrelated owner.
// The exact full-path check still catches every explicit reference.
const referencesFile=(src,target)=>{
 const base=path.basename(target);
 const escaped=base.replace(/[.*+?^${}()|[\]\\]/g,'\\const report=[];
for(const target of targets){');
 return src.includes(target)||new RegExp('(?:^|[^A-Za-z0-9_.-])'+escaped+'(?![A-Za-z0-9_.-])').test(src);
};
assert.equal(referencesFile('vendor/exploration-lab/src/play/world-quest-progression-runtime-v1.js',targets[0]),false);
assert.equal(referencesFile('./progression-runtime-v1.js',targets[0]),true);
assert.equal(referencesFile(targets[0],targets[0]),true);
const report=[];
for(const target of targets){
  const refs=[];
  for(const abs of files){
    const rel=path.relative(root,abs).replace(/\\/g,'/');
    if(rel===target||rel===self||rel===manifestPath)continue;
    let src;try{src=fs.readFileSync(abs,'utf8')}catch(e){continue}
    if(referencesFile(src,target))refs.push(rel);
  }
  const buckets={
    tests:refs.filter(x=>x.startsWith('tests/')),
    docs:refs.filter(x=>x.startsWith('docs/')),
    workflows:refs.filter(x=>x.startsWith('.github/workflows/')),
    other:refs.filter(x=>!x.startsWith('tests/')&&!x.startsWith('docs/')&&!x.startsWith('.github/workflows/'))
  };
  report.push({file:target,refs,buckets});
}
const expected=(manifest.files||[]).map(x=>({file:x.file,refs:x.refs}));
assert.deepEqual(
  report.map(x=>({file:x.file,refs:x.refs})),
  expected,
  'non-production file references drifted'
);
for(const rec of manifest.files||[]){
  const row=report.find(x=>x.file===rec.file);
  assert.ok(row,rec.file+' missing from characterization');
  assert.equal(rec.serviceWorkerCached,row.refs.includes('service-worker.js'),rec.file+' service-worker cache classification drifted');
  assert.equal(rec.workflowReferenced,row.refs.some(x=>x.startsWith('.github/workflows/')),rec.file+' workflow-reference classification drifted');
}

console.log(JSON.stringify({
  scenario:'Phase 2 non-production file characterization',
  productionReachable:reachable.size,
  targetCount:targets.length,
  files:report
},null,2));
