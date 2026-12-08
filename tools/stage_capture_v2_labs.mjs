// Capture V2 transport: only original, SHA-pinned main sources.
// No historical Capture engine, generated author fallback, second catalog, or game rules.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [combatArg,explorationArg,siteArg]=process.argv.slice(2);
if(!combatArg||!explorationArg||!siteArg){
 throw new Error('Usage: stage_capture_v2_labs.mjs <combat-main> <exploration-main> <_site>');
}
const combat=path.resolve(combatArg),exploration=path.resolve(explorationArg),site=path.resolve(siteArg);
const pins=JSON.parse(fs.readFileSync(path.join(root,'assets/gensrpg/capture-v2/source-pins-v1.json'),'utf8'));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const head=folder=>execFileSync('git',['-C',folder,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const valid=x=>/^[0-9a-f]{40}$/.test(x);
if(pins.legacyCaptureRuntime!==false)throw Error('Legacy Capture runtime is forbidden');
for(const [name,folder] of [['combat',combat],['exploration',exploration]]){
 const expected=pins[name];
 if(expected.ref!=='main'||!valid(expected.sha)||head(folder)!==expected.sha)
  throw Error('Capture V2 '+name+' must use exact approved main SHA');
}
if(pins.combat.path!=='vendor/combat-lab/'||
   pins.exploration.path!=='vendor/exploration-lab/')
 throw Error('Unknown Capture V2 native vendor roots');
const combatOut=path.join(site,pins.combat.path);
const explorationOut=path.join(site,pins.exploration.path);
fs.mkdirSync(combatOut,{recursive:true});
// The three authored humanoid ZIPs are source references only. The certified
// global-assets catalog owns the runtime PNGs; never duplicate the archives.
const authorHumanoidArchives=new Set([
 'data/capture/showcase/GenSrpG_humanoides_face_dos.zip',
 'data/capture/showcase/GenSrpG_humanoides_icons.zip',
 'data/capture/showcase/GenSrpG_humanoides_icons_corrigees.zip'
]);
const copy=(from,to)=>{
 if(authorHumanoidArchives.has(path.relative(combat,from).split(path.sep).join('/')))return;
 const stat=fs.lstatSync(from);
 if(stat.isSymbolicLink())throw Error('Unexpected symlink in immutable Lab transport: '+from);
 if(stat.isDirectory()){
  fs.mkdirSync(to,{recursive:true});
  for(const entry of fs.readdirSync(from).sort())copy(path.join(from,entry),path.join(to,entry));
 }else if(stat.isFile()){
  fs.mkdirSync(path.dirname(to),{recursive:true});
  fs.copyFileSync(from,to);
 }else throw Error('Unexpected Lab transport file type: '+from);
};
for(const folder of ['src','data','examples/dom-demo'])
 copy(path.join(combat,folder),path.join(combatOut,folder));
// Audio is a shared bank in the Combat owner; only the *one* authored
// victory file actually consumed by the newly certified music scene is
// transported. We do NOT copy the whole private library or author masters.
const victoryTrack='assets/runtime/audio/music-v1/victory-01-0b52ce2b.mp3';
const victorySource=path.join(combat,victoryTrack);
if(!fs.existsSync(victorySource))throw Error('Official victory track absent from Combat main');
const victoryBytes=fs.readFileSync(victorySource);
if(hash(victoryBytes)!=='327d2734bca243c90c3b9f0b6bbf2f93fb78a667fbe380dc1be5486e68e250fe')
 throw Error('Unapproved victory sound: original SHA256 does not match author');
copy(victorySource,path.join(combatOut,victoryTrack));
const required={
 combat:[
  'examples/dom-demo/capture-editor-v2.html',
  'examples/dom-demo/bestiary.html',
  'examples/dom-demo/arena-library-v1.html','examples/dom-demo/arena-library-v1.js',
  'src/assets/personal-arena-library-v1.js','src/assets/personal-arena-catalog-v1.js',
  'src/assets/personal-arena-backup-v1.js','src/assets/arena-image-zip-v1.js',
  'src/assets/official-arena-pack-20261208.js',
  'src/ui/capture-combat-preview-v1.js',
  'src/ui/combat-2v2-test-ui.js'
 ],
 exploration:[
  'index.html','builder.html','world-assembler.html','sculpt-lab.html','hero-editor.html','play.html',
  'src/play/exploration-play-session.js','src/play/exploration-play-entry.js',
  'src/main.js','src/sculpt-lab-main.js',
  'src/play/sculpt-object-interaction-runtime-v1.js',
  'src/ui/sculpt-object-interaction-controls-v1.js',
  'src/world/world-object-interaction-v1.js',
  'quest-lab.html','src/play/quest-lab-main-v1.js',
  'src/play/adventure-quest-owner-adapter-v1.js','src/world/quest-progression-v1.js',
  'src/world/world-quest-progression-v1.js','src/builder/world-quick-quest-ui-v1.js'
 ]
};
const transport=[];
// Exact authored Monster InvoC PNG, added to the certified Combat main.
// One transport destination under Capture only; no whole assets directory.
const captureLoadingArt='assets/library/capture/file_0000000089ec81f4a7bdfd03220f487c.png';
const captureLoadingInput=path.join(combat,captureLoadingArt);
if(!fs.existsSync(captureLoadingInput))throw Error('Approved Monster InvoC PNG absent from Combat main');
const captureLoadingBytes=fs.readFileSync(captureLoadingInput);
const loadingGitBlob=crypto.createHash('sha1')
 .update('blob '+captureLoadingBytes.length+String.fromCharCode(0))
 .update(captureLoadingBytes).digest('hex');
if(captureLoadingBytes.length!==3195270||
 loadingGitBlob!=='787a24def6d8c1865f337ce6d5fd485a7274bf02'||
 !captureLoadingBytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))
 throw Error('Monster InvoC PNG differs from the exact approved author blob');
const captureLoadingOutput=path.join(combatOut,captureLoadingArt);
copy(captureLoadingInput,captureLoadingOutput);
if(!fs.readFileSync(captureLoadingOutput).equals(captureLoadingBytes))
 throw Error('Monster InvoC PNG transport bytes changed');
transport.push({owner:'combat',role:'capture-loading-art',
 path:pins.combat.path+captureLoadingArt,size:captureLoadingBytes.length,
 sha256:hash(captureLoadingBytes)});
for(const [name,folder] of [['combat',combat],['exploration',exploration]]){
 const dest=name==='combat'?combatOut:explorationOut;
 for(const rel of required[name]){
  const original=fs.readFileSync(path.join(folder,rel));
  const staged=fs.readFileSync(path.join(dest,rel));
  if(!staged.equals(original)||!staged.length)throw Error('Native '+name+' owner transport drift: '+rel);
  transport.push({
   owner:name,
   path:pins[name].path+rel,
   size:staged.length,
   sha256:hash(staged)
  });
 }
}
// The native Exploration source reads its Combat Showcase from a relative
// "combat-preview" URL. Populate that transport using Exploration's own build
// adapter, NEVER from historical GenSrpg catalogs or a second runtime owner.
// A short-lived worktree is the SAME verified Combat main SHA as combatArg.
const showcaseScript=path.join(exploration,'scripts/stage-capture-author-showcase.mjs');
if(!fs.existsSync(showcaseScript))throw Error('Official Exploration Showcase stage script unavailable');
const temp=fs.mkdtempSync(path.join(tmpdir(),'gensrpg-official-combat-preview-'));
let attached=false,showcaseBundle;
try{
 execFileSync('git',['-C',combat,'worktree','add','--detach',temp,pins.combat.sha],{stdio:'pipe'});
 attached=true;
 const worktreeSha=head(temp);
 if(worktreeSha!==pins.combat.sha)throw Error('Temporary author transport diverged from Combat main');
 const {stageCaptureAuthorShowcaseV1}=await import(pathToFileURL(showcaseScript).href);
 const proof=await stageCaptureAuthorShowcaseV1({authorRoot:combat,combatRoot:temp});
 if(proof.author?.commit!==pins.combat.sha||proof.engine?.commit!==pins.combat.sha)
  throw Error('Official Combat author data SHA mismatch');
 const local=path.join(temp,'data/capture/showcase/encounter-bundle.v1.json');
 const bytes=fs.readFileSync(local);
 const bundle=JSON.parse(bytes.toString('utf8'));
 if(bundle.schema!=='capture-author-encounter-bundle-v1'||bundle.version!==1||
    bundle.authorSha!==pins.combat.sha||bundle.engineSha!==pins.combat.sha||
    !bundle.creatureTransfers?.length||!bundle.skillTransfers?.length)
  throw Error('Official Combat Showcase derived bundle invalid');
 const rel='combat-preview/data/capture/showcase/encounter-bundle.v1.json';
 const dest=path.join(explorationOut,rel);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,bytes);
 showcaseBundle={owner:'combat',path:pins.exploration.path+rel,
   sourceSha:pins.combat.sha,size:bytes.length,sha256:hash(bytes)};
}finally{
 if(attached)execFileSync('git',['-C',combat,'worktree','remove','--force',temp],{stdio:'pipe'});
 fs.rmSync(temp,{recursive:true,force:true});
}
const originalHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
const liveHtml=fs.readFileSync(path.join(site,'index.html'),'utf8');
for(const [name,html] of [['source',originalHtml],['site',liveHtml]]){
 if(/<script\b[^>]*src=["']assets\/gensrpg\/capture\//.test(html)||
    html.includes('id="captureGameHub"'))
  throw Error('Historical Capture owner reappeared in '+name);
 if(!html.includes('assets/gensrpg/capture-v2/identity-v1.js')||
    !html.includes('assets/gensrpg/capture-v2/shell-entry-v1.js'))
  throw Error('Clean Capture V2 missing from '+name);
}
for(const legacy of ['assets/gensrpg/capture/runtime-data','capture-world-2v2-test.html']){
 if(fs.existsSync(path.join(site,legacy)))
  throw Error('Old Capture demo/data published alongside clean V2: '+legacy);
}
const manifest={
 schema:'gensrpg-capture-v2-main-only-transport-v1',
 combat:{repository:pins.combat.repository,sha:pins.combat.sha,ref:'main'},
 exploration:{repository:pins.exploration.repository,sha:pins.exploration.sha,ref:'main'},
 legacyCaptureRuntime:false,
 combatEncounterBundle:showcaseBundle,
 featuresDeferred:pins.featuresDeferred,
 transport
};
const out=path.join(site,'assets/gensrpg/capture-v2/delivery-manifest.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(manifest,null,2)+'\n');
console.log('Capture V2 staged: Combat '+pins.combat.sha+'; Exploration '+pins.exploration.sha+'; verified '+transport.length+' native source files; no legacy runtime');
